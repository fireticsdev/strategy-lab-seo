# Content drafts

Machine-translated drafts that are not live: `usePageContent` and the sitemap read only `content/<locale>/`.

`es/` — the three Spanish pilot pages of the SEO plan v4 (`aviator`, `aviator/predictor`, `mines`), made with
`pnpm translate-content --locales es` on 2026-12-11. Before release a native speaker reviews the title, H1, text and
the calculator UI on these pages and checks the queries for Mexico and Colombia (Keyword Planner, local mobile top 10).
A reviewed file then moves to `content/es/<same path>`: the page becomes indexable, enters the sitemap and gets
hreflang with its en and ru versions. Pages that fail the review stay here and do not block the release.
