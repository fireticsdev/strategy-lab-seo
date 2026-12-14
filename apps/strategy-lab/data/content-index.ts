// Build-time scan of content/<locale>/<page-id>.json. Used only by nuxt.config (Node).
import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { join, relative } from 'node:path'

import { LOCALES } from './site'

export type ContentIndex = Record<string, string[]>

/** Title and description of every page in one locale, by page id: the list of /llms.txt. */
export type PageSummaries = Record<string, { description: string; title: string }>

/** Returns page id → locales that have a content file. A page exists in a locale only when its file exists. */
export function getContentIndex(contentDir: string): ContentIndex {
  const index: ContentIndex = {}

  for (const locale of LOCALES) {
    const localeDir = join(contentDir, locale)

    for (const file of walkJson(localeDir)) {
      const id = relative(localeDir, file)
        .replace(/\\/g, '/')
        .replace(/\.json$/, '')
      index[id] ??= []
      index[id].push(locale)
    }
  }

  return index
}

export function getPageSummaries(contentDir: string, locale: string): PageSummaries {
  const localeDir = join(contentDir, locale)

  return Object.fromEntries(
    walkJson(localeDir).map((file) => {
      const { description, title } = JSON.parse(readFileSync(file, 'utf8')) as {
        description: string
        title: string
      }
      const id = relative(localeDir, file)
        .replace(/\\/g, '/')
        .replace(/\.json$/, '')

      return [id, { description, title }]
    }),
  )
}

function walkJson(dir: string): string[] {
  if (!existsSync(dir)) {
    return []
  }

  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const fullPath = join(dir, entry.name)

    if (entry.isDirectory()) {
      return walkJson(fullPath)
    }

    return entry.name.endsWith('.json') ? [fullPath] : []
  })
}
