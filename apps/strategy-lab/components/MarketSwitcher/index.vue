<template>
  <label
    :class="$style.market"
    :title="t('Your country: sets number formats, the age limit and which game links are allowed')"
  >
    <BrickIcon
      name="location"
      class="size-4 shrink-0"
    />
    <span class="sr-only">{{ t('Your country') }}</span>
    <select
      :value="country"
      data-testid="market-select"
      @change="setCountry(($event.target as HTMLSelectElement).value)"
    >
      <option
        v-for="option in options"
        :key="option.value"
        :value="option.value"
      >
        {{ option.label }}
      </option>
    </select>
    <BrickIcon
      name="chevron-down"
      class="size-4 shrink-0"
    />
  </label>
</template>

<script setup lang="ts">
  // Country, not language: one language serves several markets with different rules (data/markets.ts).
  const { t } = useLocale()
  const { country, options, setCountry } = useMarket()
</script>

<style module>
  .market {
    display: inline-flex;
    align-items: center;
    gap: 8px;
    min-height: 40px;
    padding: 0 12px;
    border-radius: 12px;
    background: var(--lab-raised);
    color: var(--lab-accent);
    cursor: pointer;
    transition: background 0.15s ease;

    &:hover {
      background: var(--lab-high);
    }

    select {
      max-width: 180px;
      appearance: none;
      background: transparent;
      color: var(--lab-text);
      font-size: 14px;
      font-weight: 600;
      cursor: pointer;
    }

    option {
      background: var(--lab-surface);
    }
  }
</style>
