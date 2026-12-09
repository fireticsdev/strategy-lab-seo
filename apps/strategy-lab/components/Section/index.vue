<template>
  <section
    :class="[$style.root, props.band && $style.band]"
    :data-testid="props.testid"
  >
    <div
      class="lab-shell"
      :class="$style.inner"
    >
      <header
        v-if="props.title"
        :class="$style.head"
      >
        <div :class="$style.text">
          <span
            v-if="props.eyebrow"
            class="lab-eyebrow"
          >
            <i
              :class="$style.mark"
              aria-hidden="true"
            ></i>
            {{ props.eyebrow }}
          </span>
          <component
            :is="props.tag"
            class="text-headline-lg mb:text-headline-md"
          >
            {{ props.title }}
          </component>
          <p
            v-if="props.lead"
            class="text-body-md"
          >
            {{ props.lead }}
          </p>
        </div>
        <NuxtLink
          v-if="props.linkPath"
          :to="props.linkPath"
          class="lab-btn lab-btn--ghost lab-btn--sm"
          :class="$style.link"
        >
          {{ props.linkLabel }}
          <BrickIcon
            name="arrow-right"
            class="size-4"
          />
        </NuxtLink>
      </header>
      <slot />
    </div>
  </section>
</template>

<script setup lang="ts">
  // One block of a page: an optional label, heading, lead and a link to the full list, then the content. `band`
  // puts the block on a full-width strip one tone lighter than the page, so a long page reads as chapters.
  const props = withDefaults(
    defineProps<{
      band?: boolean
      eyebrow?: string
      lead?: string
      linkLabel?: string
      linkPath?: string
      tag?: 'h1' | 'h2' | 'h3'
      testid: string
      title?: string
    }>(),
    { band: false, eyebrow: '', lead: '', linkLabel: '', linkPath: '', tag: 'h2', title: '' },
  )
</script>

<style module>
  .root {
    width: 100%;
    min-width: 0;
  }

  .band {
    padding-block: 56px;
    border-block: 1px solid var(--lab-line-soft);
    background: var(--lab-band);

    @media (max-width: 600px) {
      padding-block: 36px;
    }
  }

  .inner {
    display: flex;
    flex-direction: column;
    gap: 24px;

    @media (max-width: 600px) {
      gap: 18px;
    }
  }

  .head {
    display: flex;
    align-items: flex-end;
    justify-content: space-between;
    gap: 16px 24px;

    @media (max-width: 600px) {
      align-items: flex-start;
      flex-direction: column;
    }
  }

  .text {
    display: flex;
    flex-direction: column;
    gap: 8px;
    max-width: 720px;
    color: var(--lab-text);

    p {
      color: var(--lab-muted);
    }
  }

  .mark {
    width: 18px;
    height: 2px;
    border-radius: 2px;
    background: var(--lab-accent);
  }

  .link {
    @media (max-width: 600px) {
      width: 100%;
    }
  }
</style>
