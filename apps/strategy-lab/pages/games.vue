<template>
  <div class="lab-page">
    <LabPageHead
      :title="content.h1"
      :lead="content.lead"
      :lang="content.lang"
      :eyebrow="t('Catalogue')"
      :breadcrumbs="breadcrumbs"
    />
    <LabSection testid="games-catalog">
      <LabCatalogBrowser />
    </LabSection>
    <LabSection
      band
      :eyebrow="t('Lab models')"
      :title="t('Games in the lab')"
      :lead="t('Eight mechanics with their own model: every bet of the game, its chance and the market versions.')"
      testid="games-lab"
    >
      <LabGameGrid />
    </LabSection>
    <LabMoreTools testid="games-tools" />
    <LabPageArticle :content="content" />
  </div>
</template>

<script setup lang="ts">
  const { localePath, t } = useLocale()
  const content = await usePageContent('games')
  const breadcrumbs = [
    { name: t('Home'), path: localePath('/') },
    { name: t('Games'), path: localePath('/games') },
  ]

  useSeo({ breadcrumbs, content, id: 'games' })
</script>
