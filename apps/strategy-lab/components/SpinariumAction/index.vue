<template>
  <div
    v-if="canLinkGames"
    :class="$style.root"
  >
    <button
      class="lab-spinarium-action"
      type="button"
      data-testid="spinarium-action"
      @click="open"
    >
      {{ caption ?? t('See the game terms') }}
      <BrickIcon
        name="arrow-right"
        class="size-4"
      />
    </button>
  </div>
</template>

<script setup lang="ts">
  // The only way out to the casino: an 18+ age gate and UTM tags (useSpinarium). The site names no brand, so the
  // button carries no disclosure line. Hidden in markets where the site does not link to games.
  const props = defineProps<{ caption?: string; path: string; target: string }>()
  const { t } = useLocale()
  const spinarium = useSpinarium()
  const { canLinkGames } = useMarket()

  function open(): void {
    spinarium.openHere(props.path, props.target)
  }
</script>

<style module>
  /* The way to the game is the target action: it takes the whole width of its block. */
  .root {
    display: grid;
    gap: 8px;
    width: 100%;
    min-width: 0;
  }
</style>
