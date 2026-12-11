// The server-rendered page is complete without JavaScript: the first frame needs only the HTML, its inline styles,
// the hero poster and the tile covers. Everything else starts once the page has loaded and its first frame is on
// screen:
// - the app (entry script, its module preloads, the payload and UI texts it fetches, prefetches of lazy chunks);
// - stylesheets of chunks whose parts render only in the browser (sheets, results, guide steps);
// - the Gilroy files. Until they arrive the text is drawn with the metric-matched Arial / Roboto faces from
//   ecosystem.css, which keep the same line boxes, so the swap moves nothing.
// On a slow phone these requests no longer compete with the first paint for bandwidth (Lighthouse counts every
// script, font and preload that finishes before the paint as blocking it).

interface Deferred {
  css: string[]
  entry: string
  fetches: string[]
  fonts: string
  modules: string[]
  prefetches: Array<[string, string]>
}

const LINK = /<link\b[^>]*>/g
const ENTRY = /<script type="module" src="([^"]+)" crossorigin><\/script>/
const GILROY_FACE = /@font-face\{font-family:Gilroy;[^}]*\}/g
const ATTRIBUTE = /([\w-]+)(?:="([^"]*)")?/g

/**
 * Inline loader: adds the deferred tags once the page has loaded and its first frame is on screen (the
 * first-contentful-paint entry; the main thread finishes a frame well before the screen shows it). Without paint
 * timing, or in a hidden tab that does not paint, it goes on 3 s after the load.
 */
function getLoader(deferred: Deferred): string {
  const data = JSON.stringify(deferred).replaceAll('<', String.raw`<`)

  return `<script>(function(){var d=document,h=d.head,D=${data},done=0,painted=0,loaded=0;
function add(rel,href,as){var l=d.createElement('link');l.rel=rel;l.href=href;if(as)l.as=as;l.crossOrigin='anonymous';h.appendChild(l)}
function run(){if(done)return;done=1;
if(D.fonts){var s=d.createElement('style');s.textContent=D.fonts;h.appendChild(s)}
D.css.forEach(function(x){add('stylesheet',x)});D.fetches.forEach(function(x){add('preload',x,'fetch')});
D.modules.forEach(function(x){add('modulepreload',x)});
var e=d.createElement('script');e.type='module';e.src=D.entry;e.crossOrigin='anonymous';h.appendChild(e);
D.prefetches.forEach(function(x){add('prefetch',x[0],x[1])})}
function ready(){if(painted&&loaded)setTimeout(run)}
try{new PerformanceObserver(function(l,o){if(l.getEntriesByName('first-contentful-paint').length){o.disconnect();painted=1;ready()}}).observe({type:'paint',buffered:true})}catch(x){painted=1}
function onLoad(){loaded=1;ready();setTimeout(run,3000)}
d.readyState==='complete'?onLoad():addEventListener('load',onLoad,{once:true})})()</script>`
}

function readAttributes(tag: string): Record<string, string> {
  const attributes: Record<string, string> = {}

  for (const [, name, value] of tag.slice('<link'.length, -1).matchAll(ATTRIBUTE)) {
    if (name) {
      attributes[name] = value ?? ''
    }
  }

  return attributes
}

/** Takes the tag out of the head when it is one to load later. */
function takeLink(tag: string, deferred: Deferred): boolean {
  const { as = '', href = '', rel } = readAttributes(tag)

  if (rel === 'modulepreload') {
    deferred.modules.push(href)
  } else if (rel === 'prefetch') {
    deferred.prefetches.push([href, as])
  } else if (rel === 'preload' && as === 'fetch') {
    deferred.fetches.push(href)
  } else if (rel === 'stylesheet' && href.startsWith('/_nuxt/') && !import.meta.dev) {
    // In a build these are only the sheets of chunks that render later: the page's own styles are inline. The dev
    // server links every component's styles instead, so deferring them there drew the first frame unstyled (the
    // 1080 px hero poster made the phone page 1088 px wide) and misled checks of the dev site.
    deferred.css.push(href)
  } else {
    return false
  }

  return true
}

export default defineNitroPlugin((nitroApp) => {
  nitroApp.hooks.hook('render:html', (html) => {
    const deferred: Deferred = { css: [], entry: '', fetches: [], fonts: '', modules: [], prefetches: [] }

    html.head = html.head.map((chunk) =>
      chunk
        .replace(ENTRY, (_, src: string) => {
          deferred.entry = src

          return ''
        })
        .replace(LINK, (tag) => (takeLink(tag, deferred) ? '' : tag))
        .replace(GILROY_FACE, (rule) => {
          deferred.fonts += rule

          return ''
        }),
    )

    if (deferred.entry) {
      html.bodyAppend.push(getLoader(deferred))
    }
  })
})
