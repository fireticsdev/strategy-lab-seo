<template>
  <figure
    :class="$style.root"
    :data-tone="props.tone"
    data-testid="gauge-dial"
  >
    <svg
      viewBox="0 0 240 136"
      role="img"
      :aria-label="`${props.label}: ${props.text}`"
    >
      <defs>
        <linearGradient
          :id="gradientId"
          x1="0"
          x2="1"
          y1="0"
          y2="0"
        >
          <stop
            offset="0"
            :class="$style.stopFrom"
          />
          <stop
            offset="1"
            :class="$style.stopTo"
          />
        </linearGradient>
      </defs>
      <path
        :d="arc(0, 1)"
        :class="$style.track"
      />
      <path
        v-for="tick in ticks"
        :key="tick"
        :d="tickPath(tick)"
        :class="$style.tick"
      />
      <path
        v-if="props.interval"
        :d="arc(props.interval.low, props.interval.high)"
        :class="$style.band"
      />
      <path
        :d="arc(0, clamped)"
        :class="$style.value"
        :stroke="`url(#${gradientId})`"
      />
      <g
        :class="$style.needle"
        :style="{ transform: `rotate(${clamped * 180 - 90}deg)` }"
      >
        <line
          x1="120"
          y1="120"
          x2="120"
          y2="40"
        />
        <circle
          cx="120"
          cy="120"
          r="6"
        />
      </g>
    </svg>
    <figcaption :class="$style.caption">
      <strong class="text-display-sm">{{ props.text }}</strong>
      <span class="text-body-xs">{{ props.label }}</span>
      <span
        v-if="props.hint"
        class="text-body-2xs"
        :class="$style.hint"
      >
        {{ props.hint }}
      </span>
    </figcaption>
  </figure>
</template>

<script setup lang="ts">
  // Speedometer-style dial for a live share (0..1) with its confidence band. The needle follows real values.
  import type { Interval } from '@/utils/sim/stats'

  const props = withDefaults(
    defineProps<{
      hint?: string
      interval?: Interval | null
      label: string
      text: string
      tone?: 'accent' | 'gain'
      value: number
    }>(),
    { hint: '', interval: null, tone: 'gain' },
  )

  const gradientId = `gauge-${useId()}`
  const ticks = [0, 0.25, 0.5, 0.75, 1]
  const clamped = computed(() => Math.min(1, Math.max(0, props.value)))
  const RADIUS = 96
  const CENTER_X = 120
  const CENTER_Y = 120

  function arc(from: number, to: number): string {
    const start = point(Math.max(0, from))
    const end = point(Math.min(1, Math.max(to, from + 0.0001)))
    return `M ${start[0]} ${start[1]} A ${RADIUS} ${RADIUS} 0 0 1 ${end[0]} ${end[1]}`
  }

  function point(share: number, radius = RADIUS): [number, number] {
    const angle = Math.PI * (1 - share)
    return [CENTER_X + radius * Math.cos(angle), CENTER_Y - radius * Math.sin(angle)]
  }

  function tickPath(share: number): string {
    const outer = point(share, RADIUS + 14)
    const inner = point(share, RADIUS + 8)
    return `M ${inner[0]} ${inner[1]} L ${outer[0]} ${outer[1]}`
  }
</script>

<style module>
  .root {
    position: relative;
    display: grid;
    justify-items: center;
    width: 100%;
    max-width: 300px;
    margin: 0 auto;

    svg {
      width: 100%;
      overflow: visible;
    }
  }

  .track {
    fill: none;
    stroke: rgba(255, 255, 255, 0.07);
    stroke-width: 14;
    stroke-linecap: round;
  }

  .tick {
    stroke: rgba(255, 255, 255, 0.18);
    stroke-width: 2;
  }

  .band {
    fill: none;
    stroke: rgba(255, 255, 255, 0.16);
    stroke-width: 24;
    transition: d 0.4s ease;
  }

  .value {
    fill: none;
    stroke-width: 14;
    stroke-linecap: round;
    transition: d 0.4s ease;
    filter: drop-shadow(0 0 10px rgba(52, 211, 153, 0.35));
  }

  .stopFrom {
    stop-color: color-mix(in srgb, var(--lab-accent) 55%, transparent);
  }

  .stopTo {
    stop-color: var(--lab-accent);
  }

  .root[data-tone='accent'] .stopTo {
    stop-color: var(--lab-accent);
  }

  .root[data-tone='accent'] .value {
    filter: drop-shadow(0 0 10px color-mix(in srgb, var(--lab-accent) 40%, transparent));
  }

  .needle {
    transform-origin: 120px 120px;
    transition: transform 0.45s cubic-bezier(0.34, 1.4, 0.64, 1);

    line {
      stroke: var(--lab-text);
      stroke-width: 3;
      stroke-linecap: round;
    }

    circle {
      fill: var(--lab-text);
    }
  }

  .caption {
    display: grid;
    justify-items: center;
    gap: 2px;
    margin-top: -18px;
    text-align: center;

    strong {
      color: var(--lab-text);
      font-variant-numeric: tabular-nums;
    }

    span {
      color: var(--lab-muted);
    }
  }

  .root[data-tone='gain'] .caption strong {
    color: var(--lab-gain);
  }

  .hint {
    color: var(--lab-faint) !important;
    font-variant-numeric: tabular-nums;
  }
</style>
