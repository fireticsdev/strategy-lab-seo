<template>
  <span
    :class="$style.art"
    aria-hidden="true"
  >
    <img
      v-if="art?.image && !failed"
      :src="art.image"
      :alt="art.title"
      :class="$style.photo"
      :loading="priority ? 'eager' : 'lazy'"
      :fetchpriority="priority === 'high' ? 'high' : undefined"
      decoding="async"
      width="400"
      height="400"
      @error="failed = true"
    />
    <template v-else>
      <BrickIcon
        name="gamepad"
        :class="$style.fallback"
      />
      <span
        v-if="label"
        :class="$style.label"
      >
        {{ label }}
      </span>
    </template>
  </span>
</template>

<script setup lang="ts">
  // Cover of a Spinarium original: catalogue art without the casino line (data/games.ts). A plain tile with the game name
  // stands in when the image is missing or fails to load.
  import { ORIGINAL_GAMES } from '@/data/games'

  // `priority`: the image is in the first screen (eager), or is its largest one (high, the LCP).
  const {
    label = undefined,
    priority = undefined,
    slug,
  } = defineProps<{ label?: string; priority?: 'eager' | 'high'; slug: string }>()
  const failed = ref(false)
  const art = computed(() => ORIGINAL_GAMES.find((item) => item.id === slug || item.lab === slug))
  watch(
    () => slug,
    () => {
      failed.value = false
    },
  )
</script>

<style module>
  .art {
    position: relative;
    display: block;
    overflow: hidden;
    width: 100%;
    height: 100%;
    min-height: 0;
    background: linear-gradient(145deg, var(--lab-raised), var(--lab-sunken));
  }

  .photo {
    position: absolute;
    inset: 0;
    width: 100%;
    height: 100%;
    object-fit: cover;
    transition: transform 0.5s ease;
  }

  :global(a:hover) .photo,
  :global(button:hover) .photo {
    transform: scale(1.05);
  }

  .fallback {
    position: absolute;
    top: 50%;
    left: 50%;
    color: rgba(255, 255, 255, 0.7);
    font-size: 44px;
    transform: translate(-50%, -50%);
  }

  .label {
    position: absolute;
    right: 0;
    bottom: 0;
    left: 0;
    overflow: hidden;
    padding: 18px 12px 10px;
    color: #ffffff;
    font-size: 16px;
    font-weight: 800;
    text-overflow: ellipsis;
    text-transform: uppercase;
    white-space: nowrap;
  }

  @media (prefers-reduced-motion: reduce) {
    .photo {
      transition: none;
    }
  }
</style>
