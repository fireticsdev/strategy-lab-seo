<template>
  <div :class="$style.band">
    <article
      class="lab-shell"
      :class="$style.root"
      :data-faq="hasFaq || undefined"
      data-testid="page-article"
    >
      <div
        :class="$style.sections"
        :lang="props.content.lang"
      >
        <section
          v-for="(section, index) in sections"
          :key="section.heading"
          class="lab-card"
          :class="$style.section"
        >
          <span
            class="text-title-2xs"
            :class="$style.index"
            aria-hidden="true"
          >
            {{ String(index + 1).padStart(2, '0') }}
          </span>
          <div :class="$style.copy">
            <h2 class="text-headline-sm">{{ section.heading }}</h2>
            <p
              v-for="(paragraph, line) in section.body"
              :key="line"
              class="text-body-md"
            >
              {{ paragraph }}
            </p>
            <NuxtLink
              v-if="section.link"
              :to="localePath(section.link.path)"
              class="text-body-strong-sm"
            >
              {{ section.link.label }}
            </NuxtLink>
          </div>
        </section>
      </div>

      <section
        v-if="hasFaq"
        :class="$style.faq"
      >
        <h2 class="text-headline-sm">
          <BrickIcon
            name="question-circle"
            class="size-5"
          />
          {{ t('FAQ') }}
        </h2>
        <div
          class="lab-card"
          :class="$style.list"
          :lang="props.content.lang"
        >
          <details
            v-for="(item, index) in props.content.faq"
            :key="item.question"
            :open="index === 0"
            data-testid="page-article-faq-item"
          >
            <summary class="text-body-strong-md">
              {{ item.question }}
              <i aria-hidden="true">
                <BrickIcon
                  name="plus"
                  class="size-3.5"
                />
              </i>
            </summary>
            <p class="text-body-sm">{{ item.answer }}</p>
          </details>
        </div>
      </section>
    </article>
  </div>
</template>

<script setup lang="ts">
  // The SEO text of a page as the last chapter: numbered cards on the left, the questions as one list on the right
  // with the first answer open. Sits on a band, so the page ends on a filled block, not on loose paragraphs.
  import type { LocalizedPageContent } from '@/composables/page-content'

  // The text keeps its own language (lang): English on a locale without its own text, under the translated UI.
  const props = withDefaults(defineProps<{ content: LocalizedPageContent }>(), {})

  const { localePath, t } = useLocale()
  const sections = computed(() => props.content.sections ?? [])
  const hasFaq = computed(() => Boolean(props.content.faq?.length))
</script>

<style module>
  .band {
    margin-bottom: -64px;
    padding-block: 56px 64px;
    border-top: 1px solid var(--lab-line-soft);
    background: var(--lab-band);

    @media (max-width: 1024px) {
      margin-bottom: -48px;
      padding-block: 40px 48px;
    }
  }

  .root {
    display: grid;
    grid-template-columns: minmax(0, 1fr);
    align-items: start;
    gap: 24px;

    &[data-faq] {
      grid-template-columns: minmax(0, 7fr) minmax(0, 5fr);
    }

    @media (max-width: 1024px) {
      &[data-faq] {
        grid-template-columns: minmax(0, 1fr);
      }
    }
  }

  .sections {
    display: grid;
    gap: 12px;
  }

  /* Without questions the cards share the full width, two in a row. */
  .root:not([data-faq]) .sections {
    grid-template-columns: repeat(2, minmax(0, 1fr));

    @media (max-width: 1024px) {
      grid-template-columns: minmax(0, 1fr);
    }
  }

  .section {
    display: grid;
    grid-template-columns: auto minmax(0, 1fr);
    align-items: start;
    gap: 16px;
    padding: 24px;

    @media (max-width: 600px) {
      gap: 12px;
      padding: 18px 16px;
      border-radius: 20px;
    }
  }

  .index {
    display: grid;
    width: 36px;
    height: 36px;
    place-items: center;
    border-radius: 12px;
    background: var(--lab-accent-soft);
    color: var(--lab-accent);
    font-variant-numeric: tabular-nums;
  }

  .copy {
    display: grid;
    gap: 10px;
    min-width: 0;

    h2 {
      padding-top: 4px;
      color: var(--lab-text);
    }

    p {
      color: var(--lab-muted);
    }

    a {
      justify-self: start;
      color: var(--lab-accent);
      text-decoration: underline;
      text-underline-offset: 3px;
    }
  }

  .faq {
    position: sticky;
    top: 88px;
    display: grid;
    gap: 12px;

    > h2 {
      display: flex;
      align-items: center;
      gap: 8px;
      min-height: 36px;
      color: var(--lab-text);

      svg {
        color: var(--lab-accent);
      }
    }

    @media (max-width: 1024px) {
      position: static;
    }
  }

  .list {
    overflow: hidden;

    details + details {
      border-top: 1px solid var(--lab-line-soft);
    }

    summary {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 12px;
      padding: 18px 20px;
      color: var(--lab-text);
      list-style: none;
      cursor: pointer;
      transition: color 0.15s ease;

      &::-webkit-details-marker {
        display: none;
      }

      &:hover {
        color: var(--lab-accent);
      }

      i {
        display: grid;
        flex: none;
        width: 28px;
        height: 28px;
        place-items: center;
        border-radius: 999px;
        background: var(--lab-raised);
        color: var(--lab-muted);
        transition:
          background 0.2s ease,
          color 0.2s ease,
          transform 0.2s ease;
      }
    }

    details[open] summary i {
      background: var(--lab-accent-soft);
      color: var(--lab-accent);
      transform: rotate(45deg);
    }

    p {
      padding: 0 20px 20px;
      color: var(--lab-muted);
    }

    @media (max-width: 600px) {
      border-radius: 20px;

      summary {
        padding: 16px;
      }

      p {
        padding: 0 16px 16px;
      }
    }
  }
</style>
