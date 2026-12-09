// A search over many plans in workers/search.worker.ts, with live results for the pickers, the forecast and
// the daily tops. Each call of useSearch() owns its worker.
import type { SearchItem, SearchMessage, SearchResult } from '@/workers/search.worker'

export interface Search {
  done: Ref<number>
  progress: ComputedRef<number>
  results: Ref<SearchResult[]>
  run: (items: SearchItem[], minMs: number) => Promise<SearchResult[]>
  skip: () => void
  status: Ref<SearchStatus>
  total: Ref<number>
}

export type SearchStatus = 'done' | 'idle' | 'running'

export function useSearch(): Search {
  const status = ref<SearchStatus>('idle')
  const results = ref<SearchResult[]>([])
  const done = ref(0)
  const total = ref(0)
  const progress = computed(() => (total.value ? done.value / total.value : 0))
  let worker: null | Worker = null

  function stop(): void {
    worker?.terminate()
    worker = null
  }

  function run(items: SearchItem[], minMs: number): Promise<SearchResult[]> {
    stop()
    status.value = 'running'
    results.value = []
    done.value = 0
    total.value = items.length
    const current = new Worker(new URL('../workers/search.worker.ts', import.meta.url), { type: 'module' })
    worker = current

    return new Promise((resolve) => {
      current.onmessage = (event: MessageEvent<SearchMessage>) => {
        const message = event.data
        if (message.type === 'item') {
          results.value = [...results.value, message.result]
          done.value = message.done
          return
        }
        status.value = 'done'
        stop()
        resolve(results.value)
      }
      current.postMessage(JSON.parse(JSON.stringify({ request: { items, minMs }, type: 'run' })))
    })
  }

  function skip(): void {
    worker?.postMessage({ type: 'skip' })
  }

  onScopeDispose(stop)

  return { done, progress, results, run, skip, status, total }
}
