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

  useHead({
    script: config.public.gtmId
      ? [
          {
            async: true,
            src: `https://www.googletagmanager.com/gtm.js?id=${config.public.gtmId}`,
          },
        ]
      : [],
    titleTemplate: (title) => title || config.public.siteName,
  })
</script>
