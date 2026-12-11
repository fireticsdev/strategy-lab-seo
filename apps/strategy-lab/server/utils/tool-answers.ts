// The answers printed into /picker and /analysis (utils/tool-answers.ts), run once per server process: the default
// game of the tools with their default form. Prerendered as /tool-answers.json, so a deployed site serves a file.
import { getDefaultGame } from '../../data/popular'
import { runAnalysisAnswer, runPickerAnswer, type ToolAnswers } from '../../utils/tool-answers'

let toolAnswers: ToolAnswers | undefined

export function getToolAnswers(): ToolAnswers {
  if (!toolAnswers) {
    const game = getDefaultGame()
    toolAnswers = { analysis: runAnalysisAnswer(game), picker: runPickerAnswer(game) }
  }

  return toolAnswers
}
