// Exact hypergeometric probabilities for sampling distinct items without replacement.
export function drawProbability(population: number, marked: number, draws: number, hits: number): number {
  return (choose(marked, hits) * choose(population - marked, draws - hits)) / choose(population, draws)
}

function choose(total: number, selected: number): number {
  if (selected < 0 || selected > total) {
    return 0
  }

  const count = Math.min(selected, total - selected)
  let combinations = 1
  for (let step = 1; step <= count; step++) {
    combinations *= (total - count + step) / step
  }
  return combinations
}
