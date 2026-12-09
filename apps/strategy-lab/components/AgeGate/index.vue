<template>
  <Transition
    enterActiveClass="transition duration-200 ease-out"
    enterFromClass="opacity-0"
    leaveActiveClass="transition duration-150 ease-in"
    leaveToClass="opacity-0"
  >
    <div
      v-if="pending"
      class="fixed inset-0 z-4500 grid place-items-center bg-black/70 p-6 backdrop-blur-sm mb:items-end mb:p-3"
      role="dialog"
      aria-modal="true"
      :aria-label="t('Are you %s or older?', [age])"
      data-scroll-lock
      data-testid="age-gate"
      @click.self="cancel"
    >
      <div
        class="flex w-full max-w-md flex-col gap-5 rounded-3xl p-7 mb:p-5"
        :class="[fx.surface, fx.aiBorder]"
      >
        <div class="flex items-center gap-3">
          <span
            class="grid size-12 shrink-0 place-items-center rounded-full border-2 border-danger-600 text-title-sm text-danger-600"
          >
            {{ age }}+
          </span>
          <h3 class="text-title-xl text-plain-950">{{ t('Are you %s or older?', [age]) }}</h3>
        </div>
        <p class="text-body-sm text-plain-800">
          {{
            t(
              'The game opens in a real-money casino. Continue only if you are of legal gambling age and online casinos are allowed where you live.',
            )
          }}
        </p>
        <div class="flex gap-2 mb:flex-col">
          <BrickButton
            color="main"
            variant="solid"
            block
            data-testid="age-gate-confirm"
            @click="confirm"
          >
            {{ t('Yes, I am %s+', [age]) }}
          </BrickButton>
          <BrickButton
            color="plain"
            variant="soft"
            block
            data-testid="age-gate-decline"
            @click="cancel"
          >
            {{ t('No') }}
          </BrickButton>
        </div>
      </div>
    </div>
  </Transition>
</template>

<script setup lang="ts">
  import fx from '@/assets/css/fx.module.css'
  const { t } = useLocale()
  const { cancel, confirm, pending } = useSpinarium()
  const { market } = useMarket()
  const age = computed(() => market.value.minAge)
</script>
