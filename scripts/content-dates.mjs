// Writes apps/strategy-lab/data/content-dates.json: when each page/locale last changed, for <lastmod> in the sitemap.
// A page changes when its content file changes or when the models behind its numbers change (utils/sim, data/lab.ts).
// The date is the time of the last commit that touched those files (W3C format with the time zone, as git gives it);
// a file with uncommitted edits counts as changed now.
// Runs before `nuxt build` (package.json). Where there is no git checkout (a Docker build context), it keeps the
// committed file as it is, so run it, and commit the result, before a release.

import { execFileSync } from 'node:child_process'
import { existsSync, readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, join, relative } from 'node:path'
import { fileURLToPath } from 'node:url'

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..')
const APP = join(ROOT, 'apps/strategy-lab')
const CONTENT = join(APP, 'content')
const OUTPUT = join(APP, 'data/content-dates.json')
// A change confined to the plan or slot model must not refresh unrelated URLs.
const SIM = 'apps/strategy-lab/utils/sim'
const MODEL_PATHS = [SIM, 'apps/strategy-lab/data/lab.ts', ':!' + SIM + '/plan.ts', ':!' + SIM + '/slot.ts']
const SCOPED_MODELS = [
  { file: SIM + '/plan.ts', pages: ['index', 'ai-predictor', 'aviator/predictor', 'mines/predictor'] },
  { file: SIM + '/slot.ts', pages: ['wagering-calculator', 'analysis', 'picker'] },
]

function git(args) {
  return execFileSync('git', args, { cwd: ROOT, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim()
}

function hasGit() {
  try {
    return git(['rev-parse', '--is-inside-work-tree']) === 'true'
  } catch {
    return false
  }
}

function walk(dir) {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const path = join(dir, entry.name)
    if (entry.isDirectory()) {
      return walk(path)
    }
    return entry.name.endsWith('.json') ? [path] : []
  })
}

/** Time of the last change: now for uncommitted edits, else the time of the last commit that touched the paths. */
function getTime(paths, now) {
  if (git(['status', '--porcelain', '--', ...paths])) {
    return now
  }
  return git(['log', '-1', '--format=%cI', '--', ...paths]) || now
}

/** Now in the W3C format with the local offset, like git's %cI (2026-12-11T00:42:10+02:00). */
function getNow() {
  const date = new Date()
  const offset = -date.getTimezoneOffset()
  const sign = offset >= 0 ? '+' : '-'
  const pad = (value) => String(Math.floor(Math.abs(value))).padStart(2, '0')
  const local = new Date(date.getTime() + offset * 60_000).toISOString().slice(0, 19)
  return `${local}${sign}${pad(offset / 60)}:${pad(offset % 60)}`
}

if (!hasGit()) {
  console.log(`content-dates: no git checkout, keeping ${existsSync(OUTPUT) ? 'the committed file' : 'no dates'}`)
  process.exit(0)
}

const now = getNow()
const modelTime = getTime(MODEL_PATHS, now)
const scopedTimes = SCOPED_MODELS.map(({ file, pages }) => ({ pages, time: getTime([file], now) }))
const dates = {}

for (const file of walk(CONTENT).sort()) {
  const key = relative(CONTENT, file).replace(/\\/g, '/').replace(/\.json$/, '')
  const contentTime = getTime([relative(ROOT, file)], now)
  const page = key.slice(key.indexOf('/') + 1)
  const modelTimes = scopedTimes.filter(({ pages }) => pages.includes(page)).map(({ time }) => time)
  dates[key] = [contentTime, modelTime, ...modelTimes].reduce((a, b) => Date.parse(a) > Date.parse(b) ? a : b)
}

const next = `${JSON.stringify(dates, null, 2)}\n`
const previous = existsSync(OUTPUT) ? readFileSync(OUTPUT, 'utf8') : ''

if (next !== previous) {
  writeFileSync(OUTPUT, next)
  console.log(`content-dates: wrote ${Object.keys(dates).length} dates to ${relative(ROOT, OUTPUT)}`)
} else {
  console.log('content-dates: up to date')
}
