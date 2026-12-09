<template>
  <figure
    :class="$style.root"
    data-testid="live-paths"
  >
    <svg
      :viewBox="`0 0 ${WIDTH} ${HEIGHT}`"
      preserveAspectRatio="none"
      role="img"
      :aria-label="props.label"
    >
      <line
        :x1="0"
        :x2="WIDTH"
        :y1="y(props.bankroll)"
        :y2="y(props.bankroll)"
        :class="$style.base"
      />
      <line
        v-if="props.goal !== null"
        :x1="0"
        :x2="WIDTH"
        :y1="y(props.bankroll + props.goal)"
        :y2="y(props.bankroll + props.goal)"
        :class="$style.goal"
      />
      <polyline
        v-for="(path, index) in shown"
        :key="`${props.runKey}-${index}`"
        :points="points(path)"
        :class="$style.path"
        :data-end="ending(path)"
        :style="{ animationDelay: `${index * 140}ms` }"
        pathLength="1"
      />
    </svg>
    <figcaption
      v-if="props.goal !== null"
      :class="$style.goalLabel"
      class="text-body-2xs"
      :style="{ top: `${(y(props.bankroll + props.goal) / HEIGHT) * 100}%` }"
    >
      {{ props.goalLabel }}
    </figcaption>
  </figure>
</template>

<script setup lang="ts">
  // Balance paths of the first sessions of the run, drawn as they are played. Same sessions the statistics count.
  const props = withDefaults(
    defineProps<{
      bankroll: number
      goal?: null | number
      goalLabel?: string
      label: string
      maxRounds: number
      paths: number[][]
      /** Changes for every new run so the paths redraw. */
      runKey: number | string
    }>(),
    { goal: null, goalLabel: '' },
  )

  const WIDTH = 600
  const HEIGHT = 220
  const PAD = 10

  const shown = computed(() => props.paths.slice(0, 12))
  const top = computed(() =>
    Math.max(props.bankroll * 1.6, props.bankroll + (props.goal ?? 0) * 1.15, ...shown.value.flat()),
  )

  function ending(path: number[]): string {
    const last = path.at(-1) ?? props.bankroll
    if (props.goal !== null && last >= props.bankroll + props.goal) {
      return 'goal'
    }
    if (last < 1) {
      return 'bust'
    }
    return last > props.bankroll ? 'goal' : 'other'
  }

  /** utils/sim/run.ts records a path point every ceil(maxRounds / 120) rounds. */
  function points(path: number[]): string {
    const stride = Math.max(1, Math.ceil(props.maxRounds / 120))
    const step = (WIDTH * stride) / Math.max(1, props.maxRounds)
    return path
      .map((value, index) => `${Math.min(WIDTH, index * step).toFixed(1)},${y(value).toFixed(1)}`)
      .join(' ')
  }

  function y(value: number): number {
    return HEIGHT - PAD - (Math.max(0, value) / top.value) * (HEIGHT - PAD * 2)
  }
</script>

<style module>
  .root {
    position: relative;
    height: 220px;
    border-radius: var(--lab-radius);
    background:
      linear-gradient(rgba(255, 255, 255, 0.04) 1px, transparent 1px) 0 0 / 100% 44px,
      var(--lab-sunken);

    svg {
      width: 100%;
      height: 100%;
    }

    @media (max-width: 600px) {
      height: 170px;
    }
  }

  .base {
    stroke: rgba(255, 255, 255, 0.22);
    stroke-dasharray: 3 5;
    vector-effect: non-scaling-stroke;
  }

  .goal {
    stroke: var(--lab-gain);
    stroke-dasharray: 6 6;
    opacity: 0.7;
    vector-effect: non-scaling-stroke;
  }

  .goalLabel {
    position: absolute;
    right: 10px;
    transform: translateY(-120%);
    color: var(--lab-gain);
  }

  .path {
    fill: none;
    stroke: var(--lab-accent);
    stroke-width: 1.6;
    stroke-linejoin: round;
    stroke-dasharray: 1;
    stroke-dashoffset: 1;
    opacity: 0.85;
    vector-effect: non-scaling-stroke;
    animation: draw 1.6s ease-out forwards;
  }

  .path[data-end='goal'] {
    stroke: var(--lab-gain);
  }

  .path[data-end='bust'] {
    stroke: #6b7385;
    opacity: 0.6;
  }

  @keyframes draw {
    to {
      stroke-dashoffset: 0;
    }
  }
</style>
