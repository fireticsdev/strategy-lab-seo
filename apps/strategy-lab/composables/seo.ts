import { DEFAULT_LOCALE, getLocaleIso, getLocalizedPath } from '@/data/site'

import type { PageContent } from './page-content'

// Title, description, canonical, hreflang, Open Graph and Schema.org for one content page.
export interface SeoBreadcrumb {
  name: string
  path: string
}

export interface SeoOptions {
  breadcrumbs?: SeoBreadcrumb[]
  content: PageContent
  id: string
  preview?: boolean
  /** Extra JSON-LD nodes, e.g. WebApplication for a simulator page. */
  schema?: Record<string, unknown>[]
}

export function useSeo(options: SeoOptions): void {
  const config = useRuntimeConfig()
  const { locale } = useLocale()
  const siteUrl = config.public.siteUrl
  const siteName = config.public.siteName

  const locales = (config.public.contentLocales as Record<string, string[]>)[options.id] ?? []
  // A locale without its own text shows the English one: keep it out of the index and point to the original.
  const isTranslated = locales.includes(locale.value) && !options.preview
  const canonical = `${siteUrl}${getLocalizedPath(options.id, isTranslated || options.preview ? locale.value : DEFAULT_LOCALE)}`
  const lang = getLocaleIso(locale.value)

  const alternates = [...locales, ...(locales.includes(DEFAULT_LOCALE) ? ['x-default'] : [])].map((code) => ({
    href: `${siteUrl}${getLocalizedPath(options.id, code === 'x-default' ? DEFAULT_LOCALE : code)}`,
    hreflang: code === 'x-default' ? code : getLocaleIso(code),
    rel: 'alternate' as const,
  }))

  const graph: Record<string, unknown>[] = [
    {
      '@type': 'WebPage',
      description: options.content.description,
      inLanguage: lang,
      name: options.content.title,
      url: canonical,
    },
    ...(options.schema ?? []),
  ]

  if (options.breadcrumbs?.length) {
    graph.push({
      '@type': 'BreadcrumbList',
      itemListElement: options.breadcrumbs.map((crumb, index) => ({
        '@type': 'ListItem',
        item: `${siteUrl}${crumb.path}`,
        name: crumb.name,
        position: index + 1,
      })),
    })
  }

  if (options.content.faq?.length) {
    graph.push({
      '@type': 'FAQPage',
      mainEntity: options.content.faq.map((item) => ({
        '@type': 'Question',
        acceptedAnswer: { '@type': 'Answer', text: item.answer },
        name: item.question,
      })),
    })
  }

  useSeoMeta({
    description: options.content.description,
    ogDescription: options.content.description,
    ogImage: `${siteUrl}/social-card.png`,
    ogImageAlt: siteName,
    ogImageHeight: 630,
    ogImageWidth: 1200,
    ogLocale: lang,
    ogSiteName: siteName,
    ogTitle: options.content.title,
    ogType: 'website',
    ogUrl: canonical,
    robots: isTranslated ? 'index,follow' : 'noindex,follow',
    title: options.content.title,
    twitterCard: 'summary_large_image',
  })

  useHead({
    htmlAttrs: { lang },
    link: [{ href: canonical, rel: 'canonical' }, ...alternates],
    script: [
      {
        innerHTML: JSON.stringify({ '@context': 'https://schema.org', '@graph': graph }),
        type: 'application/ld+json',
      },
    ],
  })
}
