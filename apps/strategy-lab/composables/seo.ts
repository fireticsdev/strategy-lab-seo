import { NOINDEX_PAGE_IDS } from '@/data/lab'
import { DEFAULT_LOCALE, getLocalizedPath, getOgLocale } from '@/data/site'
import { isFlagOn } from '@/utils/flag'

import type { LocalizedPageContent } from './page-content'

// Title, description, canonical, hreflang, Open Graph and Schema.org for one content page.
export interface SeoBreadcrumb {
  name: string
  path: string
}

export interface SeoOptions {
  breadcrumbs?: SeoBreadcrumb[]
  content: LocalizedPageContent
  id: string
  preview?: boolean
  /** Extra JSON-LD nodes, e.g. WebApplication for a simulator page. */
  schema?: Record<string, unknown>[]
}

/** The site's maker as one Schema.org node: the home page carries it, the study's Dataset names it as creator. */
export function getOrganization(siteUrl: string, siteName: string): Record<string, unknown> {
  return {
    '@id': `${siteUrl}/#organization`,
    '@type': 'Organization',
    logo: { '@type': 'ImageObject', height: 192, url: `${siteUrl}/probaframe-mark.png`, width: 192 },
    name: siteName,
    url: `${siteUrl}/`,
  }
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
  const lang = locale.value

  const alternates =
    isTranslated && isListed
      ? [...locales, ...(locales.includes(DEFAULT_LOCALE) ? ['x-default'] : [])].map((code) => ({
          href: `${siteUrl}${getLocalizedPath(options.id, code === 'x-default' ? DEFAULT_LOCALE : code)}`,
          hreflang: code,
          rel: 'alternate' as const,
        }))
      : []

  const siteId = `${siteUrl}/#website`
  const faq = options.content.faq ?? []
  const graph: Record<string, unknown>[] = [
    {
      // FAQPage is a WebPage with its visible questions. Google shows FAQ rich results only for government and health
      // sites, but the markup stays valid and other engines and AI search read it.
      '@type': faq.length ? 'FAQPage' : 'WebPage',
      description: options.content.description,
      // The language of the text, which is English on a locale without its own text.
      inLanguage: options.content.lang,
      isPartOf: { '@id': siteId },
      ...(faq.length
        ? {
            mainEntity: faq.map((item) => ({
              '@type': 'Question',
              acceptedAnswer: { '@type': 'Answer', text: item.answer },
              name: item.question,
            })),
          }
        : {}),
      name: options.content.title,
      url,
    },
    ...(options.schema ?? []),
  ]

  // The site and its maker, on the home page in every language it is written in; other pages point to the site by @id.
  // No sameAs or contact point: the site has no profiles or public address yet.
  if (options.id === 'index' && isTranslated) {
    const organization = getOrganization(siteUrl, siteName)

    graph.push(organization, {
      '@id': siteId,
      '@type': 'WebSite',
      alternateName: 'Proba Frame',
      inLanguage: locales,
      name: siteName,
      publisher: { '@id': organization['@id'] },
      url: `${siteUrl}/`,
    })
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

  useSeoMeta({
    description: options.content.description,
    ogDescription: options.content.description,
    ogImage: `${siteUrl}/probaframe-social.png`,
    ogImageAlt: siteName,
    ogImageHeight: 630,
    ogImageWidth: 1200,
    ogLocale: getOgLocale(options.content.lang),
    ogLocaleAlternate: alternates
      .map((link) => link.hreflang)
      .filter((code) => code !== 'x-default' && code !== lang)
      .map((code) => getOgLocale(code)),
    ogSiteName: siteName,
    ogTitle: options.content.title,
    ogType: 'website',
    ogUrl: url,
    robots: isIndexable ? 'index,follow' : 'noindex,follow',
    title: options.content.title,
    twitterCard: 'summary_large_image',
    twitterDescription: options.content.description,
    twitterImage: `${siteUrl}/probaframe-social.png`,
    twitterImageAlt: siteName,
    twitterTitle: options.content.title,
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
