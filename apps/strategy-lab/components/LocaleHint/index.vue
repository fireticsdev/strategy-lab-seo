<template>
  <Transition
    :enterFromClass="$style.hidden"
    :leaveToClass="$style.hidden"
  >
    <div
      v-if="hint"
      :class="$style.hint"
      :lang="getLocaleIso(hint.code)"
      data-testid="locale-hint"
    >
      <NuxtLink
        :to="hint.path"
        :hreflang="getLocaleIso(hint.code)"
        :class="$style.link"
        class="text-body-strong-sm"
        data-testid="locale-hint-link"
        @click="accept"
      >
        <BrickIcon
          name="globe"
          class="size-4"
        />
        {{ hint.name }}
        <BrickIcon
          name="arrow-right"
          class="size-4"
        />
      </NuxtLink>
      <button
        type="button"
        :class="$style.close"
        :aria-label="t('Close')"
        data-testid="locale-hint-close"
        @click="dismiss"
      >
        <BrickIcon
          name="close"
          class="size-4"
        />
      </button>
    </div>
  </Transition>
</template>

<script setup lang="ts">
  // Offers the visitor's language when the page has its own text in it. The page never moves by itself: a visitor
  // from search stays on the page Google showed, and a crawler gets the same page as a person. Shown on English
  // pages only, for the language picked in the switcher before, else the first browser language the page is
  // written in; closing it keeps it closed for the visit.
  import {
    DEFAULT_LOCALE,
    getLocaleIso,
    getLocalizedPath,
    getPageIdOfPath,
    LOCALE_NAMES,
    type LocaleCode,
  } from '@/data/site'
  import { getBrowserLocale, LOCALE_STORAGE_KEY } from '@/utils/browser-locale'

  interface Hint {
    code: LocaleCode
    name: string
    path: string
  }

  const HINT_DISMISSED_KEY = 'strategy-lab-locale-hint'

  const { availableLocale, locale, t } = useLocale()
  const route = useRoute()
  const hint = ref<Hint | null>(null)

  function accept(): void {
    if (hint.value) {
      writeStorage(localStorage, LOCALE_STORAGE_KEY, hint.value.code)
    }
    hint.value = null
  }

  function dismiss(): void {
    writeStorage(sessionStorage, HINT_DISMISSED_KEY, '1')
    hint.value = null
  }

  function readStorage(storage: Storage, key: string): null | string {
    try {
      return storage.getItem(key)
    } catch {
      return null
    }
  }

  function update(): void {
    hint.value = null
    if (locale.value !== DEFAULT_LOCALE || readStorage(sessionStorage, HINT_DISMISSED_KEY)) {
      return
    }
    const id = getPageIdOfPath(route.path)
    const stored = readStorage(localStorage, LOCALE_STORAGE_KEY)
    const code = (
      stored && availableLocale.includes(stored)
        ? stored
        : getBrowserLocale(navigator.languages ?? [navigator.language])
    ) as LocaleCode | undefined
    if (!code || code === DEFAULT_LOCALE || !isPageTranslated(id, code)) {
      return
    }
    hint.value = { code, name: LOCALE_NAMES[code], path: getLocalizedPath(id, code) }
  }

  function writeStorage(storage: Storage, key: string, value: string): void {
    try {
      storage.setItem(key, value)
    } catch {
      // Storage can be blocked; the choice then holds until the page reloads.
    }
  }

  onMounted(update)
  watch(() => route.path, update)
</script>

<style module>
  .hint {
    position: fixed;
    bottom: 24px;
    left: 24px;
    z-index: 40;
    display: flex;
    align-items: center;
    gap: 2px;
    padding: 4px;
    border: 1px solid rgba(255, 255, 255, 0.16);
    border-radius: 999px;
    background: var(--lab-glass), rgba(18, 20, 30, 0.9);
    color: var(--lab-text);
    box-shadow:
      var(--lab-glass-edge),
      0 24px 50px -20px rgba(0, 0, 0, 0.9);
    backdrop-filter: var(--lab-glass-blur);
    transition:
      opacity 0.2s ease,
      transform 0.3s cubic-bezier(0.2, 0.8, 0.2, 1);

    /* Above the mobile dock, on the side away from the comparison pill. */
    @media (max-width: 1024px) {
      bottom: calc(100px + env(safe-area-inset-bottom));
      left: 12px;
    }
  }

  .link {
    display: flex;
    align-items: center;
    gap: 8px;
    padding: 8px 12px;
    border-radius: 999px;
    color: var(--lab-text);
    transition: background-color 0.2s ease;

    &:hover {
      background: rgba(255, 255, 255, 0.06);
    }
  }

  .close {
    display: grid;
    place-items: center;
    width: 32px;
    height: 32px;
    border-radius: 999px;
    color: var(--lab-muted);
    cursor: pointer;
    transition: background-color 0.2s ease;

    &:hover {
      background: rgba(255, 255, 255, 0.06);
    }
  }

  .hidden {
    opacity: 0;
    transform: translateY(12px);
  }
</style>
