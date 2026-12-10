// Local covers of the games the lab recommends (PoggiPlay rows of public/data/catalog.json): the casino CDN serves
// them as 250 px webp of up to 100 KB, some as animated GIFs of up to 800 KB, and the first screen of the home page
// shows several. Each is re-encoded once into public/art/covers/<alias>.webp (first frame, at most 250 px, webp
// q80, about 10 KB) and its alias listed in data/local-covers.json, which getGameCover (data/catalog.ts) reads.
// Spinarium Originals have their own local art (data/games.ts); other providers stay on the CDN.
// Usage: node scripts/local-covers.mjs (needs ffmpeg and cwebp). Run it after the catalogue snapshot changes.
import { execFileSync } from 'node:child_process'
import { copyFileSync, mkdirSync, mkdtempSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, extname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const PROVIDER = 'PoggiPlay'
const MAX_SIZE = 250
const QUALITY = 80
const root = join(dirname(fileURLToPath(import.meta.url)), '..', 'apps', 'strategy-lab')
const outDir = join(root, 'public', 'art', 'covers')
const work = mkdtempSync(join(tmpdir(), 'covers-'))

const { games } = JSON.parse(readFileSync(join(root, 'public', 'data', 'catalog.json'), 'utf8'))
const rows = games.filter(([, , provider, , , , , flags, icon]) => provider === PROVIDER && !flags.includes('o') && icon)

mkdirSync(outDir, { recursive: true })
const done = []
try {
  for (const [, title, , , , alias, , , icon] of rows) {
    const response = await fetch(icon)
    if (!response.ok) {
      console.warn(`skip ${alias}: ${response.status} ${icon}`)
      continue
    }
    const source = join(work, `${alias}-source${extname(new URL(icon).pathname) || '.img'}`)
    const frame = join(work, `${alias}-frame.png`)
    const target = join(outDir, `${alias}.webp`)
    writeFileSync(source, Buffer.from(await response.arrayBuffer()))
    execFileSync('ffmpeg', [
      '-y',
      '-loglevel',
      'error',
      '-i',
      source,
      '-frames:v',
      '1',
      '-vf',
      `scale='min(${MAX_SIZE},iw)':'min(${MAX_SIZE},ih)':force_original_aspect_ratio=decrease:flags=lanczos`,
      frame,
    ])
    execFileSync('cwebp', ['-quiet', '-q', String(QUALITY), '-m', '6', '-alpha_q', '90', frame, '-o', target])
    const before = statSync(source).size
    // A webp the CDN already serves small and at most MAX_SIZE is kept as it is.
    const width = execFileSync('ffprobe', ['-v', 'error', '-show_entries', 'stream=width', '-of', 'csv=p=0', source])
    if (extname(source) === '.webp' && before <= statSync(target).size && Number(String(width).trim()) <= MAX_SIZE) {
      copyFileSync(source, target)
    }
    const after = statSync(target).size
    console.log(`${alias}: ${Math.round(before / 1024)} KB -> ${Math.round(after / 1024)} KB (${title})`)
    done.push(alias)
  }
} finally {
  rmSync(work, { force: true, recursive: true })
}

writeFileSync(join(root, 'data', 'local-covers.json'), `${JSON.stringify(done.toSorted(), null, 2)}\n`)
console.log(`${done.length} covers in public/art/covers`)
execFileSync('node', [join(dirname(fileURLToPath(import.meta.url)), 'tile-covers.mjs')], { stdio: 'inherit' })
