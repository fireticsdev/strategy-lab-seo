// The roulette chart of the systems study, for other sites to embed with a link to the study page.
export default defineEventHandler((event) => {
  setHeader(event, 'content-type', 'image/svg+xml; charset=utf-8')

  return renderEmbedChart('roulette', useRuntimeConfig(event).public.siteUrl)
})
