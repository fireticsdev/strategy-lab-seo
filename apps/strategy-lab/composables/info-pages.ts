// The pages about the site itself (about, terms, responsible gambling): their names, the same in the footer and in the
// breadcrumbs.
import { INFO_PAGE_IDS, type InfoPageId } from '@/data/lab'

export interface InfoPageLink {
  id: InfoPageId
  name: string
  path: string
}

export function useInfoPages(): InfoPageLink[] {
  const { t } = useLocale()
  const names: Record<InfoPageId, string> = {
    about: t('About'),
    'responsible-gambling': t('Responsible gambling'),
    terms: t('Terms of use'),
  }

  return INFO_PAGE_IDS.map((id) => ({ id, name: names[id], path: `/${id}` }))
}
