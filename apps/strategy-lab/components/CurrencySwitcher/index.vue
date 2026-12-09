<template>
  <div
    ref="root"
    class="relative shrink-0"
  >
    <button
      type="button"
      class="flex h-10 cursor-pointer items-center gap-1.5 rounded-xl bg-white/6 px-3 text-body-strong-sm text-plain-850 transition-colors hover:bg-white/12 hover:text-plain-950"
      :aria-expanded="isOpen"
      :aria-label="t('Currency')"
      data-testid="currency-switcher-toggle"
      @click="isOpen = !isOpen"
    >
      <span class="text-main-500">{{ symbol }}</span>
      {{ code }}
    </button>
    <Transition
      enterActiveClass="transition duration-150 ease-out"
      enterFromClass="-translate-y-1 opacity-0"
      leaveActiveClass="transition duration-100 ease-in"
      leaveToClass="-translate-y-1 opacity-0"
    >
      <div
        v-if="isOpen"
        class="absolute top-12 right-0 flex w-72 flex-col gap-1.5 rounded-2xl border border-white/8 p-1.5 mb:fixed mb:inset-x-3 mb:top-16 mb:w-auto"
        :class="[fx.surface]"
        data-testid="currency-switcher-list"
      >
        <input
          v-model="query"
          type="search"
          class="h-10 rounded-xl border border-white/6 bg-plain-50/60 px-3 text-body-sm text-plain-950 placeholder:text-plain-650"
          :placeholder="t('Search currency')"
          :aria-label="t('Search currency')"
        />
        <div class="flex max-h-80 flex-col gap-0.5 overflow-y-auto">
          <button
            v-for="item in filtered"
            :key="item.code"
            type="button"
            class="flex cursor-pointer items-center justify-between gap-3 rounded-xl px-3 py-2 text-left text-body-sm text-plain-800 transition-colors hover:bg-white/5 hover:text-plain-950"
            :class="item.code === code ? 'bg-white/5 text-plain-950' : ''"
            @click="choose(item.code)"
          >
            <span class="flex min-w-0 flex-col">
              <span class="text-body-strong-sm">{{ item.code }}</span>
              <span class="truncate text-body-2xs text-plain-650">{{ item.name }}</span>
            </span>
            <BrickIcon
              v-if="item.code === code"
              name="check"
              class="size-4 shrink-0 text-main-500"
            />
          </button>
        </div>
      </div>
    </Transition>
  </div>
</template>

<script setup lang="ts">
  import fx from '@/assets/css/fx.module.css'
  import { CURRENCIES } from '@/data/currencies'

  const { t } = useLocale()
  const { code, setCurrency, symbol } = useCurrency()

  const isOpen = ref(false)
  const query = ref('')
  const root = useTemplateRef<HTMLElement>('root')

  const filtered = computed(() => {
    const search = query.value.trim().toLowerCase()
    return CURRENCIES.filter(
      (item) => !search || item.code.toLowerCase().includes(search) || item.name.toLowerCase().includes(search),
    )
  })

  function choose(next: string): void {
    setCurrency(next)
    isOpen.value = false
    query.value = ''
  }

  function onDocumentClick(event: MouseEvent): void {
    if (root.value && !root.value.contains(event.target as Node)) {
      isOpen.value = false
    }
  }

  onMounted(() => document.addEventListener('click', onDocumentClick))
  onBeforeUnmount(() => document.removeEventListener('click', onDocumentClick))
</script>
