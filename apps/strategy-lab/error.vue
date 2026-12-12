<template>
  <NuxtLayout>
    <LabErrorPage :statusCode="props.error.statusCode ?? 500" />
  </NuxtLayout>
</template>

<script setup lang="ts">
  import type { NuxtError } from '#app'

  const props = defineProps<{ error: NuxtError }>()

  useSeoMeta({ robots: 'noindex' })
</script>
