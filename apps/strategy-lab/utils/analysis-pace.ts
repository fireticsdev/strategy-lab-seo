// Pace of the staged analysis (workers/analysis.worker.ts): each stage stays on screen at least this long, so its
// picture can be read before the next one. Kept outside the worker so the run button can show the whole time.
import type { AnalysisStage } from '../workers/analysis.worker'

export const STAGE_MS: Record<AnalysisStage, number> = {
  model: 2200,
  report: 1000,
  rounds: 3200,
  sessions: 5200,
  tactics: 3800,
  versions: 3600,
}

/** The whole staged run. */
export const ANALYSIS_MS = Object.values(STAGE_MS).reduce((sum, ms) => sum + ms, 0)
