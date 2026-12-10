<template>
  <div
    v-if="options.length > 1"
    ref="root"
    class="relative shrink-0"
  >
    <button
      type="button"
      class="flex h-10 cursor-pointer items-center gap-1.5 rounded-xl bg-white/6 px-3 text-body-strong-sm text-plain-850 uppercase transition-colors hover:bg-white/12 hover:text-plain-950"
      :aria-expanded="isOpen"
      data-testid="locale-switcher-toggle"
      @click="isOpen = !isOpen"
    >
      <BrickIcon
        name="globe"
        class="size-4"
      />
      {{ locale }}
    </button>
    <Transition
      enterActiveClass="transition duration-150 ease-out"
      enterFromClass="-translate-y-1 opacity-0"
      leaveActiveClass="transition duration-100 ease-in"
      leaveToClass="-translate-y-1 opacity-0"
    >
      <div
        v-if="isOpen"
        class="absolute top-12 right-0 grid w-80 grid-cols-2 gap-0.5 rounded-2xl border border-white/8 p-1.5 mb:w-72"
        :class="[fx.surface]"
        data-testid="locale-switcher-list"
      >
        <template
          v-for="option in options"
          :key="option.code"
        >
          <NuxtLink
            v-if="option.isTranslated"
            :to="option.path"
            :hreflang="getLocaleIso(option.code)"
            class="flex items-center justify-between rounded-xl px-3 py-2 text-body-sm text-plain-800 transition-colors hover:bg-white/5 hover:text-plain-950"
            :class="option.code === locale ? 'bg-white/5 text-plain-950' : ''"
            @click="choose(option.code)"
          >
            {{ option.name }}
            <BrickIcon
              v-if="option.code === locale"
              name="check"
              class="size-4 text-main-500"
            />
          </NuxtLink>
          <button
            v-else
            type="button"
            class="flex cursor-pointer items-center justify-between rounded-xl px-3 py-2 text-left text-body-sm text-plain-800 transition-colors hover:bg-white/5 hover:text-plain-950"
            :class="option.code === locale ? 'bg-white/5 text-plain-950' : ''"
            @click="open(option)"
          >
            {{ option.name }}
            <BrickIcon
              v-if="option.code === locale"
              name="check"
              class="size-4 text-main-500"
            />
          </button>
        </template>
      </div>
    </Transition>
  </div>
</template>

<script setup lang="ts">
  import fx from '@/assets/css/fx.module.css'
  import { getLocaleIso, getLocalizedPath, getPageId, LOCALE_NAMES, LOCALES } from '@/data/site'
  import { LOCALE_STORAGE_KEY } from '@/utils/browser-locale'

  const route = useRoute()
  const { availableLocale, locale } = useLocale()

  const isOpen = ref(false)
  const root = useTemplateRef<HTMLElement>('root')

  const pageId = computed(() => {
    const parts = route.path.split('/').filter(Boolean)
    if (parts[0] && availableLocale.includes(parts[0])) {
      parts.shift()
    }
    return getPageId(parts.join('/'))
  })

  interface LocaleOption {
    code: string
    /** The page has its own text in this language: a crawlable link. Otherwise the UI changes with English text. */
    isTranslated: boolean
    name: string
    path: string
  }

  // Every language is offered. Only the ones the page is written in are links: the others show the English text under
  // a translated UI, are noindex and must not be found by crawlers, so they open from a button.
  const options = computed<LocaleOption[]>(() => {
    const id = hasPageContent(pageId.value) ? pageId.value : 'index'

    return LOCALES.map((code) => ({
      code,
      isTranslated: isPageTranslated(id, code),
      name: LOCALE_NAMES[code],
      path: getLocalizedPath(id, code),
    }))
  })

  /** A manual choice is stored, so a later visit keeps it. */
  function choose(code: string): void {
    isOpen.value = false
    try {
      localStorage.setItem(LOCALE_STORAGE_KEY, code)
    } catch {
      // Storage can be blocked; the choice then holds for this visit only.
    }
  }

  function onDocumentClick(event: MouseEvent): void {
    if (root.value && !root.value.contains(event.target as Node)) {
      isOpen.value = false
    }
  }

  function open(option: LocaleOption): void {
    choose(option.code)
    navigateTo({ hash: route.hash, path: option.path, query: route.query })
  }

  onMounted(() => document.addEventListener('click', onDocumentClick))
  onBeforeUnmount(() => document.removeEventListener('click', onDocumentClick))

  watch(
    () => route.fullPath,
    () => {
      isOpen.value = false
    },
  )
</script>
