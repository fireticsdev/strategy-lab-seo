// A data scale for comparisons: where a value sits between the worst and the best value it is compared with.
// The best third is "high" (green), the middle third "mid" (yellow), the worst third "low" (red); the colours come
// from the global [data-scale] rule in assets/css/ecosystem.css.

export type ScaleTone = 'high' | 'low' | 'mid'

/** The lowest and highest of a list of values, for getScaleTone. */
export function getScaleRange(values: number[]): { max: number; min: number } {
  return values.length ? { max: Math.max(...values), min: Math.min(...values) } : { max: 0, min: 0 }
}

export function getScaleTone(value: number, min: number, max: number): ScaleTone {
  if (max <= min) {
    return 'high'
  }
  const position = (value - min) / (max - min)
  if (position >= 2 / 3) {
    return 'high'
  }
  return position >= 1 / 3 ? 'mid' : 'low'
}
