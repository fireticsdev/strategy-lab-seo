<template>
  <ul
    class="text-body-xs"
    :class="$style.root"
    :aria-label="t('RTP classes')"
    data-testid="rtp-legend"
  >
    <li :class="$style.title">{{ t('Card colour = RTP class') }}</li>
    <li
      v-for="item in classes"
      :key="item.rarity"
      :data-rarity="item.rarity"
    >
      <i aria-hidden="true"></i>
      <span>{{ item.label }}</span>
    </li>
  </ul>
</template>

<script setup lang="ts">
  // What the colours of the game cards mean: the RTP classes of utils/rarity.ts, highest first.
  import { RTP_CLASSES } from '@/utils/rarity'

  const { t } = useLocale()
  const { formatPercent } = useMarket()

  const classes = computed(() => [
    ...RTP_CLASSES.map(([floor, rarity], index) => {
      const ceiling = RTP_CLASSES[index - 1]?.[0]
      return {
        label: ceiling
          ? `${formatPercent(floor / 100, 0)} – ${formatPercent(ceiling / 100, 0)}`
          : t('%s and up', [formatPercent(floor / 100, 0)]),
        rarity,
      }
    }),
    {
      label: t('below %s', [formatPercent((RTP_CLASSES.at(-1)?.[0] ?? 0) / 100, 0)]),
      rarity: 'industrial' as const,
    },
  ])
</script>

<style module>
  .root {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 8px;
    color: var(--lab-muted);

    li {
      display: inline-flex;
      align-items: center;
      gap: 8px;
      min-height: 28px;
      padding: 0 12px;
      border-radius: 999px;
      background: var(--lab-raised);
      font-variant-numeric: tabular-nums;
      white-space: nowrap;
    }

    i {
      width: 8px;
      height: 8px;
      border-radius: 999px;
      background: var(--rarity);
      box-shadow: 0 0 10px 1px var(--rarity);
    }
  }

  .title {
    padding: 0 !important;
    background: none !important;
    color: var(--lab-faint);
  }
</style>
