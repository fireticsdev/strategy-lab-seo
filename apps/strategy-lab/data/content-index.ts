// Build-time scan of content/<locale>/<page-id>.json. Used only by nuxt.config (Node).
import { existsSync, readdirSync } from 'node:fs'
import { join, relative } from 'node:path'

import { LOCALES } from './site'

export type ContentIndex = Record<string, string[]>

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
