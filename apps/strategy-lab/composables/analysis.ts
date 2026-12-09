// State of one analysis widget: runs workers/analysis.worker.ts and keeps every intermediate result it streams.
import type { StrategyId } from '@/data/site'
import type { TacticResult, VersionResult } from '@/utils/sim/compare'
import type { SimulationSummary } from '@/utils/sim/run'
import type {
  AnalysisCommand,
  AnalysisMessage,
  AnalysisRound,
  AnalysisStage,
  LiveTactic,
  LiveVersion,
} from '@/workers/analysis.worker'

import { getLabConfig, getPrimary, type LabGame, type LabPlan } from '@/data/lab'

export interface Analysis {
  /** The game of the running or last plan. */
  game: ShallowRef<LabGame | null>
  plan: Ref<LabPlan | null>
  result: ShallowRef<AnalysisResult | null>
  rounds: Ref<AnalysisRound[]>
  run: (game: LabGame, plan: LabPlan, tactics: StrategyId[]) => void
  sessions: ShallowRef<null | SimulationSummary>
  skip: () => void
  skipped: Ref<boolean>
  stage: Ref<AnalysisStage | null>
  /** Stages already finished, in order. */
  stagesDone: Ref<AnalysisStage[]>
  status: Ref<'done' | 'idle' | 'running'>
  tactics: Ref<LiveTactic[]>
  versions: Ref<LiveVersion[]>
}

export interface AnalysisResult {
  primary: SimulationSummary
  tactics: TacticResult[]
  versions: VersionResult[]
}

export const TICKER_ROUNDS = 40

export function useAnalysis(): Analysis {
  const { track } = useAnalytics()
  const status = ref<'done' | 'idle' | 'running'>('idle')
  const stage = ref<AnalysisStage | null>(null)
  const stagesDone = ref<AnalysisStage[]>([])
  const plan = ref<LabPlan | null>(null)
  const game = shallowRef<LabGame | null>(null)
  const rounds = ref<AnalysisRound[]>([])
  const sessions = shallowRef<null | SimulationSummary>(null)
  const versions = ref<LiveVersion[]>([])
  const tactics = ref<LiveTactic[]>([])
  const result = shallowRef<AnalysisResult | null>(null)
  const skipped = ref(false)

  let worker: null | Worker = null

  function stop(): void {
    worker?.terminate()
    worker = null
  }

  function onMessage(message: AnalysisMessage, current: LabPlan): void {
    switch (message.type) {
      case 'done':
        result.value = { primary: message.primary, tactics: message.tactics, versions: message.versions }
        stagesDone.value = [...stagesDone.value, 'report']
        stage.value = null
        status.value = 'done'
        track({ event: 'experiment_complete', game: current.game, strategy: current.strategy })
        stop()
        return
      case 'rounds':
        rounds.value = message.rounds
        return
      case 'sessions':
        sessions.value = message.summary
        return
      case 'stage':
        if (stage.value) {
          stagesDone.value = [...stagesDone.value, stage.value]
        }
        stage.value = message.stage
        return
      case 'tactics':
        tactics.value = message.tactics
        return
      case 'versions':
        versions.value = message.versions
        return
      // no default
    }
  }

  function run(nextGame: LabGame, next: LabPlan, others: StrategyId[]): void {
    stop()
    const primary = getPrimary(nextGame)
    game.value = nextGame
    plan.value = next
    status.value = 'running'
    stage.value = null
    stagesDone.value = []
    rounds.value = []
    sessions.value = null
    versions.value = []
    tactics.value = []
    result.value = null
    skipped.value = false
    track({ event: 'experiment_start', game: next.game, strategy: next.strategy })

    worker = new Worker(new URL('../workers/analysis.worker.ts', import.meta.url), { type: 'module' })
    worker.onmessage = (event: MessageEvent<AnalysisMessage>) => onMessage(event.data, next)
    const command: AnalysisCommand = {
      request: {
        config: getLabConfig(nextGame, next, primary.rtp),
        primaryId: primary.id,
        rounds: TICKER_ROUNDS,
        tactics: others.filter((strategy) => strategy !== next.strategy),
        versions: nextGame.versions
          .filter((version) => version.id !== primary.id)
          .map((version) => ({ id: version.id, rtp: version.rtp })),
      },
      type: 'run',
    }
    // Plain copy: reactive proxies cannot be cloned into a worker.
    worker.postMessage(JSON.parse(JSON.stringify(command)))
  }

  function skip(): void {
    skipped.value = true
    worker?.postMessage({ type: 'skip' } satisfies AnalysisCommand)
  }

  onScopeDispose(stop)

  return { game, plan, result, rounds, run, sessions, skip, skipped, stage, stagesDone, status, tactics, versions }
}
