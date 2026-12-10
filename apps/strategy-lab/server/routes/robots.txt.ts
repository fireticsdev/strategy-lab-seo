// Crawling opens only with NUXT_PUBLIC_INDEXING on the site's own domain; a preview host stays closed.
import { isFlagOn } from '../../utils/flag'

export default defineEventHandler((event) => {
  const config = useRuntimeConfig(event)

  setHeader(event, 'content-type', 'text/plain; charset=utf-8')

  if (!isFlagOn(config.public.indexing)) {
    return ['User-agent: *', 'Disallow: /', ''].join('\n')
  }

  return ['User-agent: *', 'Allow: /', '', `Sitemap: ${config.public.siteUrl}/sitemap.xml`, ''].join('\n')
})
