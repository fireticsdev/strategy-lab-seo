<template>
  <span class="lab-brand">
    <span class="lab-brand__mark">
      <BrickIcon
        name="chart"
        class="size-5"
      />
    </span>
    <span
      class="text-title-md"
      :class="$style.name"
    >
      Strategy Lab
    </span>
  </span>
</template>

<style module>
  /* The smallest phones keep the mark only: currency, language and comparison must fit next to it. */
  .name {
    @media (max-width: 360px) {
      display: none;
    }
  }
</style>
