#!/usr/bin/env node
// Sends the site's URLs to IndexNow (Bing, Yandex, Seznam and the other engines that share it; Google ignores it).
// The live site must already serve the key at https://<host>/<key>.txt (server/plugins/canonical-url.ts serves it
// when NUXT_INDEX_NOW_KEY is set) and have indexing on.
//
//   NUXT_PUBLIC_SITE_URL=https://example.com NUXT_INDEX_NOW_KEY=<key> node scripts/indexnow.mjs            all sitemap URLs
//   … node scripts/indexnow.mjs https://example.com/aviator https://example.com/ru/aviator                these URLs only
//   … node scripts/indexnow.mjs --dry-run                                                               list, send nothing
//
// Send a URL again only when its page changed (new lastmod): repeated sends of unchanged pages are ignored.
const ENDPOINT = 'https://api.indexnow.org/indexnow'
/** IndexNow accepts up to 10,000 URLs per request. */
const BATCH = 10_000

const args = process.argv.slice(2)
const isDryRun = args.includes('--dry-run')
const listed = args.filter((arg) => !arg.startsWith('--'))

const siteUrl = (process.env.NUXT_PUBLIC_SITE_URL ?? '').replace(/\/$/, '')
const key = (process.env.NUXT_INDEX_NOW_KEY ?? '').trim()

if (!/^https:\/\//.test(siteUrl)) {
  fail('Set NUXT_PUBLIC_SITE_URL to the live https:// address of the site.')
}
if (!/^[a-zA-Z0-9-]{8,128}$/.test(key)) {
  fail('Set NUXT_INDEX_NOW_KEY: 8 to 128 characters, letters, digits and dashes.')
}

const host = new URL(siteUrl).host
const keyLocation = `${siteUrl}/${key}.txt`
const urls = listed.length ? listed : await getSitemapUrls()
const foreign = urls.filter((url) => new URL(url).host !== host)

if (foreign.length) {
  fail(`Only URLs of ${host} can be sent:\n${foreign.join('\n')}`)
}
if (!urls.length) {
  fail('No URLs to send.')
}

console.log(`${urls.length} URL(s) of ${host}`)
if (isDryRun) {
  console.log(urls.join('\n'))
  process.exit(0)
}

await checkKey()

for (let start = 0; start < urls.length; start += BATCH) {
  const urlList = urls.slice(start, start + BATCH)
  const response = await fetch(ENDPOINT, {
    body: JSON.stringify({ host, key, keyLocation, urlList }),
    headers: { 'content-type': 'application/json; charset=utf-8' },
    method: 'POST',
  })
  // 200: received; 202: received, the key is still being checked. Anything else is an error.
  if (response.status !== 200 && response.status !== 202) {
    fail(`IndexNow answered ${response.status}: ${await response.text()}`)
  }
  console.log(`Sent ${urlList.length} URL(s): HTTP ${response.status}`)
}

async function getSitemapUrls() {
  const response = await fetch(`${siteUrl}/sitemap.xml`)
  if (!response.ok) {
    fail(`Could not read ${siteUrl}/sitemap.xml: HTTP ${response.status}`)
  }
  const xml = await response.text()

  return [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((match) => match[1].trim())
}

/** The engines fetch the key file before they accept URLs: fail early when the site does not serve it. */
async function checkKey() {
  const response = await fetch(keyLocation)
  const body = response.ok ? (await response.text()).trim() : ''
  if (body !== key) {
    fail(`${keyLocation} must answer with the key itself (HTTP ${response.status}). Is NUXT_INDEX_NOW_KEY set on the server?`)
  }
}

function fail(message) {
  console.error(message)
  process.exit(1)
}
