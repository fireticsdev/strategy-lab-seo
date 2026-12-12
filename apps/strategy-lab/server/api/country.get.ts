// The visitor's country for the display currency. Cloudflare, which proxies the site, adds it to every request
// (CF-IPCountry). Spinarium's country API cannot serve this: its CORS lets only its own domains call it from a
// browser, and called from this server it would see the server's address, not the visitor's.
export default defineEventHandler((event) => {
  // One answer per visitor: never cached here (nuxt.config routeRules), in Cloudflare or in the browser.
  setResponseHeader(event, 'cache-control', 'private, no-store')
  return { country: getVisitorCountry(getRequestHeader(event, 'cf-ipcountry')) }
})
