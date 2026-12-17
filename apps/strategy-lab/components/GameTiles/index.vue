<template>
  <div
    ref="rootRef"
    :class="$style.games"
    role="radiogroup"
    :aria-label="t('Game')"
    :data-fade="fade"
    @scroll.passive="measure"
  >
    <button
      v-for="item in items"
      :key="item.id"
      type="button"
      role="radio"
      :aria-checked="model === item.id"
      :class="$style.tile"
      :data-active="model === item.id || undefined"
      :data-testid="`${testid}-${item.id}`"
      @click="model = item.id"
    >
      <img
        :src="item.cover"
        :alt="item.title"
        aria-hidden="true"
        width="72"
        height="72"
        loading="lazy"
      />
      <span class="text-body-strong-xs">{{ item.title }}</span>
    </button>
  </div>
</template>

<script setup lang="ts">
  export interface GameTile {
    cover: string
    id: string
    title: string
  }

  defineProps<{ items: GameTile[]; testid: string }>()
  const model = defineModel<string>({ required: true })
  const { t } = useLocale()
  const rootRef = ref<HTMLElement>()
  /** Which edges of the row hide more tiles: the fade shows only where the row can still scroll. */
  const fade = ref<'both' | 'end' | 'start'>()
  let observer: ResizeObserver | undefined

  function measure(): void {
    const element = rootRef.value
    if (!element) {
      return
    }
    const start = element.scrollLeft > 1
    const end = element.scrollLeft + element.clientWidth < element.scrollWidth - 1
    if (start && end) {
      fade.value = 'both'
    } else if (start || end) {
      fade.value = start ? 'start' : 'end'
    } else {
      fade.value = undefined
    }
  }

  onMounted(() => {
    measure()
    observer = new ResizeObserver(measure)
    if (rootRef.value) {
      observer.observe(rootRef.value)
    }
  })

  onBeforeUnmount(() => {
    observer?.disconnect()
  })
</script>

<style module>
  .games {
    display: grid;
    grid-auto-columns: 88px;
    grid-auto-flow: column;
    gap: 8px;
    overflow-x: auto;
    margin-inline: -4px;
    padding: 4px;
    scroll-padding-inline: 4px;
    scroll-snap-type: x mandatory;
    overscroll-behavior-x: contain;
    scrollbar-width: none;

    &::-webkit-scrollbar {
      display: none;
    }
  }

  /* An alpha mask, not a colour: the row fades out on the side that still has tiles to scroll to. */
  .games[data-fade='end'] {
    mask-image: linear-gradient(90deg, #000000 calc(100% - 48px), transparent);
  }

  .games[data-fade='start'] {
    mask-image: linear-gradient(90deg, transparent, #000000 48px);
  }

  .games[data-fade='both'] {
    mask-image: linear-gradient(90deg, transparent, #000000 48px, #000000 calc(100% - 48px), transparent);
  }

  .tile {
    display: grid;
    scroll-snap-align: start;
    justify-items: center;
    gap: 6px;
    padding: 6px 4px 8px;
    border: 1px solid transparent;
    border-radius: 16px;
    color: var(--lab-muted);
    transition:
      border-color 0.2s ease,
      background 0.2s ease;

    img {
      width: 72px;
      height: 72px;
      border-radius: 14px;
      object-fit: cover;
      filter: saturate(0.8);
      transition:
        transform 0.2s ease,
        filter 0.2s ease;
    }

    &:hover img {
      transform: translateY(-2px);
      filter: none;
    }
  }

  .tile[data-active] {
    border-color: color-mix(in srgb, var(--lab-accent) 60%, transparent);
    background: var(--lab-accent-soft);
    color: var(--lab-text);

    img {
      filter: none;
    }
  }
</style>
