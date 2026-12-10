# Strategy Lab

Game and strategy research platform with an interactive catalogue, seeded simulations, statistical experiments and source-based platform profiles.
New catalogue pages are available in English and Russian. The existing simulators and calculators retain their routes.

```bash
pnpm i
pnpm dev                                        # http://localhost:3001
pnpm build && pnpm start                        # server build, http://localhost:3000
NUXT_PUBLIC_SITE_URL=https://example.com pnpm generate
pnpm lint                                       # eslint + vue-tsc + stylelint + tests
```

Environment:

| Variable | Purpose |
| --- | --- |
| `NUXT_PUBLIC_SITE_URL` | Canonical, hreflang and sitemap host |
| `NUXT_PUBLIC_GTM_ID` | Google Tag Manager container for GA4 |
| `NUXT_PUBLIC_SPINARIUM_URL` | Casino host for outbound links (default `https://spinarium5.com`) |

See `CLAUDE.md` for the project map and rules.
