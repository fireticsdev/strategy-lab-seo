<template>
  <LabSection
    :eyebrow="t('The lab tools')"
    :title="t('What else the lab can do')"
    :testid="props.testid"
  >
    <LabToolGrid :exclude="props.exclude" />
  </LabSection>
</template>

<script setup lang="ts">
  // The other tools of the lab under a tool page: one heading for every page, the page's own tool left out.
  const props = defineProps<{
    exclude?: 'analysis' | 'compare' | 'picker' | 'predictor' | 'strategies' | 'wagering'
    testid: string
  }>()

  const { t } = useLocale()
</script>
