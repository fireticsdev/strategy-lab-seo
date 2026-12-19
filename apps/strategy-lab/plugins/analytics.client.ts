// Google Tag Manager (NUXT_PUBLIC_GTM_ID), or GA4 alone when there is no container (NUXT_PUBLIC_GA4_ID); otherwise
// use an existing edge integration without injecting a second script. This runs with the app, which starts after the first paint or interaction
// (server/plugins/deferred-assets.ts), so the tags never compete with the first frame. Events sent before the script
// arrives wait in the queue and go out when it loads.
import { setAnalyticsMode } from '@/composables/analytics'

const GTM_ID = /^GTM-[\dA-Z]{4,12}$/
const GA4_ID = /^G-[\dA-Z]{4,16}$/

export default defineNuxtPlugin(() => {
  const { ga4Id, gtmId } = useRuntimeConfig().public
  const target = window as unknown as { dataLayer: unknown[] }
  target.dataLayer ??= []

  if (GTM_ID.test(gtmId)) {
    setAnalyticsMode('gtm')
    // The start event of Google's own snippet: the container's page view triggers ("All Pages") fire on it.
    target.dataLayer.push({ event: 'gtm.js', 'gtm.start': Date.now() })
    addScript(`https://www.googletagmanager.com/gtm.js?id=${gtmId}`)
  } else if (GA4_ID.test(ga4Id)) {
    // gtag.js reads its commands as Arguments objects, as in Google's snippet; an array is ignored.
    const gtag = function (..._: unknown[]): void {
      // eslint-disable-next-line prefer-rest-params
      target.dataLayer.push(arguments)
    }
    gtag('js', new Date())
    // Page views, including those of in-app navigations (history changes), come from GA4's enhanced measurement.
    gtag('config', ga4Id)
    setAnalyticsMode(gtag)
    addScript(`https://www.googletagmanager.com/gtag/js?id=${ga4Id}`)
  }
})

function addScript(src: string): void {
  const script = document.createElement('script')
  script.async = true
  script.src = src
  document.head.append(script)
}
