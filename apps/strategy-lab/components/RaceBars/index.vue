<template>
  <TransitionGroup
    tag="ol"
    :class="$style.root"
    :moveClass="$style.move"
    v-bind="{ 'aria-label': props.label, 'data-testid': 'race-bars' }"
  >
    <li
      v-for="(item, index) in ordered"
      :key="item.id"
      :class="$style.row"
      :data-cover="item.cover ? '' : undefined"
      :data-own="item.own || undefined"
      :data-live="item.progress < 1 || undefined"
      :data-scale="getScaleTone(item.value, range.min, range.max)"
    >
      <span
        class="text-title-xs"
        :class="$style.place"
      >
        {{ index + 1 }}
      </span>
      <img
        v-if="item.cover"
        :src="item.cover"
        :alt="item.label"
        aria-hidden="true"
        width="40"
        height="40"
        loading="lazy"
        :class="$style.cover"
      />
      <span :class="$style.body">
        <span :class="$style.head">
          <strong class="text-body-strong-sm">{{ item.label }}</strong>
          <button
            v-if="props.onInfo"
            type="button"
            :class="$style.info"
            :aria-label="t('How %s works', [item.label])"
            :data-testid="`race-info-${item.id}`"
            @click="props.onInfo(item.id)"
          >
            <BrickIcon
              name="info-fill"
              class="size-3.5"
            />
          </button>
          <span
            v-if="item.badge"
            class="text-title-2xs"
            :class="$style.badge"
          >
            {{ item.badge }}
          </span>
          <span
            v-if="item.sublabel"
            class="text-body-2xs"
            :class="$style.sub"
          >
            {{ item.sublabel }}
          </span>
        </span>
        <span :class="$style.track">
          <span
            :class="$style.fill"
            :style="{ width: `${Math.max(1, item.value * 100)}%` }"
          ></span>
          <span
            v-if="item.progress < 1"
            :class="$style.scan"
            :style="{ width: `${item.progress * 100}%` }"
          ></span>
        </span>
      </span>
      <span :class="$style.value">
        <strong class="text-title-sm">{{ formatPercent(item.value, 1) }}</strong>
        <span
          v-if="item.note"
          class="text-body-2xs"
        >
          {{ item.note }}
        </span>
      </span>
    </li>
  </TransitionGroup>
</template>

<script setup lang="ts">
  // Live leaderboard: versions of a game or betting systems, re-ordered as their real shares come in.
  import type { RaceItem } from '@/utils/view'

  import { getScaleRange, getScaleTone } from '@/utils/scale'

  const props = defineProps<{
    items: RaceItem[]
    label: string
    /** With it, each row gets an info button that calls it with the id of its row. */
    onInfo?: (id: string) => void
  }>()
  const { t } = useLocale()
  const { formatPercent } = useMarket()
  const ordered = computed(() => props.items.toSorted((left, right) => right.value - left.value))
  // Green, yellow or red against the best and the worst of this race.
  const range = computed(() => getScaleRange(props.items.map((item) => item.value)))
</script>

<style module>
  .root {
    display: grid;
    gap: 8px;
  }

  /* Place, name with its bar, value: the name column takes what is left and never pushes the value out. */
  .row {
    display: grid;
    grid-template-columns: 20px minmax(0, 1fr) auto;
    align-items: center;
    gap: 12px;
    min-width: 0;
    padding: 10px 14px;
    border-radius: var(--lab-radius);
    background: var(--lab-raised);

    &[data-cover] {
      grid-template-columns: 20px 40px minmax(0, 1fr) auto;
    }

    @media (max-width: 600px) {
      gap: 10px;
      padding: 10px 12px;
    }
  }

  .row[data-own] {
    background: var(--lab-accent-soft);
    box-shadow: inset 0 0 0 1px var(--lab-accent-line);
  }

  .move {
    transition: transform 0.5s cubic-bezier(0.2, 0.8, 0.2, 1);
  }

  .place {
    color: var(--lab-faint);
    text-align: center;
  }

  .cover {
    width: 40px;
    height: 40px;
    border-radius: 10px;
    object-fit: cover;
  }

  .body {
    display: grid;
    gap: 6px;
    min-width: 0;
  }

  .head {
    display: flex;
    flex-wrap: wrap;
    align-items: baseline;
    gap: 2px 8px;
    min-width: 0;

    strong {
      color: var(--lab-text);
    }
  }

  .info {
    display: grid;
    flex: none;
    place-items: center;
    width: 22px;
    height: 22px;
    border-radius: 999px;
    background: var(--lab-high);
    color: var(--lab-muted);
    cursor: pointer;

    &:hover {
      background: var(--lab-accent-soft);
      color: var(--lab-accent);
    }
  }

  .badge {
    padding: 2px 8px;
    border-radius: 999px;
    background: var(--lab-accent-fill);
    color: var(--lab-ink);
  }

  .sub {
    overflow: hidden;
    min-width: 0;
    color: var(--lab-faint);
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .track {
    position: relative;
    overflow: hidden;
    height: 8px;
    border-radius: 999px;
    background: rgba(255, 255, 255, 0.06);
  }

  .fill {
    position: absolute;
    inset: 0 auto 0 0;
    border-radius: inherit;
    background: var(--scale, var(--lab-faint));
    transition:
      width 0.35s ease,
      background 0.3s ease;
  }

  .scan {
    position: absolute;
    inset: 0 auto 0 0;
    border-right: 2px solid rgba(255, 255, 255, 0.7);
    transition: width 0.3s linear;
  }

  .value {
    display: grid;
    justify-items: end;
    min-width: 64px;
    white-space: nowrap;

    strong {
      color: var(--scale, var(--lab-text));
      font-variant-numeric: tabular-nums;
    }

    span {
      color: var(--lab-faint);
    }
  }

  .row[data-live] .value strong {
    color: var(--lab-muted);
  }
</style>
