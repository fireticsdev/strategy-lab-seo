<template>
  <div class="lab-page">
    <LabPageHead
      :title="content.h1"
      :lead="content.lead"
      :lang="content.lang"
      :breadcrumbs="breadcrumbs"
    />
    <LabPageArticle
      :content="content"
      first
    />
  </div>
</template>

<script setup lang="ts">
  // A page about the site itself: the heading and the text, no tools. Its name comes from useInfoPages.
  import type { InfoPageId } from '@/data/lab'

  const props = defineProps<{ id: InfoPageId }>()

  const { localePath, t } = useLocale()
  const config = useRuntimeConfig()
  const name = useInfoPages().find((item) => item.id === props.id)?.name ?? ''
  const content = await usePageContent(props.id)
  const breadcrumbs = [
    { name: t('Home'), path: localePath('/') },
    { name, path: localePath(`/${props.id}`) },
  ]
  const isAbout = props.id === 'about'

  useSeo({
    breadcrumbs,
    content,
    id: props.id,
    // The page about the maker carries its full node; the others name it by @id.
    schema: isAbout ? [getOrganization(config.public.siteUrl, config.public.siteName)] : undefined,
    type: isAbout ? 'AboutPage' : undefined,
  })
</script>
