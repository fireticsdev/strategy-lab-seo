// Runs a list of plans one after another and reports each result as soon as it is done. Shared by the strategy
// picker, the game picker, the forecast and the daily tops. Results are paced over at least `minMs` so the
// search can be watched; the pace never runs ahead of the numbers and "skip" drops the waiting, not the work.
import { runSearchItem, type SearchItem, type SearchResult } from '../utils/sim/search'

export type { SearchItem, SearchResult } from '../utils/sim/search'

export type SearchCommand = { request: SearchRequest; type: 'run' } | { type: 'skip' }

export type SearchMessage = { done: number; result: SearchResult; total: number; type: 'item' } | { type: 'done' }

export interface SearchRequest {
  items: SearchItem[]
  minMs: number
}

let skipped = false

self.onmessage = async (event: MessageEvent<SearchCommand>) => {
  if (event.data.type === 'skip') {
    skipped = true
    return
  }
  skipped = false
  await run(event.data.request)
}

async function run(request: SearchRequest): Promise<void> {
  const start = Date.now()
  const total = request.items.length

  for (const [index, item] of request.items.entries()) {
    const result: SearchResult = runSearchItem(item)
    await sleep(((index + 1) / total) * request.minMs - (Date.now() - start))
    self.postMessage({ done: index + 1, result, total, type: 'item' } satisfies SearchMessage)
  }
  self.postMessage({ type: 'done' } satisfies SearchMessage)
}

async function sleep(ms: number): Promise<void> {
  if (skipped || ms <= 0) {
    return
  }
  await new Promise((resolve) => {
    setTimeout(resolve, ms)
  })
}
