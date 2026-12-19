<template>
  <LabRouteLoading />
  <NuxtLayout>
    <NuxtPage />
  </NuxtLayout>
</template>

<script setup lang="ts">
  const config = useRuntimeConfig()

  // GTM or GA4 load in plugins/analytics.client.ts, after the first frame.
  useHead({
    titleTemplate: (title) => title || config.public.siteName,
  })
</script>
