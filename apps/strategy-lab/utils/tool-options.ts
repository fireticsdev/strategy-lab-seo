/** Tool presets belong to the browser. Old shared links can still supply them as query parameters. */
export function toolOptions(route: { hash: string; query: Record<string, unknown> }): URLSearchParams {
  const options = new URLSearchParams(route.hash.slice(1))
  for (const [key, value] of Object.entries(route.query)) {
    if (typeof value === 'string' && !options.has(key)) {
      options.set(key, value)
    }
  }
  return options
}
