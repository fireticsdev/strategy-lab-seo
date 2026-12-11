// The chart of a data study as a self-contained SVG: the same markup on the study page and in the file other sites
// embed (server/routes/research). One bar per system, split into the sessions that reached the goal (green), lost
// the bankroll (red) and were still short when the round limit came (grey). Colours and fonts are inline, so the
// file looks the same on any site; the source line names the study page, the link an embed carries back.
import type { StrategyId } from '../data/site'
import type { StudyGameResult } from './sim/research'

export interface StudyChartLabels {
  /** Legend of the three parts of a bar. */
  bust: string
  goal: string
  out: string
  source: string
  strategy: (id: StrategyId) => string
  subtitle: string
  title: string
  /** Formats a share 0..1 for the value at the end of a bar. */
  value: (share: number) => string
}

export const STUDY_CHART_WIDTH = 720

const COLORS = {
  background: '#0c111f',
  bust: '#f05252',
  goal: '#3ddc84',
  line: 'rgba(142, 168, 232, 0.17)',
  muted: '#9ca8c6',
  out: 'rgba(156, 168, 198, 0.32)',
  source: '#ffc53d',
  text: '#f3f6ff',
}
const FONT = 'Gilroy, Arial, Helvetica, sans-serif'
const PAD = 28
const TOP = 96
const ROW = 38
const BAR = 20
const LABEL_WIDTH = 168
const VALUE_WIDTH = 64

export function getStudyChartHeight(rows: number): number {
  return TOP + rows * ROW + 84
}

export function renderStudyChart(game: StudyGameResult, labels: StudyChartLabels): string {
  const width = STUDY_CHART_WIDTH
  const height = getStudyChartHeight(game.rows.length)
  const barX = PAD + LABEL_WIDTH
  const barWidth = width - barX - PAD - VALUE_WIDTH

  const rows = game.rows
    .map((row, index) => {
      const y = TOP + index * ROW
      const goal = row.goal * barWidth
      const bust = row.bust * barWidth
      const out = Math.max(0, barWidth - goal - bust)

      return [
        `<text x="${PAD}" y="${y + BAR / 2 + 5}" fill="${COLORS.text}" font-size="14">${escapeXml(labels.strategy(row.strategy))}</text>`,
        `<rect x="${barX}" y="${y}" width="${round(goal)}" height="${BAR}" fill="${COLORS.goal}"/>`,
        `<rect x="${round(barX + goal)}" y="${y}" width="${round(bust)}" height="${BAR}" fill="${COLORS.bust}"/>`,
        `<rect x="${round(barX + goal + bust)}" y="${y}" width="${round(out)}" height="${BAR}" fill="${COLORS.out}"/>`,
        `<text x="${width - PAD}" y="${y + BAR / 2 + 5}" fill="${COLORS.goal}" font-size="14" font-weight="700" text-anchor="end">${escapeXml(labels.value(row.goal))}</text>`,
      ].join('')
    })
    .join('')

  const legendY = TOP + game.rows.length * ROW + 14
  const legend = [
    { color: COLORS.goal, label: labels.goal },
    { color: COLORS.bust, label: labels.bust },
    { color: COLORS.out, label: labels.out },
  ]
  // The legend wraps nothing: three short labels side by side, each after its colour swatch.
  let legendX = PAD
  const legendItems = legend
    .map((item) => {
      const markup = `<rect x="${legendX}" y="${legendY}" width="12" height="12" rx="2" fill="${item.color}"/><text x="${legendX + 18}" y="${legendY + 11}" fill="${COLORS.muted}" font-size="12">${escapeXml(item.label)}</text>`
      legendX += 18 + item.label.length * 6.4 + 22
      return markup
    })
    .join('')

  return [
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}" width="${width}" height="${height}" role="img" aria-label="${escapeXml(`${labels.title}${/[.!?]$/.test(labels.title) ? '' : '.'} ${labels.subtitle}`)}" font-family="${FONT}">`,
    `<title>${escapeXml(labels.title)}</title>`,
    `<rect width="${width}" height="${height}" rx="16" fill="${COLORS.background}"/>`,
    `<text x="${PAD}" y="${PAD + 18}" fill="${COLORS.text}" font-size="19" font-weight="700">${escapeXml(labels.title)}</text>`,
    `<text x="${PAD}" y="${PAD + 42}" fill="${COLORS.muted}" font-size="13">${escapeXml(labels.subtitle)}</text>`,
    rows,
    legendItems,
    `<line x1="${PAD}" x2="${width - PAD}" y1="${height - 34}" y2="${height - 34}" stroke="${COLORS.line}"/>`,
    `<text x="${PAD}" y="${height - 14}" fill="${COLORS.source}" font-size="12" font-weight="700">${escapeXml(labels.source)}</text>`,
    '</svg>',
  ].join('')
}

function escapeXml(value: string): string {
  return value.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;')
}

function round(value: number): number {
  return Math.round(value * 10) / 10
}
