// Seeded PRNG (xoshiro128**, seeded through splitmix32).
// The same seed always gives the same sequence, so every experiment can be shared and repeated.

export type Rng = () => number

export function createRng(seed: number): Rng {
  let state = seed >>> 0

  function splitmix(): number {
    state = (state + 0x9e3779b9) >>> 0
    let z = state
    z = Math.imul(z ^ (z >>> 16), 0x85ebca6b)
    z = Math.imul(z ^ (z >>> 13), 0xc2b2ae35)
    return (z ^ (z >>> 16)) >>> 0
  }

  let a = splitmix()
  let b = splitmix()
  let c = splitmix()
  let d = splitmix()

  return function next(): number {
    const result = Math.imul(rotl(Math.imul(b, 5), 7), 9)
    const shifted = b << 9

    c ^= a
    d ^= b
    b ^= c
    a ^= d
    c ^= shifted
    d = rotl(d, 11)

    return (result >>> 0) / 4294967296
  }
}

export function getRandomSeed(): number {
  return Math.floor(Math.random() * 2 ** 31)
}

function rotl(value: number, shift: number): number {
  return (value << shift) | (value >>> (32 - shift))
}
