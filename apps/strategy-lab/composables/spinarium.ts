// Every link to Spinarium goes through here: 18+ gate, UTM tags, analytics. The gate dialog itself is
// LabAgeGate in the default layout, driven by the pending link below.
import { getPageIdOfPath, getSpinariumPrefix } from '@/data/site'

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
  /** Alias of the Spinarium game the link opens (the last part of its path). */
  game: string
  href: string
  pageId: string
  target: string
}

export function useSpinarium(): Spinarium {
  const config = useRuntimeConfig()
  const { locale } = useLocale()
  const route = useRoute()
  const { track } = useAnalytics()
  const { isAgeConfirmed, restoreAgeConfirmed, setAgeConfirmed } = useAgeGate()
  // Game links only where the visitor's market allows them (data/markets.ts). Buttons hide themselves too;
  // this guard keeps any older entry point from linking out in a restricted market.
  const { canLinkGames } = useMarket()

  const pending = useState<null | SpinariumLink>('spinarium-pending', () => null)

  function getHref(path: string, pageId: string): string {
    const url = new URL(path, config.public.spinariumUrl)
    const prefix = getSpinariumPrefix(locale.value)
    if (prefix) {
      url.pathname = `/${prefix}${url.pathname}`
    }
    url.searchParams.set('utm_source', 'strategy-lab')
    url.searchParams.set('utm_medium', 'referral')
    url.searchParams.set('utm_campaign', 'seo')
    url.searchParams.set('utm_content', pageId)
    // The language of the page the visitor came from, so registrations can be split by locale as well as by page.
    url.searchParams.set('utm_term', locale.value)
    return url.toString()
  }

  function go(link: SpinariumLink): void {
    track({ event: 'spinarium_click', game: link.game, page_id: link.pageId, target: link.target })
    window.open(link.href, '_blank', 'noopener')
  }

  function open(path: string, options: { pageId: string; target: string }): void {
    if (!canLinkGames.value) {
      return
    }
    const link = { game: getGameOfPath(path), href: getHref(path, options.pageId), ...options }
    restoreAgeConfirmed()
    if (isAgeConfirmed.value) {
      go(link)
      return
    }
    pending.value = link
    track({ event: 'age_gate_open', page_id: link.pageId, target: link.target })
  }

  return {
    cancel() {
      const link = pending.value
      if (link) {
        track({ event: 'age_gate_cancel', page_id: link.pageId, target: link.target })
      }
      pending.value = null
    },
    confirm() {
      const link = pending.value
      pending.value = null
      if (!link || !canLinkGames.value) {
        return
      }
      setAgeConfirmed()
      track({ event: 'age_gate_confirm', page_id: link.pageId, target: link.target })
      go(link)
    },
    getHref,
    open,
    openHere(path, target) {
      open(path, { pageId: getPageIdOfPath(route.path), target })
    },
    pending,
  }
}

/** "/game/poggiplay-mines?x=1" → "poggiplay-mines". */
function getGameOfPath(path: string): string {
  return path.split(/[?#]/)[0].split('/').filter(Boolean).at(-1) ?? ''
}
