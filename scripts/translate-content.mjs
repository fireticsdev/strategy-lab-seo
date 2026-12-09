// Translates SEO texts from content/en into every other locale with Gemini.
// Usage: pnpm translate-content [--force] [--locales ru,de] [--files index.json,games.json]
// Needs TRANSLATE_API_KEY (and optionally TRANSLATE_PRODUCT_CONTEXT, CONTENT_AI_MODEL) in the environment.
// Only missing files are translated unless --force is given. A translation is written only when its JSON
// shape matches the English file and every number in every string is the same as in the source.

import { mkdir, readdir, readFile, writeFile } from 'node:fs/promises'
import { dirname, join, relative } from 'node:path'
import { fileURLToPath } from 'node:url'

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..')
const CONTENT = join(ROOT, 'apps/strategy-lab/content')

const LANGUAGES = {
  bn: 'Bengali',
  cz: 'Czech',
  de: 'German',
  dk: 'Danish',
  es: 'Spanish (international)',
  fi: 'Finnish',
  fr: 'French',
  hi: 'Hindi',
  hu: 'Hungarian',
  it: 'Italian',
  nl: 'Dutch',
  no: 'Norwegian Bokmål',
  pl: 'Polish',
  pt: 'Portuguese (Brazilian)',
  ro: 'Romanian',
  ru: 'Russian',
  se: 'Swedish',
  si: 'Slovenian',
  sk: 'Slovak',
}

const MODELS = [process.env.CONTENT_AI_MODEL || 'gemini-3-flash-preview', 'gemini-3.1-flash-lite-preview']
const CONCURRENCY = 3
const MAX_ATTEMPTS = 6

const args = process.argv.slice(2)
const getArg = (name) => {
  const index = args.indexOf(name)
  return index === -1 ? null : args[index + 1].split(',')
}
const force = args.includes('--force')
const onlyLocales = getArg('--locales')
const onlyFiles = getArg('--files')

const apiKey = process.env.TRANSLATE_API_KEY
if (!apiKey) {
  console.error('TRANSLATE_API_KEY is not set')
  process.exit(1)
}

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms))

async function listJson(dir) {
  const entries = await readdir(dir, { withFileTypes: true })
  const files = await Promise.all(
    entries.map((entry) => {
      const path = join(dir, entry.name)
      if (entry.isDirectory()) {
        return listJson(path)
      }
      return entry.name.endsWith('.json') ? [path] : []
    }),
  )
  return files.flat()
}

async function exists(path) {
  try {
    await readFile(path)
    return true
  } catch {
    return false
  }
}

/** Digit runs of a string, sorted: "2.7% of $1,000" → ["000", "1", "2", "7"]. Separators may change, digits may not. */
const getDigits = (text) => (text.match(/\d+/g) ?? []).sort()

/** Returns the first difference between the source and the translation, or null. */
function compare(source, target, path = '') {
  if (typeof source === 'string') {
    if (typeof target !== 'string' || !target.trim()) {
      return `${path}: not a string`
    }
    const a = getDigits(source).join(' ')
    const b = getDigits(target).join(' ')
    return a === b ? null : `${path}: numbers differ (${a} → ${b})`
  }
  if (Array.isArray(source)) {
    if (!Array.isArray(target) || target.length !== source.length) {
      return `${path}: array length differs`
    }
    for (const [index, item] of source.entries()) {
      const error = compare(item, target[index], `${path}[${index}]`)
      if (error) {
        return error
      }
    }
    return null
  }
  if (source && typeof source === 'object') {
    if (!target || typeof target !== 'object' || Array.isArray(target)) {
      return `${path}: not an object`
    }
    const keys = Object.keys(source)
    if (keys.join() !== Object.keys(target).join()) {
      return `${path}: keys differ`
    }
    for (const key of keys) {
      const error = compare(source[key], target[key], `${path}.${key}`)
      if (error) {
        return error
      }
    }
    return null
  }
  return source === target ? null : `${path}: value changed`
}

