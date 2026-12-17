<template>
  <img
    v-if="image && !failed"
    :src="image"
    :alt="title"
    aria-hidden="true"
    :class="$style.photo"
    :loading="priority ? 'eager' : 'lazy'"
    :fetchpriority="priority === 'high' ? 'high' : undefined"
    decoding="async"
    width="160"
    height="160"
    @error="failed = true"
  />
  <svg
    v-else
    :class="$style.cover"
    viewBox="0 0 160 120"
    preserveAspectRatio="xMidYMid slice"
    aria-hidden="true"
    focusable="false"
  >
    <defs>
      <linearGradient
        :id="`${uid}-g`"
        x1="0"
        y1="0"
        x2="1"
        y2="1"
      >
        <stop
          offset="0"
          :stop-color="`hsl(${hue} 70% 34%)`"
        />
        <stop
          offset="1"
          :stop-color="`hsl(${(hue + 50) % 360} 65% 14%)`"
        />
      </linearGradient>
    </defs>
    <rect
      width="160"
      height="120"
      :fill="`url(#${uid}-g)`"
    />
    <g
      v-if="pattern === 0"
      fill="none"
      stroke="#fff"
      opacity="0.14"
    >
      <circle
        v-for="ring in 5"
        :key="ring"
        cx="130"
        cy="20"
        :r="ring * 18"
        stroke-width="2"
      />
    </g>
    <g
      v-else-if="pattern === 1"
      fill="#fff"
      opacity="0.14"
    >
      <circle
        v-for="dot in 40"
        :key="dot"
        :cx="((dot - 1) % 8) * 22 + 6"
        :cy="Math.floor((dot - 1) / 8) * 26 + 8"
        r="2.5"
      />
    </g>
    <g
      v-else
      stroke="#fff"
      opacity="0.12"
    >
      <path
        v-for="line in 9"
        :key="line"
        :d="`M${line * 26 - 80} 120 L${line * 26} 0`"
        stroke-width="7"
      />
    </g>
    <text
      x="14"
      y="98"
      font-size="54"
      font-weight="800"
      fill="#fff"
      opacity="0.92"
    >
      {{ monogram }}
    </text>
  </svg>
</template>

<script setup lang="ts">
  // Catalogue cover: the game's own artwork when the catalogue has it, otherwise a generated card
  // (deterministic per game) so a missing or broken image never leaves a hole.
  // `priority`: the image is in the first screen (eager), or is its largest one (high, the LCP).
  const {
    category,
    id,
    image = undefined,
    priority = undefined,
    title,
  } = defineProps<{ category: string; id: number; image?: string; priority?: 'eager' | 'high'; title: string }>()
  const failed = ref(false)

  const uid = useId()
  const CATEGORY_HUE: Record<string, number> = {
    cards: 150,
    casual: 85,
    craps: 200,
    crash: 95,
    instant: 280,
    live_casino: 330,
    lottery: 45,
    original: 25,
    poker: 170,
    roulette: 350,
    slots: 260,
  }
  const hash = computed(() => {
    let value = id
    for (const char of title) {
      value = (value * 31 + char.charCodeAt(0)) % 9973
    }
    return value
  })
  const hue = computed(() => ((CATEGORY_HUE[category] ?? 220) + (hash.value % 50) - 25 + 360) % 360)
  const pattern = computed(() => hash.value % 3)
  const monogram = computed(() =>
    title
      .replace(/[^\p{L}\p{N}\s]/gu, '')
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((word) => word[0]?.toUpperCase())
      .join(''),
  )
</script>

<style module>
  .cover,
  .photo {
    display: block;
    width: 100%;
    height: 100%;
  }

  .photo {
    object-fit: cover;
    background: var(--lab-raised);
  }
</style>
