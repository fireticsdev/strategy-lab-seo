<template>
  <figure
    :class="$style.root"
    data-testid="dot-grid"
  >
    <div
      :class="$style.grid"
      role="img"
      :aria-label="summary"
    >
      <span
        v-for="(dot, index) in dots"
        :key="index"
        :data-key="dot ?? undefined"
        :style="{ transitionDelay: `${(index % 10) * 12}ms` }"
      />
    </div>
    <figcaption :class="$style.legend">
      <span
        v-for="part in props.parts"
        :key="part.key"
        :data-key="part.key"
        class="text-body-2xs"
      >
        <i aria-hidden="true"></i>
        {{ part.label }}
      </span>
    </figcaption>
  </figure>
</template>

<script setup lang="ts">
  // 100 dots, each one hundredth of the sessions played so far, coloured by how those sessions ended.
  // FiveThirtyEight-style "out of 100 runs" view of the live simulation.
  const props = withDefaults(
    defineProps<{
      /** Share of the planned sessions already played, 0..1. */
      filled: number
      parts: { key: 'bust' | 'goal' | 'other'; label: string; share: number }[]
    }>(),
    {},
  )

  const { formatPercent } = useMarket()

  const dots = computed((): (null | string)[] => {
    const filled = Math.round(Math.min(1, Math.max(0, props.filled)) * 100)
    const total = props.parts.reduce((sum, part) => sum + part.share, 0) || 1
    return Array.from({ length: 100 }, (_, index) => {
      if (index >= filled) {
        return null
      }
      // The dot's position among the filled ones, matched to the cumulative shares of the outcomes.
      const position = ((index + 0.5) / filled) * total
      let cumulative = 0
      for (const part of props.parts) {
        cumulative += part.share
        if (position <= cumulative) {
          return part.key
        }
      }
      return props.parts.at(-1)?.key ?? null
    })
  })

  const summary = computed(() =>
    props.parts.map((part) => `${part.label}: ${formatPercent(part.share, 0)}`).join(', '),
  )
</script>

<style module>
  .root {
    display: grid;
    gap: 10px;
  }

  .grid {
    display: grid;
    grid-template-columns: repeat(20, 1fr);
    gap: 4px;

    span {
      aspect-ratio: 1;
      border-radius: 50%;
      background: rgba(255, 255, 255, 0.05);
      box-shadow: inset 0 0 0 1px rgba(255, 255, 255, 0.06);
      transition:
        background 0.35s ease,
        transform 0.35s ease;
    }

    span[data-key] {
      transform: scale(1.05);
      box-shadow: none;
    }

    span[data-key='goal'] {
      background: var(--lab-gain);
      box-shadow: 0 0 8px rgba(52, 211, 153, 0.45);
    }

    span[data-key='other'] {
      background: var(--lab-accent);
    }

    span[data-key='bust'] {
      background: #4b5263;
    }
  }

  .legend {
    display: flex;
    flex-wrap: wrap;
    gap: 6px 14px;
    color: var(--lab-muted);

    span {
      display: inline-flex;
      align-items: center;
      gap: 6px;
    }

    i {
      width: 8px;
      height: 8px;
      border-radius: 50%;
    }

    [data-key='goal'] i {
      background: var(--lab-gain);
    }

    [data-key='other'] i {
      background: var(--lab-accent);
    }

    [data-key='bust'] i {
      background: #4b5263;
    }
  }
</style>
