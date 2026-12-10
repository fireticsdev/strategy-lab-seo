# Production image of the site for Railway (or any Docker host): Node 24, a server build with the indexable pages
# prerendered. Railway builds it from the repository root and passes the service variables as build arguments.

FROM node:24-slim AS build

ENV CI=true
# Same pnpm as the lockfiles were written with.
RUN npm install --global --allow-scripts=pnpm pnpm@12.28.0

WORKDIR /app
# The app's postinstall runs `nuxt prepare`, which needs the whole source, so the source comes first.
# The install prints "gyp ERR" for ttf2woff2 (a font tool of the brick CLI): the slim image has no Python for its
# native build, the package then uses its JavaScript build, and nothing in `pnpm build` needs it.
COPY . .
RUN pnpm install --frozen-lockfile

# Read at build time: prerendered pages, the sitemap and robots.txt keep these values.
ARG NUXT_PUBLIC_SITE_URL
ARG NUXT_PUBLIC_INDEXING
ARG NUXT_PUBLIC_GTM_ID
ARG NUXT_PUBLIC_SPINARIUM_URL
ARG NUXT_PUBLIC_SPINARIUM_API_URL
ARG NUXT_GOOGLE_SITE_VERIFICATION
ARG NUXT_BING_SITE_VERIFICATION
ARG NUXT_YANDEX_VERIFICATION

RUN pnpm build

FROM node:24-slim AS run

ENV NODE_ENV=production
WORKDIR /app
# .output is self-contained: the server bundle with its own node_modules and the public files.
COPY --from=build --chown=node:node /app/apps/strategy-lab/.output ./.output

# Railway sets PORT; Nitro listens on it (3000 when it is unset).
EXPOSE 3000
USER node
CMD ["node", ".output/server/index.mjs"]
