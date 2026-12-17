/**
 * The Original the predictor hub opens on after a click on a game's predictor link (its alias). State, not a URL
 * parameter: every such link is the plain /ai-predictor, so crawlers meet one address of the page, not one per game.
 */
export function usePredictorGame(): Ref<string | undefined> {
  return useState<string | undefined>('predictor-game', () => undefined)
}
