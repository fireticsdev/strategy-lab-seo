// SEO texts per locale live in content/<locale>/<page-id>.json and are written per GEO, not machine-translated.
// A page exists when its English file exists and is built in every locale. A locale without its own file shows
// the English text under a translated UI and is noindex (composables/seo.ts); it is not in the sitemap.
import { DEFAULT_LOCALE } from '@/data/site'

/** Page text with the language it is written in: the page's locale, or English where it has no text of its own. */
export interface LocalizedPageContent extends PageContent {
  lang: string
}

export interface PageContent {
  description: string
  faq?: PageFaqItem[]
  h1: string
  lead: string
  plinkoOdds?: PlinkoOddsCopy
  sections?: PageSection[]
  title: string
}

export interface PageFaqItem {
  answer: string
  question: string
}

export interface PageSection {
  body: string[]
  heading: string
  link?: { label: string; path: string }
}

export interface PlinkoOddsCopy {
  centre: string
  description: string
  download: string
  edge: string
  either: string
  heading: string
  rows: string
}

const loaders = import.meta.glob<PageContent>('../content/*/**/*.json', { import: 'default' })

/** True when the page exists: it has English content, so it is built in every locale. */
export function hasPageContent(id: string, _locale: string = DEFAULT_LOCALE): boolean {
  return Boolean(loaders[`../content/${DEFAULT_LOCALE}/${id}.json`])
}

/** True when the page has its own text in this locale (indexable), not the English fallback. */
export function isPageTranslated(id: string, locale: string): boolean {
  return Boolean(loaders[`../content/${locale}/${id}.json`])
}

export async function usePageContent(id: string): Promise<LocalizedPageContent> {
  const { locale } = useLocale()
  const contentLocale = isPageTranslated(id, locale.value) ? locale.value : DEFAULT_LOCALE
  const loader = loaders[`../content/${contentLocale}/${id}.json`]

  if (!loader) {
    throw createError({ fatal: true, statusCode: 404, statusMessage: 'Page not found' })
  }

  const { data } = await useAsyncData(`content:${contentLocale}:${id}`, () => loader())

  if (!data.value) {
    throw createError({ fatal: true, statusCode: 404, statusMessage: 'Page not found' })
  }

  return { ...data.value, lang: contentLocale }
}
