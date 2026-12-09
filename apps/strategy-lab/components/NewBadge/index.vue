<template>
  <span
    class="text-body-strong-2xs"
    :class="$style.badge"
  >
    {{ t('NEW') }}
  </span>
</template>

<script setup lang="ts">
  // Marks something new on the site (the AI predictor): a small gold tag next to its name.
  const { t } = useLocale()
</script>

<style module>
  /* Doubled class: cards colour their own spans (muted text), the tag keeps dark ink on gold everywhere. */
  .badge.badge {
    display: inline-grid;
    flex: none;
    place-items: center;
    height: 18px;
    padding: 0 6px;
    border-radius: 6px;
    background: var(--lab-accent-fill);
    color: var(--lab-ink);
    font-weight: 800;
    letter-spacing: 0.06em;
    line-height: 1;
    vertical-align: middle;
  }
</style>
