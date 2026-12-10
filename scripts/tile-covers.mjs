// Small copies of the local game art for the game tiles (LabGameSelect): a tile is about 90 px wide on a phone, so
// public/art/{covers,originals}/<name>.webp get a 160 px copy in public/art/tiles/<folder>/<name>.webp (webp q75,
// 2-8 KB instead of 10-20 KB). getTileSrcset (utils/tile-cover.ts) offers it next to the full cover.
// Usage: node scripts/tile-covers.mjs (needs cwebp). scripts/local-covers.mjs runs it after refreshing the covers.
import { execFileSync } from 'node:child_process'
import { mkdirSync, readdirSync, rmSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const WIDTH = 160
const QUALITY = 75
const FOLDERS = ['covers', 'originals']
const art = join(dirname(fileURLToPath(import.meta.url)), '..', 'apps', 'strategy-lab', 'public', 'art')

let count = 0
for (const folder of FOLDERS) {
  const outDir = join(art, 'tiles', folder)
  rmSync(outDir, { force: true, recursive: true })
  mkdirSync(outDir, { recursive: true })
  for (const file of readdirSync(join(art, folder)).filter((name) => name.endsWith('.webp'))) {
    const args = ['-quiet', '-resize', String(WIDTH), '0', '-q', String(QUALITY), '-m', '6', '-alpha_q', '90']
    execFileSync('cwebp', [...args, join(art, folder, file), '-o', join(outDir, file)])
    count += 1
  }
}
console.log(`${count} tile covers in public/art/tiles`)
