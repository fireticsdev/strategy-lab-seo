// One public URL per page, and nothing indexable before the site goes live on its own domain.
// - Before launch (NUXT_PUBLIC_INDEXING off) every response carries X-Robots-Tag: noindex, so a preview host such as
//   *.up.railway.app never enters the index; robots.txt also blocks crawling (server/routes/robots.txt.ts).
// - Once indexing is on, a request on any other host (the Railway domain, www) gets a 301 to the site's own host.
// - /path/ and /path/index.html redirect to /path (prerendered pages are files and would answer on every form), and a
//   page path with capitals to its lowercase form (the router matches any case). Files keep their case: build assets
//   under /_nuxt/ carry case-sensitive hashes.
// - JSON data (including versioned Nuxt payloads, translations and downloads) can be fetched but not indexed.
// - The IndexNow key file (/<key>.txt) answers with the key.
// The handler goes first in the h3 stack: Nitro serves public files and prerendered pages before any
// server/middleware, so a middleware there would run too late for them.
import { createError, eventHandler, getRequestURL, sendRedirect, setResponseHeader } from 'h3'

import { isFlagOn } from '../../utils/flag'
import { getLowercasePath, isJsonResource } from '../utils/url'

/** Hosts that must answer as they are: local runs, the prerender fetches and the Railway healthcheck. */
const LOCAL_HOSTS = new Set(['127.0.0.1', 'healthcheck.railway.app', 'localhost'])

const RESEARCH_FILES = new Set([
  '/research/plinko-slot-odds.csv',
  '/research/roulette-check.csv',
  '/research/roulette-check.py.txt',
  '/research/stopping-times.ipynb',
])

export default defineNitroPlugin((nitroApp) => {
  const config = useRuntimeConfig()
  const isIndexing = isFlagOn(config.public.indexing)
  const siteHost = getHost(config.public.siteUrl)
  const indexNowKey = String(config.indexNowKey ?? '').trim()

  nitroApp.h3App.stack.unshift({
    handler: eventHandler((event) => {
      const url = getRequestURL(event, { xForwardedHost: true })
      const isRead = event.method === 'GET' || event.method === 'HEAD'

      if (!isIndexing) {
        setResponseHeader(event, 'x-robots-tag', 'noindex, nofollow')
      } else if (isJsonResource(url.pathname) || RESEARCH_FILES.has(url.pathname)) {
        setResponseHeader(event, 'x-robots-tag', 'noindex')
      }

      if (!isRead) {
        return
      }

      const host = url.host.toLowerCase()

      if (isIndexing && siteHost && host && host !== siteHost && !LOCAL_HOSTS.has(url.hostname)) {
        return sendRedirect(event, `${config.public.siteUrl}${url.pathname}${url.search}`, 301)
      }

      // The asset directory has no index. Do not turn a missing directory into a redirect to another 404.
      if (url.pathname === '/_nuxt/') {
        throw createError({ statusCode: 404, statusMessage: 'Not Found' })
      }

      if (url.pathname.endsWith('/index.html') || (url.pathname.length > 1 && url.pathname.endsWith('/'))) {
        return sendRedirect(
          event,
          `${url.pathname.replace(/\/(index\.html)?$/, '').replace(/\/+$/, '') || '/'}${url.search}`,
          301,
        )
      }

      const lowercase = getLowercasePath(url.pathname)

      if (lowercase) {
        return sendRedirect(event, `${lowercase}${url.search}`, 301)
      }

      if (indexNowKey && url.pathname === `/${indexNowKey}.txt`) {
        setResponseHeader(event, 'content-type', 'text/plain; charset=utf-8')

        return indexNowKey
      }
    }),
    route: '',
  })
})

function getHost(siteUrl: string): string {
  try {
    const { host, hostname } = new URL(siteUrl)

    return LOCAL_HOSTS.has(hostname) ? '' : host.toLowerCase()
  } catch {
    return ''
  }
}
