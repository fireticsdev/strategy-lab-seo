<template>
  <label
    :class="$style.root"
    :data-on="model || undefined"
  >
    <input
      v-model="model"
      type="checkbox"
      role="switch"
      :class="$style.input"
      :data-testid="props.testid"
    />
    <span
      :class="$style.track"
      aria-hidden="true"
    >
      <i></i>
    </span>
    <span class="text-body-strong-sm">{{ props.label }}</span>
  </label>
</template>

<script setup lang="ts">
  // An on/off option as a switch: the gold track when on. The native checkbox stays inside for the keyboard and
  // screen readers.
  const props = defineProps<{ label: string; testid?: string }>()
  const model = defineModel<boolean>({ required: true })
</script>

<style module>
  .root {
    position: relative;
    display: inline-flex;
    align-items: center;
    gap: 10px;
    min-height: 40px;
    color: var(--lab-text);
    cursor: pointer;
    user-select: none;
  }

  /* The checkbox covers the whole switch, invisible: a tap anywhere on it hits the input itself. */
  .input {
    position: absolute;
    z-index: 1;
    inset: 0;
    width: 100%;
    height: 100%;
    margin: 0;
    opacity: 0;
    cursor: pointer;
  }

  .track {
    position: relative;
    flex: none;
    width: 44px;
    height: 26px;
    border-radius: 999px;
    background: var(--lab-high);
    transition: background 0.2s ease;

    i {
      position: absolute;
      top: 3px;
      left: 3px;
      width: 20px;
      height: 20px;
      border-radius: 999px;
      background: var(--lab-text);
      box-shadow: 0 2px 6px rgba(0, 0, 0, 0.45);
      transition: transform 0.2s cubic-bezier(0.2, 0.8, 0.2, 1);
    }
  }

  .root[data-on] .track {
    background: var(--lab-accent-fill);

    i {
      background: var(--lab-ink);
      transform: translateX(18px);
    }
  }

  .input:focus-visible + .track {
    outline: 2px solid var(--lab-accent);
    outline-offset: 2px;
  }

  @media (prefers-reduced-motion: reduce) {
    .track,
    .track i {
      transition: none;
    }
  }
</style>
