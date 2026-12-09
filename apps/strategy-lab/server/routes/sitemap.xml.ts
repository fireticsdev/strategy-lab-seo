// Sitemap with hreflang alternates. Only page/locale pairs that have a content file are listed.
import { DEFAULT_LOCALE, getLocaleIso, getLocalizedPath } from '../../data/site'

export default defineEventHandler((event) => {
  const config = useRuntimeConfig(event)
  const siteUrl = config.public.siteUrl
  const index = config.contentIndex as Record<string, string[]>

  const urls = Object.entries(index)
    .sort(([left], [right]) => left.localeCompare(right))
    .flatMap(([id, locales]) =>
      locales.map((locale) => {
        const alternates = locales
          .map(
            (code) =>
              `    <xhtml:link rel="alternate" hreflang="${getLocaleIso(code)}" href="${siteUrl}${getLocalizedPath(id, code)}"/>`,
          )
          .concat(
            locales.includes(DEFAULT_LOCALE)
              ? [
                  `    <xhtml:link rel="alternate" hreflang="x-default" href="${siteUrl}${getLocalizedPath(id, DEFAULT_LOCALE)}"/>`,
                ]
              : [],
          )
          .join('\n')

        return `  <url>\n    <loc>${siteUrl}${getLocalizedPath(id, locale)}</loc>\n${alternates}\n  </url>`
      }),
    )

  setHeader(event, 'content-type', 'application/xml; charset=utf-8')

  return [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">',
    ...urls,
    '</urlset>',
  ].join('\n')
})
