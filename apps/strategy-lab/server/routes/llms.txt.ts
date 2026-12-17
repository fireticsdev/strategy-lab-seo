// /llms.txt (llmstxt.org): what the site is and its indexable English pages, for AI assistants and search.
// Titles and descriptions come from content/en at build time (nuxt.config, llmsPages); prerendered.
import { INFO_PAGE_IDS, LAB_GAME_IDS, TACTIC_PAGES } from '../../data/lab'
import { SYSTEMS_STUDY } from '../../data/research'
import { DEFAULT_LOCALE, getLocalizedPath } from '../../data/site'

type Pages = Record<string, { description: string; title: string }>

const LANGUAGE_NAMES = new Intl.DisplayNames('en', { type: 'language' })

/** Sections in reading order; a page goes to the first one that takes its id. */
const SECTIONS: { takes: (id: string) => boolean; title: string }[] = [
  { takes: (id) => (LAB_GAME_IDS as readonly string[]).includes(id), title: 'Game odds and strategies' },
  { takes: (id) => id.endsWith('predictor'), title: 'Predictors' },
  {
    takes: (id) => id === 'strategies' || TACTIC_PAGES.some((tactic) => id === `strategies/${tactic}`),
    title: 'Betting systems',
  },
  { takes: (id) => id.startsWith('research/') || id === 'methodology', title: 'Research and methods' },
  { takes: (id) => (INFO_PAGE_IDS as readonly string[]).includes(id), title: 'About the site' },
  { takes: () => true, title: 'Tools' },
]

export default defineEventHandler((event) => {
  const config = useRuntimeConfig(event)
  const siteUrl = config.public.siteUrl
  const index = config.contentIndex as Record<string, string[]>
  const pages = config.llmsPages as Pages
  const home = pages.index
  const ids = Object.keys(pages).filter((id) => id !== 'index')
  const placed = new Set<string>()

  const sections = SECTIONS.flatMap(({ takes, title }) => {
    const items = ids.filter((id) => !placed.has(id) && takes(id))
    items.forEach((id) => placed.add(id))

    return items.length
      ? [
          `## ${title}`,
          '',
          ...items.map((id) => {
            const page = pages[id]

            return `- [${page?.title}](${siteUrl}${getLocalizedPath(id, DEFAULT_LOCALE)}): ${page?.description}`
          }),
          '',
        ]
      : []
  })
  const translated = (index.index ?? []).filter((code) => code !== DEFAULT_LOCALE)
  const study = `${SYSTEMS_STUDY.strategies.length} systems × ${SYSTEMS_STUDY.sessions.toLocaleString('en-US')} sessions`

  setHeader(event, 'content-type', 'text/plain; charset=utf-8')

  return [
    `# ${config.public.siteName}`,
    '',
    `> ${home?.description ?? ''}`,
    '',
    'Every number on the site comes from a simulation of the game model at its published RTP with a fixed seed: odds ' +
      'and strategy results are model chances, never outcomes of real rounds. The methodology page explains the ' +
      'models and their tests.',
    ...(translated.length
      ? ['', ...translated.map((code) => `Also in ${LANGUAGE_NAMES.of(code)}: the same paths under /${code}/.`)]
      : []),
    '',
    ...sections,
    '## Data',
    '',
    `- [Betting systems study, CSV](${siteUrl}/${SYSTEMS_STUDY.id}.csv): ${study}, CC BY 4.0`,
    `- [Betting systems study, JSON](${siteUrl}/${SYSTEMS_STUDY.id}.json): the same rows, CC BY 4.0`,
    `- [Sitemap](${siteUrl}/sitemap.xml)`,
    '',
  ].join('\n')
})
