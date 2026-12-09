import type { PluginOption, ViteDevServer } from 'vite'

import { defineNuxtModule } from '@nuxt/kit'
import { existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import path from 'node:path'

const TEMP_TRANSLATION_DIR = '.nuxt/i18n-generated'
const IGNORED_SEGMENTS = ['/node_modules/', '/.nuxt/', '/dist/', '/.output/', '/coverage/', '/public/']

export const i18nBundleModule = defineNuxtModule({
  meta: {
    name: 'i18n-bundle-module',
  },
  setup(_options, nuxt): void {
    const appRoot = nuxt.options.rootDir
    const workspaceRoot = getWorkspaceRoot(appRoot)
    const appRelative = normalizePath(path.relative(workspaceRoot, appRoot))

    if (!appRelative.startsWith('apps/')) {
      return
    }

    const localeCodes = getLocaleCodes(nuxt.options.i18n ? nuxt.options.i18n?.locales : null)
    const outputDir = path.join(appRoot, TEMP_TRANSLATION_DIR)
    const translationDir = `./${TEMP_TRANSLATION_DIR}`
    const buildBundle = (): string[] => buildI18nBundle({ appRelative, localeCodes, outputDir, workspaceRoot })

    nuxt.options.i18n ||= {}
    nuxt.options.i18n.translationDir = translationDir

    buildBundle()

    nuxt.hook('build:before', () => {
      buildBundle()
    })

    if (nuxt.options.dev) {
      const plugin = createI18nBundleWatchPlugin({
        appRelative,
        buildBundle,
        outputDir,
        workspaceRoot,
      })

      nuxt.hook('vite:extendConfig', (config) => {
        const currentPlugins = [...(config.plugins ?? [])]
        const hasPlugin = currentPlugins.some(
          (entry) =>
            typeof entry === 'object' &&
            entry !== null &&
            'name' in entry &&
            entry.name === (plugin as { name: string })?.name,
        )

        if (!hasPlugin) {
          Object.assign(config, {
            plugins: [...currentPlugins, plugin],
          })
        }
      })
    }
  },
})

function buildI18nBundle({
  appRelative,
  localeCodes,
  outputDir,
  workspaceRoot,
}: {
  appRelative: string
  localeCodes: string[]
  outputDir: string
  workspaceRoot: string
}): string[] {
  const changedFiles: string[] = []
  const localeMap = new Map<string, Record<string, string>>()
  const files = listWorkspaceFiles(workspaceRoot)
  const sampleFiles: string[] = []
  const translationDataFiles: string[] = []

  for (const filePath of files) {
    const relativePath = normalizePath(path.relative(workspaceRoot, filePath))

    if (isSampleSource(relativePath, appRelative)) {
      sampleFiles.push(filePath)
      continue
    }

    if (isTranslationData(relativePath, appRelative)) {
      translationDataFiles.push(filePath)
    }
  }

  mergeIntoLocale(localeMap, 'en', sampleFiles.sort())
  mergeTranslationData(
    localeMap,
    localeCodes.filter((locale) => locale !== 'en').sort(),
    translationDataFiles.sort(),
  )

  mkdirSync(outputDir, { recursive: true })

  for (const localeCode of localeCodes) {
    const outputFile = path.join(outputDir, `${localeCode}.json`)

    if (writeJsonIfChanged(outputFile, localeMap.get(localeCode) ?? {})) {
      changedFiles.push(outputFile)
    }
  }

  for (const entry of readdirSync(outputDir, { withFileTypes: true })) {
    if (!entry.isFile() || !entry.name.endsWith('.json')) {
      continue
    }

    const localeCode = entry.name.replace(/\.json$/, '')

    if (!localeCodes.includes(localeCode)) {
      const outputFile = path.join(outputDir, entry.name)

      rmSync(outputFile, { force: true })
      changedFiles.push(outputFile)
    }
  }

  return changedFiles
}

function createI18nBundleWatchPlugin({
  appRelative,
  buildBundle,
  outputDir,
  workspaceRoot,
}: {
  appRelative: string
  buildBundle: () => string[]
  outputDir: string
  workspaceRoot: string
}): PluginOption {
  let rebuildTimer: NodeJS.Timeout | null = null

  return {
    apply: 'serve',
    configureServer(server: ViteDevServer) {
      server.watcher.add(getBundleSourceFiles({ appRelative, workspaceRoot }))

      const onChange = (_event: string, filePath: string): void => {
        if (!filePath || filePath.startsWith(outputDir)) {
          return
        }

        const relativePath = normalizePath(path.relative(workspaceRoot, filePath))

        if (!isBundleSourceFile(relativePath, appRelative)) {
          return
        }

        if (rebuildTimer) {
          clearTimeout(rebuildTimer)
        }

        rebuildTimer = setTimeout(() => {
          const changedFiles = buildBundle()

          if (changedFiles.length > 0) {
            server.watcher.add(getBundleSourceFiles({ appRelative, workspaceRoot }))
            server.ws.send({
              path: '*',
              type: 'full-reload',
            })
          }
        }, 120)
      }

      server.watcher.on('all', onChange)
    },
    name: 'i18n-bundle',
  }
}

function getBundleSourceFiles({
  appRelative,
  workspaceRoot,
}: {
  appRelative: string
  workspaceRoot: string
}): string[] {
  return listWorkspaceFiles(workspaceRoot).filter((filePath) => {
    const relativePath = normalizePath(path.relative(workspaceRoot, filePath))

    return isBundleSourceFile(relativePath, appRelative)
  })
}

function getLocaleCodes(locales: unknown): string[] {
  if (!Array.isArray(locales) || locales.length === 0) {
    return ['en']
  }

  return locales
    .map((locale) => {
      if (typeof locale === 'string') {
        return locale
      }

      if (locale && typeof locale === 'object' && 'code' in locale && typeof locale.code === 'string') {
        return locale.code
      }

      return null
    })
    .filter((locale): locale is string => Boolean(locale))
}

function getWorkspaceRoot(appRoot: string): string {
  const normalizedAppRoot = normalizePath(appRoot)

  if (normalizedAppRoot.includes('/apps/')) {
    return normalizedAppRoot.split('/apps/')[0] || normalizedAppRoot
  }

  return normalizedAppRoot
}

function isAppSample(relativePath: string, appRelative: string): boolean {
  return (
    relativePath.startsWith(`${appRelative}/components/`) ||
    relativePath.startsWith(`${appRelative}/script-translate/`) ||
    relativePath.startsWith(`${appRelative}/layouts-translate/`) ||
    relativePath.startsWith(`${appRelative}/pages-translate/`) ||
    relativePath.startsWith(`${appRelative}/old-ui/`)
  )
}

function isAppTranslationPath(relativePath: string, appRelative: string): boolean {
  return (
    relativePath.startsWith(`${appRelative}/components/`) ||
    relativePath.startsWith(`${appRelative}/script-translate/`) ||
    relativePath.startsWith(`${appRelative}/layouts-translate/`) ||
    relativePath.startsWith(`${appRelative}/pages-translate/`) ||
    relativePath.startsWith(`${appRelative}/old-ui/`)
  )
}

function isBundleSourceFile(relativePath: string, appRelative: string): boolean {
  return isSampleSource(relativePath, appRelative) || isTranslationData(relativePath, appRelative)
}

function isIgnoredPath(filePath: string): boolean {
  return IGNORED_SEGMENTS.some((segment) => filePath.includes(segment))
}

function isSampleSource(relativePath: string, appRelative: string): boolean {
  if (!relativePath.endsWith('/sample.json')) {
    return false
  }

  return isAppSample(relativePath, appRelative)
}

function isStringRecord(value: unknown): value is Record<string, string> {
  return (
    value !== null &&
    typeof value === 'object' &&
    !Array.isArray(value) &&
    Object.values(value).every((translation) => typeof translation === 'string')
  )
}

function isTranslationData(relativePath: string, appRelative: string): boolean {
  if (!relativePath.endsWith('/data.json')) {
    return false
  }

  return isAppTranslationPath(relativePath, appRelative)
}

function listWorkspaceFiles(workspaceRoot: string): string[] {
  return walkDir(workspaceRoot)
}

function mergeIntoLocale(
  localeMap: Map<string, Record<string, string>>,
  localeCode: string,
  filePaths: string[],
): void {
  const target = localeMap.get(localeCode) ?? {}

  for (const filePath of filePaths) {
    const source = readJson(filePath)

    for (const [key, value] of Object.entries(source)) {
      if (typeof value === 'string') {
        target[key] = value
      }
    }
  }

  localeMap.set(localeCode, target)
}

function mergeTranslationData(
  localeMap: Map<string, Record<string, string>>,
  localeCodes: string[],
  filePaths: string[],
): void {
  for (const filePath of filePaths) {
    const translations = readJson(filePath)

    for (const localeCode of localeCodes) {
      const localeTranslations = translations[localeCode]

      if (!isStringRecord(localeTranslations)) {
        continue
      }

      const target = localeMap.get(localeCode) ?? {}
      Object.assign(target, localeTranslations)
      localeMap.set(localeCode, target)
    }
  }
}

function normalizePath(filePath: string): string {
  return filePath.replace(/\\/g, '/')
}

function readJson(filePath: string): Record<string, unknown> {
  if (!existsSync(filePath)) {
    return {}
  }

  try {
    return JSON.parse(readFileSync(filePath, 'utf-8'))
  } catch {
    return {}
  }
}

function walkDir(dir: string): string[] {
  const result: string[] = []

  if (!existsSync(dir)) {
    return result
  }

  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const fullPath = path.join(dir, entry.name)
    const normalizedPath = normalizePath(fullPath)

    if (isIgnoredPath(normalizedPath)) {
      continue
    }

    if (entry.isDirectory()) {
      result.push(...walkDir(fullPath))
      continue
    }

    if (entry.isFile()) {
      result.push(fullPath)
    }
  }

  return result
}

function writeJsonIfChanged(filePath: string, value: Record<string, string>): boolean {
  const nextContent = JSON.stringify(value, null, 2)
  const prevContent = existsSync(filePath) ? readFileSync(filePath, 'utf-8') : null

  if (prevContent === nextContent) {
    return false
  }

  writeFileSync(filePath, nextContent, 'utf-8')
  return true
}
