<template>
  <div
    v-if="isLoading"
    class="lab-route-loading"
    role="status"
  >
    <span class="sr-only">{{ t('Loading page') }}</span>
  </div>
</template>

<script setup lang="ts">
  const { isLoading } = useLoadingIndicator({ throttle: 120 })
  const { t } = useLocale()
</script>
