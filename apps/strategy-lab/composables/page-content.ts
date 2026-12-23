// SEO texts per locale live in content/<locale>/<page-id>.json and are written per GEO, not machine-translated.
// A page exists when its English file exists and is built in every locale. A locale without its own file shows
// the English text under a translated UI and is noindex (composables/seo.ts); it is not in the sitemap.
import { DEFAULT_LOCALE } from '@/data/site'

export interface ComparisonCopy {
  heading: string
  input?: string
  labels: string[]
  note: string
}

/** Page text with the language it is written in: the page's locale, or English where it has no text of its own. */
export interface LocalizedPageContent extends PageContent {
  id: string
  lang: string
  /** When the text or the models behind its numbers last changed (data/content-dates.json, ISO time). */
  updated?: string
}

export interface PageContent {
  benchmark?: {
    alt: string
    check: string
    code: string
    csv: string
    figure: string
    finding: string
    heading: string
    lead: string
    method: string
    notebook: string
    source: string
  }
  comparison?: ComparisonCopy
  description: string
  example?: ComparisonCopy & { input: string }
  faq?: PageFaqItem[]
  forecast?: { lead: string; title: string }
  h1: string
  homeLabels?: { badge: string; catalogue: string; coverage: string; rtp: string; sessions: string; title: string }
  lead: string
  plinkoOdds?: PlinkoOddsCopy
  riskTool?: RiskToolCopy
  sections?: PageSection[]
  series?: SeriesCopy
  shortcuts?: { game: string; label: string }[]
  sourceCopy?: SourceLabels
  title: string
  wager?: { contribution: string; limit: string; update: string }
  wheel?: WheelCopy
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
  audit: {
    description: string
    error: string
    heading: string
    input: string
    loss: string
    note: string
    profit: string
    reset: string
    rtp: string
    tie: string
    warning: string
  }
  centre: string
  description: string
  download: string
  edge: string
  either: string
  heading: string
  rows: string
}

export interface RiskToolCopy {
  first: string
  fourth: string
  input: string
  next?: string
  note: string
  second: string
  third: string
}

export interface SeriesCopy {
  hit: string
  label: string
  miss: string
  note: string
  outcome: string
}

export interface SourceLabels {
  action: string
  done: string
  manual: string
}

export interface WheelCopy {
  ahead: string
  behind: string
  bet: string
  even: string
  note: string
  options: string[]
  rounds: string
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

  const { data } = await useAsyncData(`content:${contentLocale}:${id}`, async () => {
    const [content, dates] = await Promise.all([loader(), import('@/data/content-dates.json')])

    return { ...content, updated: (dates.default as Record<string, string>)[`${contentLocale}/${id}`] }
  })

  if (!data.value) {
    throw createError({ fatal: true, statusCode: 404, statusMessage: 'Page not found' })
  }

  return { ...data.value, id, lang: contentLocale }
}
