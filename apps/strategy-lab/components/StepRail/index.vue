<template>
  <ol
    :class="$style.root"
    data-testid="step-rail"
  >
    <li
      v-for="step in props.steps"
      :key="step.key"
      :data-state="step.state"
    >
      <span
        :class="$style.icon"
        aria-hidden="true"
      >
        <BrickIcon
          v-if="step.state === 'done'"
          name="check"
          class="size-3.5"
        />
        <span
          v-else-if="step.state === 'active'"
          :class="$style.pulse"
        ></span>
      </span>
      <span :class="$style.text">
        <strong class="text-body-strong-sm">{{ step.title }}</strong>
        <span
          v-if="step.detail"
          class="text-body-2xs"
        >
          {{ step.detail }}
        </span>
      </span>
    </li>
  </ol>
</template>

<script setup lang="ts">
  // Vertical list of analysis stages; the detail line of each stage carries its real live number.
  import type { RailStep } from '@/utils/view'

  const props = defineProps<{ steps: RailStep[] }>()
</script>

<style module>
  .root {
    display: grid;
    gap: 2px;

    li {
      position: relative;
      display: grid;
      grid-template-columns: 24px minmax(0, 1fr);
      gap: 12px;
      padding: 8px 0;
    }

    li:not(:last-child)::after {
      position: absolute;
      top: 34px;
      bottom: -6px;
      left: 11px;
      width: 2px;
      border-radius: 2px;
      background: var(--lab-line);
      content: '';
    }

    li[data-state='done']:not(:last-child)::after {
      background: linear-gradient(var(--lab-accent), color-mix(in srgb, var(--lab-accent) 25%, transparent));
    }
  }

  .icon {
    display: grid;
    place-items: center;
    width: 24px;
    height: 24px;
    border: 2px solid var(--lab-line);
    border-radius: 50%;
    color: var(--lab-ink);

    [data-state='done'] > & {
      border-color: transparent;
      background: var(--lab-accent-fill);
    }

    [data-state='active'] > & {
      border-color: var(--lab-accent);
    }
  }

  .pulse {
    width: 8px;
    height: 8px;
    border-radius: 50%;
    background: var(--lab-accent);
    animation: pulse 1s ease-in-out infinite;
  }

  .text {
    display: grid;
    gap: 2px;
    min-width: 0;

    strong {
      color: var(--lab-faint);
    }

    span {
      color: var(--lab-faint);
      font-variant-numeric: tabular-nums;
    }

    [data-state='active'] & strong,
    [data-state='done'] & strong {
      color: var(--lab-text);
    }

    [data-state='active'] & span {
      color: var(--lab-accent);
    }

    [data-state='done'] & span {
      color: var(--lab-muted);
    }
  }

  @keyframes pulse {
    50% {
      transform: scale(1.6);
      opacity: 0.5;
    }
  }
</style>
