// An on/off switch from the environment. Nuxt turns NUXT_PUBLIC_* values into booleans, numbers or strings, so
// "off" or "0" can arrive as a truthy string: only an explicit "on" value counts.
const ON = new Set(['1', 'on', 'true', 'yes'])

export function isFlagOn(value: unknown): boolean {
  if (typeof value === 'boolean') {
    return value
  }
  if (typeof value === 'number') {
    return value === 1
  }
  return typeof value === 'string' && ON.has(value.trim().toLowerCase())
}
