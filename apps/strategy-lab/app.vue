<template>
  <div
    v-if="isLoading"
    class="lab-route-loading"
    role="status"
  >
    <span class="sr-only">{{ t('Loading page') }}</span>
  </div>
  <NuxtLayout>
    <NuxtPage />
  </NuxtLayout>
</template>

<script setup lang="ts">
  const config = useRuntimeConfig()
  const { isLoading } = useLoadingIndicator({ throttle: 120 })
  const { t } = useLocale()

  // GTM or GA4 load in plugins/analytics.client.ts, after the first frame.
  useHead({
    titleTemplate: (title) => title || config.public.siteName,
  })
</script>
