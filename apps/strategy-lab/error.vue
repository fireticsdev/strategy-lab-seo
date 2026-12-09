<template>
  <NuxtLayout>
    <div
      class="mx-auto flex w-full max-w-7xl flex-col items-center gap-6 px-6 py-24 text-center mb:px-4 mb:py-16"
      data-testid="error-page"
    >
      <span
        class="text-display-xl"
        :class="[fx.textGradient]"
      >
        {{ props.error.statusCode }}
      </span>
      <h1 class="text-headline-lg text-plain-950">
        {{ props.error.statusCode === 404 ? t('This page does not exist') : t('Something went wrong') }}
      </h1>
      <BrickButton
        color="main"
        variant="solid"
        size="lg"
        data-testid="error-page-home"
        @click="goHome"
      >
        {{ t('Go to the lab') }}
      </BrickButton>
    </div>
  </NuxtLayout>
</template>

<script setup lang="ts">
  import type { NuxtError } from '#app'

  import fx from '@/assets/css/fx.module.css'

  const props = withDefaults(defineProps<{ error: NuxtError }>(), {})

  const { localePath, t } = useLocale()

  useSeoMeta({ robots: 'noindex' })

  function goHome(): void {
    clearError({ redirect: localePath('/') })
  }
</script>
