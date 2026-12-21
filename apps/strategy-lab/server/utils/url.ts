/**
 * The lowercase form of a page path with capitals (/AI-Predictor → /ai-predictor), or undefined when the path is
 * already lowercase or is not a page: a file (an extension in the last segment) or anything under /_, such as the
 * build assets in /_nuxt/, whose hashes are case-sensitive.
 */
export function getLowercasePath(pathname: string): string | undefined {
  if (pathname.startsWith('/_') || /\.[\da-z]+$/i.test(pathname)) {
    return undefined
  }

  const lowercase = pathname.toLowerCase()

  return lowercase === pathname ? undefined : lowercase
}

/** Match the pathname only. Versioned JSON must stay fetchable for rendering, outside search results. */
export function isJsonResource(pathname: string): boolean {
  return /\.json$/i.test(pathname)
}