function buildPrompt(locale, file, source) {
  const language = LANGUAGES[locale]
  return [
    `Translate the string values of this JSON from English into ${language}.`,
    'It is the SEO text of one page of Strategy Lab, a free site with casino strategy simulators and calculators made by Spinarium.',
    process.env.TRANSLATE_PRODUCT_CONTEXT ? `Product context: ${process.env.TRANSLATE_PRODUCT_CONTEXT}` : '',
    '',
    'Rules:',
    '- Return only the JSON, with exactly the same keys, nesting and array lengths. Translate values, never keys.',
    '- Write natural, fluent text a native speaker would search for and read; use the terms players in that language actually use.',
    '- Keep every number exactly as in the source and write numbers with Western digits 0-9. You may use the local decimal and thousands separators.',
    '- Keep the meaning, every claim and every caveat. Add nothing: no promises of winning, no new facts, no new numbers.',
    '- Do not translate brand and system names: Strategy Lab, Spinarium, Martingale, Fibonacci, D\'Alembert, Labouchère, Paroli, Oscar\'s Grind, 1-3-2-6, Plinko. Game names (roulette, crash, dice) may be translated when the language has a usual word.',
    '- "title" is an HTML title: keep it about as short as the source (under 65 characters if you can). "description" is a meta description: under 160 characters.',
    '- Keep currency signs, %, ×, and any placeholders as they are.',
    '',
    `File: ${file}`,
    JSON.stringify(source, null, 2),
  ]
    .filter((line) => line !== '')
    .join('\n')
}

async function callGemini(model, prompt) {
  const response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`, {
    body: JSON.stringify({
      contents: [{ parts: [{ text: prompt }], role: 'user' }],
      generationConfig: { responseMimeType: 'application/json', temperature: 0.3 },
    }),
    headers: { 'content-type': 'application/json', 'x-goog-api-key': apiKey },
    method: 'POST',
  })
  if (!response.ok) {
    const error = new Error(`${model} ${response.status}: ${(await response.text()).slice(0, 200)}`)
    error.status = response.status
    throw error
  }
  const data = await response.json()
  const text = data.candidates?.[0]?.content?.parts?.map((part) => part.text ?? '').join('') ?? ''
  return JSON.parse(text.replace(/```json|```/g, '').trim())
}

async function translateFile(locale, path) {
  const file = relative(join(CONTENT, 'en'), path)
  const target = join(CONTENT, locale, file)
  if (!force && (await exists(target))) {
    return 'skipped'
  }
  const source = JSON.parse(await readFile(path, 'utf8'))
  const prompt = buildPrompt(locale, file, source)
  let lastError = ''
  for (let attempt = 0; attempt < MAX_ATTEMPTS; attempt++) {
    // Fall back to the lighter model when the main one is overloaded.
    const model = MODELS[attempt < 2 ? 0 : attempt % MODELS.length]
    try {
      const translated = await callGemini(model, prompt)
      const error = compare(source, translated)
      if (!error) {
        await mkdir(dirname(target), { recursive: true })
        await writeFile(target, `${JSON.stringify(translated, null, 2)}\n`)
        return 'done'
      }
      lastError = error
    } catch (error) {
      lastError = error.message
      if (error.status && error.status !== 429 && error.status < 500) {
        break
      }
    }
    await sleep(Math.min(60_000, 4000 * 2 ** attempt))
  }
  console.warn(`✗ ${locale}/${file}: ${lastError}`)
  return 'failed'
}

const files = (await listJson(join(CONTENT, 'en'))).filter(
  (path) => !onlyFiles || onlyFiles.includes(relative(join(CONTENT, 'en'), path)),
)
const locales = Object.keys(LANGUAGES).filter((locale) => !onlyLocales || onlyLocales.includes(locale))
const jobs = locales.flatMap((locale) => files.map((path) => [locale, path]))
const counts = { done: 0, failed: 0, skipped: 0 }

async function worker() {
  while (jobs.length) {
    const [locale, path] = jobs.shift()
    const result = await translateFile(locale, path)
    counts[result]++
    if (result === 'done') {
      console.log(`✓ ${locale}/${relative(join(CONTENT, 'en'), path)}`)
    }
  }
}

await Promise.all(Array.from({ length: CONCURRENCY }, worker))
console.log(`Translated ${counts.done}, skipped ${counts.skipped}, failed ${counts.failed}`)
process.exit(counts.failed ? 1 : 0)
