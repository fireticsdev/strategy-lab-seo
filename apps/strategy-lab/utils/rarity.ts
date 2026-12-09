// RTP class shown like CS2 skin rarity: the more a game returns, the rarer the colour; 99% and up is gold.
// Only a display class of the published RTP (catalogue data), no other meaning.
export type Rarity = 'classified' | 'consumer' | 'covert' | 'gold' | 'industrial' | 'milspec' | 'restricted'

/** RTP floor of each class in percent, highest first; below the last floor a game is "industrial". */
export const RTP_CLASSES: [number, Rarity][] = [
  [99, 'gold'],
  [98, 'covert'],
  [97, 'classified'],
  [96, 'restricted'],
  [94, 'milspec'],
]

/** Rarity of a game by its RTP in percent; a game without a published RTP is "consumer". */
export function getRtpRarity(rtp: null | number): Rarity {
  if (rtp === null) {
    return 'consumer'
  }
  return RTP_CLASSES.find(([floor]) => rtp >= floor)?.[1] ?? 'industrial'
}
