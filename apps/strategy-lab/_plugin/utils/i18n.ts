import crypto from 'crypto'
import path from 'path'

const IGNORED_SOURCE_SEGMENTS = ['/node_modules/', '/.nuxt/', '/dist/', '/.output/', '/coverage/', '/public/']

export function generateKey(text: string, component: string): string {
  const normalized = normalize(text)
  const cased = toSnake(normalized).slice(0, 10)
  const hash = shortHash(normalized)

  return `${component}.${cased}_${hash}`
}

export function getComponentName(id: string): string {
  const normalizedId = id.replace(/[?#].*$/, '')

  if (/\/pages\//.test(normalizedId)) {
    const pagePath = normalizedId.split('/pages/')[1]

    if (!pagePath) {
      return 'page'
    }

    return pagePath
      .replace(/\.\w+$/, '') // убираем .vue
      .split('/')
      .filter(Boolean)
      .map((segment) => toPageSegmentName(segment))
      .join('_')
  }

  if (/\/layouts\//.test(normalizedId)) {
    const layoutPath = normalizedId.split('/layouts/')[1]

    if (!layoutPath) {
      return `${toPascal(getProjectName(normalizedId))}Layouts`
    }

    const layoutSegments = layoutPath
      .replace(/\.\w+$/, '')
      .split('/')
      .filter(Boolean)
    const segments = [getProjectName(normalizedId), 'layouts', ...layoutSegments]

    return segments.map((segment) => toPascal(segment)).join('')
  }

  if (!normalizedId.endsWith('.vue')) {
    return getScriptName(normalizedId)
  }

  const parts = normalizedId.split('/')

  // убираем файл
  parts.pop()

  // берём последние 2 папки
  const dirs = parts.slice(-2)

  // делаем PascalCase
  return dirs.map((part) => part.charAt(0).toUpperCase() + part.slice(1)).join('')
}

export function getProjectName(id: string): string {
  return getProjectRoot(id)?.split('/').pop() ?? 'project'
}

export function getProjectRoot(id: string): null | string {
  const normalizedId = id.replace(/[?#].*$/, '')
  const appMatch = normalizedId.match(/^(.*\/apps\/[^/]+)(?:\/|$)/)

  return appMatch?.[1] ?? null
}

export function getScriptName(id: string): string {
  const relativePath = id.split('/apps/')[1] ?? id.replace(/^\//, '')

  return toPageName(relativePath.replace(/\.\w+$/, '').replace(/\//g, '_'))
}

export function getTranslationPaths(id: string): null | {
  baseDir: string
  isComponent: boolean
  isLayout: boolean
  isPage: boolean
  isScript: boolean
  samplePath: string
} {
  if (isVueSubResourceId(id)) {
    return null
  }

  const normalizedId = id.replace(/[?#].*$/, '')
  if (isIgnoredSourcePath(normalizedId)) {
    return null
  }

  const isComponent =
    normalizedId.endsWith('.vue') &&
    ((normalizedId.includes('/apps/') && normalizedId.includes('/components/')) ||
      normalizedId.includes('/apps/spinarium/old-ui/'))
  const isPage = normalizedId.endsWith('.vue') && normalizedId.includes('/pages/')
  const isLayout = normalizedId.endsWith('.vue') && normalizedId.includes('/layouts/')
  const projectRoot = getProjectRoot(normalizedId)
  const isScript =
    !normalizedId.endsWith('.vue') &&
    Boolean(projectRoot) &&
    /\.(?:js|ts)$/.test(normalizedId) &&
    !normalizedId.endsWith('.d.ts')

  if (!isComponent && !isPage && !isLayout && !isScript) {
    return null
  }

  if (isComponent) {
    const componentDir = path.dirname(normalizedId)
    const baseDir = path.join(componentDir, 'translate')

    return {
      baseDir,
      isComponent,
      isLayout,
      isPage,
      isScript,
      samplePath: path.join(baseDir, 'sample.json'),
    }
  }

  if (isPage) {
    const pagesRoot = `${normalizedId.split('/pages/')[0]}/pages`
    const rootDir = path.join(pagesRoot, '..', 'pages-translate')
    const name = getComponentName(normalizedId)
    const baseDir = path.join(rootDir, name)

    return {
      baseDir,
      isComponent,
      isLayout,
      isPage,
      isScript,
      samplePath: path.join(baseDir, 'sample.json'),
    }
  }

  if (isLayout) {
    const layoutsRoot = `${normalizedId.split('/layouts/')[0]}/layouts`
    const layoutPath = path.relative(layoutsRoot, normalizedId).replace(path.extname(normalizedId), '')
    const baseDir = path.join(path.dirname(layoutsRoot), 'layouts-translate', layoutPath)

    return {
      baseDir,
      isComponent,
      isLayout,
      isPage,
      isScript,
      samplePath: path.join(baseDir, 'sample.json'),
    }
  }

  const baseDir = path.join(projectRoot as string, 'script-translate', getComponentName(normalizedId))

  return {
    baseDir,
    isComponent,
    isLayout,
    isPage,
    isScript,
    samplePath: path.join(baseDir, 'sample.json'),
  }
}

export function normalize(input: string): string {
  return input.trim().toLowerCase().replace(/\s+/g, ' ')
}

export function shortHash(input: string): string {
  return crypto.createHash('md5').update(input).digest('hex').slice(0, 4)
}

export function toPageName(input: string): string {
  return input
    .replace(/([a-z0-9])([A-Z])/g, '$1_$2')
    .replace(/[-.\s]+/g, '_')
    .replace(/[^\w$]/g, '')
    .replace(/_+/g, '_')
    .replace(/^_+|_+$/g, '')
    .toLowerCase()
}

export function toSnake(input: string): string {
  return (
    input
      // CamelCase → snake_case
      .replace(/([a-z0-9])([A-Z])/g, '$1_$2')

      // kebab-case / dot.case / spaces → _
      .replace(/[-.\s]+/g, '_')

      // убираем всё кроме a-z0-9_
      .replace(/\W/g, '')

      // множественные ___ → _
      .replace(/_+/g, '_')

      // убрать _ в начале/конце
      .replace(/^_+|_+$/g, '')

      .toLowerCase()
  )
}

function isIgnoredSourcePath(id: string): boolean {
  return IGNORED_SOURCE_SEGMENTS.some((segment) => id.includes(segment))
}

function isVueSubResourceId(id: string): boolean {
  return /[?&]vue&type=/.test(id)
}

function toPageSegmentName(segment: string): string {
  const dynamicMatch = segment.match(/^\[([^\]]+)\]$/)

  if (dynamicMatch) {
    return `$${dynamicMatch[1]}`
  }

  return toSnake(segment)
}

function toPascal(input: string): string {
  return toSnake(input)
    .split('_')
    .filter(Boolean)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join('')
}
