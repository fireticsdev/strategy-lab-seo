// Every link to Spinarium goes through here: 18+ gate, UTM tags, analytics. The gate dialog itself is
// LabAgeGate in the default layout, driven by the pending link below.
import { getPageId, SPINARIUM_LOCALES } from '@/data/site'

export interface Spinarium {
  cancel: () => void
  confirm: () => void
  getHref: (path: string, pageId: string) => string
  open: (path: string, options: { pageId: string; target: string }) => void
  /** open() with the page id of the current page. */
  openHere: (path: string, target: string) => void
  pending: Ref<null | SpinariumLink>
}

interface SpinariumLink {
  href: string
  pageId: string
  target: string
}

export function useSpinarium(): Spinarium {
  const config = useRuntimeConfig()
  const { availableLocale, locale } = useLocale()
  const route = useRoute()
  const { track } = useAnalytics()
  const { isAgeConfirmed, restoreAgeConfirmed, setAgeConfirmed } = useAgeGate()
  // Game links only where the visitor's market allows them (data/markets.ts). Buttons hide themselves too;
  // this guard keeps any older entry point from linking out in a restricted market.
  const { canLinkGames } = useMarket()

  const pending = useState<null | SpinariumLink>('spinarium-pending', () => null)

  function getHref(path: string, pageId: string): string {
    const url = new URL(path, config.public.spinariumUrl)
    if (SPINARIUM_LOCALES.includes(locale.value)) {
      url.pathname = `/${locale.value}${url.pathname}`
    }
    url.searchParams.set('utm_source', 'strategy-lab')
    url.searchParams.set('utm_medium', 'referral')
    url.searchParams.set('utm_campaign', 'seo')
    url.searchParams.set('utm_content', pageId)
    return url.toString()
  }

  function currentPageId(): string {
    const parts = route.path.split('/').filter(Boolean)
    if (parts[0] && availableLocale.includes(parts[0])) {
      parts.shift()
    }
    return getPageId(parts.join('/'))
  }

  function go(link: SpinariumLink): void {
    track({ event: 'spinarium_click', page_id: link.pageId, target: link.target })
    window.open(link.href, '_blank', 'noopener')
  }

  function open(path: string, options: { pageId: string; target: string }): void {
    if (!canLinkGames.value) {
      return
    }
    const link = { href: getHref(path, options.pageId), ...options }
    restoreAgeConfirmed()
    if (isAgeConfirmed.value) {
      go(link)
      return
    }
    pending.value = link
  }

  return {
    cancel() {
      pending.value = null
    },
    confirm() {
      const link = pending.value
      setAgeConfirmed()
      pending.value = null
      if (link) {
        go(link)
      }
    },
    getHref,
    open,
    openHere(path, target) {
      open(path, { pageId: currentPageId(), target })
    },
    pending,
  }
}
