# Strategy Lab

Game and strategy research platform with an interactive catalogue, seeded simulations, statistical experiments and source-based platform profiles.
New catalogue pages are available in English and Russian. The existing simulators and calculators retain their routes.

```bash
pnpm i
pnpm dev                                        # http://localhost:3001
pnpm build && pnpm start                        # server build, http://localhost:3000
NUXT_PUBLIC_SITE_URL=https://probaframe.com pnpm generate
pnpm lint                                       # eslint + vue-tsc + stylelint + tests
```

Environment (all names with examples in `.env.example`):

| Variable | Purpose |
| --- | --- |
| `NUXT_PUBLIC_SITE_URL` | Final `https://` origin: canonical, hreflang, sitemap; any other host is redirected to it (301) |
| `NUXT_PUBLIC_INDEXING` | `true` only on the release domain. Otherwise every page is `noindex`, robots.txt says `Disallow: /` and responses carry `X-Robots-Tag` |
| `NUXT_PUBLIC_GTM_ID` | Google Tag Manager container (GA4 is a tag inside it). Loads after the first frame |
| `NUXT_PUBLIC_GA4_ID` | GA4 measurement ID, used only without a GTM container: page views and every site event go straight to GA4 |
| `NUXT_PUBLIC_SPINARIUM_URL` | Casino host for outbound links (default `https://spinarium5.com`) |
| `NUXT_GOOGLE_SITE_VERIFICATION`, `NUXT_BING_SITE_VERIFICATION`, `NUXT_YANDEX_VERIFICATION` | Ownership meta tags for Search Console, Bing Webmaster Tools, Yandex Webmaster |
| `NUXT_INDEX_NOW_KEY` | IndexNow key, served at `/<key>.txt` |

The `NUXT_*` values are read at build time (robots.txt, the sitemap and the en/ru pages are prerendered), so a change needs a new build. On Railway every variable change redeploys, which rebuilds.

## Deploy on Railway

The repository has a `Dockerfile` (Node 24, pnpm, `pnpm build`, then `node .output/server/index.mjs`) and `railway.json` (Dockerfile build, healthcheck on `/robots.txt`). The server listens on `PORT`, which Railway sets.

1. **Service.** New project → Deploy from GitHub repo → this repository and branch. Railway picks up `railway.json`.
2. **First deploy, no indexing.** Set `NUXT_PUBLIC_SITE_URL` to the generated `https://<service>.up.railway.app` address and leave `NUXT_PUBLIC_INDEXING` unset. Every page is `noindex` and robots.txt blocks crawling, so the test address never gets indexed.
3. **Domain** `probaframe.com`. In the service: Settings → Networking → Custom Domain. Add `probaframe.com` and `www.probaframe.com`, and create the DNS records Railway shows (CNAME; for the apex the registrar needs CNAME flattening or ALIAS, as on Cloudflare). Railway issues the TLS certificate.
4. **Release.** The site lives on the apex. Set:
   - `NUXT_PUBLIC_SITE_URL=https://probaframe.com`
   - `NUXT_PUBLIC_INDEXING=true`
   - `NUXT_PUBLIC_GTM_ID`, `NUXT_INDEX_NOW_KEY` (for example `openssl rand -hex 16`) and the verification tokens.

   `www.probaframe.com`, the `up.railway.app` address and any other host now answer 301 to `https://probaframe.com` (the healthcheck host is exempt).
5. **Dates.** Before a release run `pnpm content-dates` and commit `apps/strategy-lab/data/content-dates.json`. It holds the sitemap `lastmod` of every page, taken from git history, and the Docker build has no history, so it uses the committed file.
6. **Search engines.**
   - Search Console: a Domain property (DNS TXT record) or a URL-prefix property with the meta token.
   - Bing Webmaster Tools (import from Search Console, or the `msvalidate.01` token) and Yandex Webmaster.
   - Submit `https://probaframe.com/sitemap.xml` to each. Request indexing by hand only for the home page and the pilot pages.
   - IndexNow: `NUXT_PUBLIC_SITE_URL=https://probaframe.com NUXT_INDEX_NOW_KEY=<key> pnpm indexnow`. Later, send only the URLs whose page changed.
7. **CDN.** If Cloudflare proxies the domain, make sure search crawlers are not challenged or blocked, including its AI crawler blocking if AI search visibility matters.

Checks after a deploy:

```bash
D=https://probaframe.com
curl -sI $D/aviator | grep -iE '^(HTTP|x-robots-tag)'   # 200, no x-robots-tag when indexing is on
curl -s $D/robots.txt                                   # Allow: / and the Sitemap line
curl -s $D/sitemap.xml | grep -c '<loc>'                # every translated page, each with <lastmod>
curl -sI $D/aviator/ | grep -i '^location'              # 301 to /aviator
curl -sI https://www.probaframe.com/aviator | grep -i '^location'   # 301 to https://probaframe.com/aviator
curl -s -o /dev/null -w '%{http_code}\n' $D/no-such-page   # 404
curl -s $D/<key>.txt                                    # the IndexNow key
```

See `CLAUDE.md` for the project map and rules.
