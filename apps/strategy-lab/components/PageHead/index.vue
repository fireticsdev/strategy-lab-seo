<template>
  <header
    :class="$style.head"
    data-testid="page-head"
  >
    <i
      :class="[$style.grid, fx.dotGrid]"
      aria-hidden="true"
    ></i>
    <div
      class="lab-shell"
      :class="$style.inner"
    >
      <nav
        v-if="breadcrumbs.length > 1"
        class="text-body-xs"
        :class="$style.crumbs"
        :aria-label="t('Breadcrumbs')"
      >
        <template
          v-for="(crumb, index) in breadcrumbs"
          :key="crumb.path"
        >
          <BrickIcon
            v-if="index"
            name="chevron-right"
            class="size-3"
            aria-hidden="true"
          />
          <NuxtLink
            v-if="index < breadcrumbs.length - 1"
            :to="crumb.path"
          >
            {{ crumb.name }}
          </NuxtLink>
          <span
            v-else
            aria-current="page"
          >
            {{ crumb.name }}
          </span>
        </template>
      </nav>
      <div
        :class="$style.row"
        :data-tool-first="toolFirst || undefined"
        :data-aside="hasAside || undefined"
      >
        <div :class="$style.main">
          <img
            v-if="cover"
            :src="cover"
            :alt="coverAlt"
            width="112"
            height="112"
            :class="$style.cover"
          />
          <div :class="$style.text">
            <span
              v-if="eyebrow"
              class="lab-eyebrow"
            >
              {{ eyebrow }}
            </span>
            <h1
              class="text-display-md tb:text-display-sm mb:text-headline-lg"
              :lang="lang"
            >
              {{ title }}
            </h1>
            <p
              class="text-body-lg mb:text-body-md"
              :lang="lang"
            >
              {{ lead }}
            </p>
            <div
              v-if="$slots.actions && !toolFirst"
              :class="$style.actions"
            >
              <slot name="actions" />
            </div>
          </div>
        </div>
        <div
          v-if="hasAside"
          :class="$style.aside"
        >
          <slot name="aside" />
        </div>
        <div
          v-if="toolFirst && $slots.actions"
          :class="$style.actions"
        >
          <slot name="actions" />
        </div>
      </div>
    </div>
  </header>
</template>

<script setup lang="ts">
  // The top of every inner page: a band with the breadcrumbs, the heading and the lead on the left and, when the
  // page has one, its own panel on the right (`aside` slot). Without it the text takes the whole width.
  import type { SeoBreadcrumb } from '@/composables/seo'

  import fx from '@/assets/css/fx.module.css'

  withDefaults(
    defineProps<{
      breadcrumbs?: SeoBreadcrumb[]
      cover?: string
      /** Name of the game on the cover. */
      coverAlt?: string
      eyebrow?: string
      /** Language of the title and lead (usePageContent): English on a locale without its own text. */
      lang?: string
      lead: string
      title: string
      toolFirst?: boolean
    }>(),
    { breadcrumbs: () => [], cover: undefined, coverAlt: '', eyebrow: undefined, lang: undefined },
  )
  const slots = useSlots()

  const { t } = useLocale()
  const hasAside = computed(() => Boolean(slots.aside))
</script>

<style module>
  .head {
    position: relative;
    overflow: hidden;
    border-bottom: 1px solid var(--lab-line-soft);
    background: var(--lab-band);
  }

  /* The blueprint grid lives on the right and fades towards the text. */
  .grid {
    position: absolute;
    inset: 0 0 0 40%;
    mask-image: linear-gradient(90deg, transparent, #000000 70%);
    pointer-events: none;

    @media (max-width: 1024px) {
      display: none;
    }
  }

  .inner {
    position: relative;
    display: grid;
    gap: 20px;
    padding-block: 24px 40px;

    @media (max-width: 600px) {
      gap: 14px;
      padding-block: 16px 24px;
    }
  }

  .crumbs {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 6px;
    color: var(--lab-faint);

    a {
      color: var(--lab-muted);
      transition: color 0.15s ease;
    }

    a:hover {
      color: var(--lab-accent);
    }
  }

  .row {
    display: grid;
    grid-template-columns: minmax(0, 1fr);
    align-items: center;
    gap: 32px;

    &[data-aside] {
      grid-template-columns: minmax(0, 1.15fr) minmax(0, 1fr);
    }

    @media (max-width: 1024px) {
      gap: 20px;

      &[data-aside] {
        grid-template-columns: minmax(0, 1fr);
      }
    }
  }

  .row[data-tool-first] {
    align-items: start;

    @media (min-width: 1025px) {
      grid-template-rows: auto 1fr;

      .aside {
        grid-area: 1 / 2 / 3;
      }
    }

    @media (max-width: 600px) {
      gap: 12px;

      .cover {
        display: none;
      }
    }
  }

  .main {
    display: flex;
    align-items: flex-start;
    gap: 24px;
    min-width: 0;

    @media (max-width: 600px) {
      flex-direction: column;
      gap: 14px;
    }
  }

  .text {
    display: flex;
    flex-direction: column;
    gap: 12px;
    min-width: 0;

    /* In em, not ch (22ch and 60ch of Gilroy): the fallback font has a narrower zero, see pages/index.vue. */
    h1 {
      max-width: 13.9em;
      color: var(--lab-text);
      text-wrap: balance;
    }

    p {
      max-width: 37.8em;
      color: var(--lab-muted);
    }
  }

  /* The actions of the page share one width, so the target one is not pinched. */
  .actions {
    display: grid;
    gap: 10px;
    width: 100%;
    max-width: 440px;
    margin-top: 8px;

    @media (max-width: 600px) {
      max-width: none;
    }
  }

  .cover {
    flex: none;
    width: 112px;
    height: 112px;
    border-radius: 26px;
    object-fit: cover;
    box-shadow:
      0 0 0 1px var(--lab-line),
      0 24px 40px -24px rgba(0, 0, 0, 0.9);

    @media (max-width: 600px) {
      width: 72px;
      height: 72px;
      border-radius: 18px;
    }
  }

  .aside {
    min-width: 0;
  }
</style>
