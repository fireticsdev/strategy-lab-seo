export default defineEventHandler((event) => {
  const config = useRuntimeConfig(event)

  setHeader(event, 'content-type', 'text/plain; charset=utf-8')

  return ['User-agent: *', 'Allow: /', '', `Sitemap: ${config.public.siteUrl}/sitemap.xml`, ''].join('\n')
})
