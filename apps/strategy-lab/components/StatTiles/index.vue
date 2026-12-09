<template>
  <dl
    class="grid grid-cols-4 gap-3 tb:grid-cols-2"
    :data-testid="props.testid"
  >
    <div
      v-for="item in props.items"
      :key="item.label"
      class="relative flex flex-col gap-2 overflow-hidden rounded-2xl bg-white/5 p-4 mb:p-3"
    >
      <dt class="text-body-strong-xs text-plain-700">{{ item.label }}</dt>
      <dd
        class="text-title-xl tabular-nums mb:text-title-lg"
        :class="toneClass[item.tone ?? 'plain']"
      >
        {{ item.value }}
      </dd>
      <i
        class="absolute inset-x-4 bottom-0 h-px"
        :class="$style[item.tone ?? 'plain']"
      ></i>
    </div>
  </dl>
</template>

<script setup lang="ts">
  type Tone = 'danger' | 'plain' | 'win'

  const props = withDefaults(
    defineProps<{ items: { label: string; tone?: Tone; value: string }[]; testid: string }>(),
    {},
  )

  const toneClass: Record<Tone, string> = {
    danger: 'text-danger-650',
    plain: 'text-plain-950',
    win: 'text-win-550',
  }
</script>

<style module>
  .danger {
    background: linear-gradient(90deg, transparent, var(--color-danger-600), transparent);
  }

  .win {
    background: linear-gradient(90deg, transparent, var(--color-win-550), transparent);
  }

  .plain {
    background: linear-gradient(90deg, transparent, rgba(255, 255, 255, 0.12), transparent);
  }
</style>
