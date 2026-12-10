// Local art (public/art/covers, public/art/originals) has a 160 px copy for the game tiles in public/art/tiles
// (scripts/tile-covers.mjs). A phone tile is about 90 px wide, so it takes the small copy and the first screen loads
// less; wider tiles and denser screens keep the full cover. Covers from the casino CDN have no copy.

const LOCAL_ART = /^\/art\/(covers|originals)\/([\w.-]+\.webp)$/
/** Width of the full local art: covers are re-encoded at most 250 px, the originals' art is 309 px. */
const FULL_WIDTH: Record<string, number> = { covers: 250, originals: 309 }
const TILE_WIDTH = 160

/** Tile width: a quarter of a phone screen in the four-column grid, otherwise at most 104 px. */
export const TILE_COVER_SIZES = '(max-width: 479px) 22vw, 104px'

export function getTileSrcset(cover: string): string | undefined {
  const match = LOCAL_ART.exec(cover)
  if (!match) {
    return undefined
  }
  const [, folder = '', file = ''] = match

  return `/art/tiles/${folder}/${file} ${TILE_WIDTH}w, ${cover} ${FULL_WIDTH[folder]}w`
}
