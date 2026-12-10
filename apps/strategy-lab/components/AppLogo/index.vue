<template>
  <span class="lab-brand">
    <img
      src="/probaframe-mark.png"
      alt=""
      width="34"
      height="34"
      class="lab-brand__mark"
    />
    <span
      class="text-title-md"
      :class="$style.name"
    >
      {{ SITE_NAME }}
    </span>
  </span>
</template>

<script setup lang="ts">
  import { SITE_NAME } from '@/data/site'
</script>

<style module>
  /* The smallest phones keep the mark only: currency, language and comparison must fit next to it. */
  .name {
    @media (max-width: 360px) {
      display: none;
    }
  }
</style>
