import { NOINDEX_PAGE_IDS } from '@/data/lab'
import { DEFAULT_LOCALE, getLocaleIso, getLocalizedPath } from '@/data/site'
import { isFlagOn } from '@/utils/flag'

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
  // A locale without its own text shows the English one under a translated UI. It stays out of the index with no
  // canonical and no hreflang: noindex next to a canonical to another URL sends two opposite signals.
  const isTranslated = locales.includes(locale.value) && !options.preview
  const isListed = !NOINDEX_PAGE_IDS.includes(options.id)
  const isIndexable = isTranslated && isListed && isFlagOn(config.public.indexing)
  const url = `${siteUrl}${getLocalizedPath(options.id, locale.value)}`
  const lang = getLocaleIso(locale.value)

  const alternates =
    isTranslated && isListed
      ? [...locales, ...(locales.includes(DEFAULT_LOCALE) ? ['x-default'] : [])].map((code) => ({
          href: `${siteUrl}${getLocalizedPath(options.id, code === 'x-default' ? DEFAULT_LOCALE : code)}`,
          hreflang: code === 'x-default' ? code : getLocaleIso(code),
          rel: 'alternate' as const,
        }))
      : []

  const graph: Record<string, unknown>[] = [
    {
      '@type': 'WebPage',
      description: options.content.description,
      inLanguage: lang,
      name: options.content.title,
      url,
    },
    ...(options.schema ?? []),
  ]

  if (options.id === 'index' && locale.value === DEFAULT_LOCALE && isTranslated) {
    graph.push({ '@type': 'WebSite', name: siteName, url: `${siteUrl}/` })
  }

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

  // No FAQPage node: Google no longer shows FAQ rich results, and the questions are visible text on the page.

  useSeoMeta({
    description: options.content.description,
    ogDescription: options.content.description,
    ogImage: `${siteUrl}/probaframe-social.png`,
    ogImageAlt: siteName,
    ogImageHeight: 630,
    ogImageWidth: 1200,
    ogLocale: lang,
    ogSiteName: siteName,
    ogTitle: options.content.title,
    ogType: 'website',
    ogUrl: url,
    robots: isIndexable ? 'index,follow' : 'noindex,follow',
    title: options.content.title,
    twitterCard: 'summary_large_image',
  })

  useHead({
    htmlAttrs: { lang },
    link: [...(isTranslated ? [{ href: url, rel: 'canonical' as const }] : []), ...alternates],
    script: [
      {
        innerHTML: JSON.stringify({ '@context': 'https://schema.org', '@graph': graph }),
        type: 'application/ld+json',
      },
    ],
  })
}
