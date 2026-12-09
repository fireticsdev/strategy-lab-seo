<template>
  <div class="lab-layout relative flex min-h-dvh flex-col">
    <LabAppHeader />
    <main class="relative flex-1 pb-16 tb:pb-12">
      <slot />
    </main>
    <LabAppFooter />
    <LabMobileNav />
    <LabGameSheet />
    <LabTacticSheet />
    <LabCompareDock />
    <LabAgeGate />
  </div>
</template>

<script setup lang="ts">
  import { DEFAULT_LOCALE, LOCALES } from '@/data/site'
  import { getBrowserLocale, LOCALE_STORAGE_KEY } from '@/utils/browser-locale'

  const { detect } = useCurrency()
  const market = useMarket()
  const compare = useCompare()
  const route = useRoute()
  const { locale } = useLocale()

  /**
   * A visitor who lands on an English page gets the language of the browser when the site has it. A choice made in
   * the language switcher is stored and wins; a page opened in another language stays as it is, and crawlers
   * always keep the page they asked for.
   */
  async function detectLocale(): Promise<void> {
    if (
      locale.value !== DEFAULT_LOCALE ||
      navigator.webdriver ||
      /bot|crawl|spider|slurp|lighthouse/i.test(navigator.userAgent)
    ) {
      return
    }
    let stored: null | string = null
    try {
      stored = localStorage.getItem(LOCALE_STORAGE_KEY)
    } catch {
      stored = null
    }
    const next =
      stored && (LOCALES as readonly string[]).includes(stored)
        ? stored
        : getBrowserLocale(navigator.languages ?? [navigator.language])
    if (!next || next === DEFAULT_LOCALE) {
      return
    }
    await navigateTo(
      { hash: route.hash, path: route.path === '/' ? `/${next}` : `/${next}${route.path}`, query: route.query },
      { replace: true },
    )
  }

  // After hydration: the prerendered HTML is in USD and uses the language's default market; the visitor's
  // language, currency and country are applied on the client.
  onMounted(() => {
    detect()
    market.detect()
    compare.restore()
    detectLocale()
  })
</script>
