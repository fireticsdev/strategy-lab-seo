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
    <LabLocaleHint />
    <LabAgeGate />
  </div>
</template>

<script setup lang="ts">
  const { detect } = useCurrency()
  const market = useMarket()
  const compare = useCompare()

  // After hydration: the prerendered HTML is in USD and uses the language's default market; the visitor's
  // currency and country are applied on the client. The page language never changes by itself: LabLocaleHint
  // offers the visitor's language when the page is written in it.
  onMounted(() => {
    detect()
    market.detect()
    compare.restore()
  })
</script>
