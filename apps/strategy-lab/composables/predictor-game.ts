import { getPredictorGame } from '@/data/catalog'
import { toolOptions } from '@/utils/tool-options'

/** Keep a selected game on reload and in a new tab without adding a crawlable query URL. */
export function usePredictorGame(): Ref<string | undefined> {
  const route = useRoute()
  const game = ref<string>()
  function apply(): void {
    const id = toolOptions(route).get('game')
    game.value = id ? getPredictorGame(id)?.alias : undefined
  }
  // A fragment is never present in the prerendered HTML.
  onMounted(apply)
  watch(() => route.fullPath, apply)
  return game
}
