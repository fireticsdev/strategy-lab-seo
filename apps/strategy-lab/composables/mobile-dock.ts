// Whether the phone dock (components/MobileNav) has slid away while the page scrolls down. The comparison pill
// (components/CompareDock) follows it: above the dock while it shows, in its place while it is away.
export function useMobileDockHidden(): Ref<boolean> {
  return useState('mobile-dock-hidden', () => false)
}
