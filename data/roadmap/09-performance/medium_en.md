# Performance — Medium

### Core Web Vitals overview

**TL;DR**

Core Web Vitals are three field-measured, user-centric metrics — **LCP** (loading), **INP** (interactivity), **CLS** (visual stability) — each with a "good" threshold judged at the **75th percentile** of real users. They're the ones Google made load-bearing for ranking, which is why they, and not your lab Lighthouse score, are the number that matters.

**Say this in the interview**

> "Core Web Vitals are three user-centric metrics — LCP for loading, INP for interactivity, CLS for visual stability — and the thing people miss is that they're graded on *field* data at the 75th percentile, not on a Lighthouse run. So my first move is always to instrument real users with the `web-vitals` library and look at p75 split by device, because that's literally the number Google ranks on. Lighthouse is for debugging a specific regression, not for grading. I'd also flag that INP replaced FID in 2024 — FID only measured the delay before the first interaction, INP measures the full input-to-paint latency across every interaction, and it's a genuinely harder bar. And because CrUX is a 28-day rolling window, I tell stakeholders that a fix won't show up for weeks."

### LCP (Largest Contentful Paint)

**TL;DR**

LCP is the moment the **largest element in the viewport** finishes rendering — usually the hero image or the headline. Good is **≤ 2.5s at p75**. It's almost never "the image is heavy"; it's a chain of four sub-parts, and the fix is to find which one dominates *before* touching anything.

**Say this in the interview**

> "LCP is when the largest element in the viewport paints — usually the hero — and good is 2.5 seconds at the 75th percentile of real users. The mistake I see is people jumping straight to compressing the image. I break LCP into its four sub-parts: TTFB, resource load delay, load time, and render delay, using the web-vitals attribution build. Nine times out of ten the villain is *load delay* — the browser discovers the hero too late because it's lazy-loaded, injected by JS, or hidden behind a CSS background the preload scanner can't see. So the fixes are: make it a real `<img>` in the HTML, give it `fetchpriority='high'`, never `loading='lazy'` above the fold, and set width and height so I don't trade LCP for a layout shift. If instead TTFB dominates, no image work helps and I go look at the server or CDN."

### CLS (Cumulative Layout Shift)

**TL;DR**

CLS scores **unexpected** movement of visible content — the "I went to tap and it jumped" feeling. It's the product of how much of the viewport moved × how far it moved, summed over the worst **5-second session window**. Good is **≤ 0.1**. Almost every fix is the same idea: **reserve the space before the content arrives.**

**Say this in the interview**

> "CLS scores *unexpected* movement of visible content — the impact fraction times the distance fraction, summed over the worst 5-second session window, with a 0.1 target. The key nuance is 'worst window,' not lifetime cumulative, and that shifts within 500ms of a user action are excused, so it only punishes movement the user didn't cause. Practically, almost every fix is 'reserve the space before the content arrives': width and height or `aspect-ratio` on all media, `min-height` on ad and embed slots, and careful font loading so the FOUT swap doesn't reflow text. And the classic senior tell — if I need to animate something, I use `transform` and `opacity`, which run on the compositor and never move layout boxes, instead of animating `top` or `height`, which do. If I have to insert content dynamically, I put it below the fold or in pre-reserved space, never above what the user is already reading."

### TTFB

**TL;DR**

TTFB (Time to First Byte) is the time from the *start of navigation* to the arrival of the **first byte** of the response body. It's the sum of redirects + DNS + TCP + TLS + request + server think time, and it's the **floor under every other metric** — LCP can never be faster than your TTFB. Aim for **≤ 800 ms** at the 75th percentile.

**Say this in the interview**

> "TTFB is the time from navigation start to the first byte of the response body, and crucially it includes redirects, DNS, TCP, TLS, and the request round-trip — not just server processing. I treat it as the floor under LCP: nothing renders until the first byte lands, so a 1.5 s TTFB caps everything downstream. To diagnose I read `PerformanceNavigationTiming` sub-phases — if `responseStart − requestStart` is large it's backend or a cold start, if connection time is large it's TLS or lack of HTTP/2 reuse, and I always check for redirect chains, which are full extra round-trips. The two highest-leverage fixes are eliminating redirects and caching at the edge with stale-while-revalidate so I'm serving from a nearby PoP instead of hitting the origin database. I also add `Server-Timing` headers so RUM can tell me exactly where the server time went."

### Lab vs field data (RUM)

**TL;DR**

**Lab data** is a *controlled synthetic run* (Lighthouse on one machine, one throttled connection) — reproducible, great for debugging, but a single sample. **Field data / RUM** is *real users' real measurements* aggregated at the 75th percentile — it's what Google actually grades and the only source that captures the diversity of devices, networks, and interactions. When they disagree, **the field is right.**

**Say this in the interview**

> "Lab and field answer different questions. Lab data — Lighthouse, WebPageTest — is a single synthetic run on a fixed throttled device: reproducible, perfect for debugging and CI regression gates, but it's one sample of a fiction. Field data, or RUM, is real users' measurements aggregated at the 75th percentile over a trailing 28-day window — that's CrUX, and it's what Google Search actually grades. So my rule is: the field decides whether there's a problem and who it affects; the lab lets me reproduce and fix it deterministically. In practice I read CrUX for the verdict, ship the `web-vitals` library with `sendBeacon` for my own RUM so I can slice by route and device, and use Lighthouse in CI to catch regressions before they reach users. And I expect lab and field to diverge — Lighthouse can't even measure INP, it uses TBT as a proxy, because there are no real interactions in a synthetic run."

### Tree shaking & dead code

**TL;DR**

Tree shaking is **dead-code elimination across the module graph**: the bundler statically traces which exports are actually imported and drops the rest. It only works because **ES modules are statically analysable** — imports/exports are fixed at parse time. Break that (CommonJS, dynamic access, side effects) and the shaker gives up and keeps everything.

**Say this in the interview**

> "Tree shaking is dead-code elimination across the module graph — the bundler statically traces which exports are reachable from the entry and drops the rest. The crucial constraint is that it only works on ES modules, because `import`/`export` are statically analysable; CommonJS `require` is a runtime function call, so it's fundamentally un-shakeable. That's why the classic fix is importing from `lodash-es` instead of `lodash`. Two other things gate it: side effects — if importing a module does something globally, the bundler keeps it unless the package declares `sideEffects: false` — and the fact that tree shaking only *marks* dead code; the minifier does the actual removal, so they're a pipeline. The failures are almost always static-analysis defeats: barrel files, namespace imports with dynamic access, or ESM transpiled to CJS before bundling. And because it fails silently, I always verify with a bundle analyzer that the code actually left."

### Lazy loading (routes/components/images)

**TL;DR**

Lazy loading defers fetching a resource **until it's actually needed** — a route on navigation, a component on interaction, an image as it nears the viewport. It shrinks the critical path, but the art is **loading *just before* the user needs it** so the deferral is invisible. Lazy-loading something the user needs *right now* just adds a spinner.

**Say this in the interview**

> "Lazy loading defers fetching until a resource is needed — routes on navigation via dynamic import, components on interaction with `React.lazy` and Suspense, images with native `loading=\"lazy\"` or IntersectionObserver for anything custom. The principle I lead with is that the goal isn't just to defer, it's to load *just before* the user needs it, so I prefetch route chunks on link hover and images with a generous rootMargin — deferral should be invisible. Two hard rules: I never lazy-load the LCP image, because that directly delays my largest paint; above-the-fold heroes get `eager` and `fetchpriority=\"high\"`. And every lazy image gets explicit dimensions or an aspect-ratio, because a late image with no reserved space is a CLS bug. I also reach for `content-visibility: auto` to skip rendering off-screen sections, which saves main-thread work, not just network."

### Image optimization (formats, responsive)

**TL;DR**

Images are usually the **heaviest bytes on the page and the most common LCP element**, so this is the highest-leverage loading work. Win on four axes: right **format** (AVIF/WebP over JPEG/PNG), right **dimensions** (`srcset`/`sizes` so phones don't download desktop images), **explicit size** (kill CLS), and **priority** (preload/`fetchpriority` the LCP image, lazy-load the rest).

**Say this in the interview**

> "Images are usually the heaviest bytes and the most common LCP element, so this is the highest-leverage loading work. I optimise on four axes. Format: AVIF or WebP over JPEG/PNG via `<picture>` with fallbacks — AVIF is roughly half the size of JPEG. Dimensions: `srcset` with `sizes` so a phone downloads a 480-wide image, not the desktop 1440 — and `sizes` is the part people forget, without it the browser assumes 100vw and over-fetches. Stability: always set `width` and `height` or an aspect-ratio so the box is reserved before load, which kills CLS. And priority: the LCP hero gets preloaded with `fetchpriority=\"high\"` because images are discovered late and loaded at low priority by default, while everything below the fold gets `loading=\"lazy\"` — but never the LCP image itself, that's the classic own-goal. In production I'd lean on an image CDN doing `Accept`-based format negotiation rather than hand-maintaining all of this."

### Font loading strategy

**TL;DR**

Web fonts are **render-blocking for text**: the browser won't paint text in a custom font until the font file loads, so a bad setup gives you invisible text (FOIT) or a jarring reflow (FOUT). The strategy is: **self-host, subset, preload the critical font, use `font-display: swap`, and pre-match metrics** so the fallback→web-font swap doesn't shift layout (CLS).

**Say this in the interview**

> "Web fonts are render-blocking for text, so my goal is to never show invisible text and never let the font swap shift layout. Concretely: I self-host the fonts so there's no extra cross-origin hop and I can preload; I subset to just the glyphs I need and ship WOFF2 only, which can take a font from 200K to 20K; I preload the one font used in above-the-fold text, with `crossorigin` — which is required even same-origin or the browser downloads it twice; and I set `font-display: swap` so readable fallback text shows immediately. The subtle part is that the fallback-to-web-font swap is itself a CLS source, so I metric-match the fallback with `size-adjust` and `ascent-override` so it occupies the same space and nothing moves when the real font lands — that's what `next/font` automates. If I want a hard zero-CLS guarantee I'd use `font-display: optional`, accepting that a slow first visit might not show the custom font at all."

### Preload / prefetch / preconnect

**TL;DR**

Resource hints let you fight the browser's discovery order: `preconnect` warms a *connection* before you need it, `preload` fetches a *this-page-critical* asset the parser hasn't reached yet, and `prefetch` speculatively pulls a *next-navigation* asset at idle priority. Wrong hint or wrong priority and you slow the page down.

**Say this in the interview**

> "Resource hints exist because the browser can only fetch what it's discovered, and discovery order is often wrong for performance. I reach for three: `preconnect` to hide the DNS-plus-TLS handshake for an origin I'm certain to use, like the font or image CDN — but only a couple, because idle connections get wasted. `preload` for a critical asset the parser finds too late, classically a CSS-referenced font or a CSS `background-image` LCP — and I always set the right `as`, and `crossorigin` on fonts or it downloads twice. `prefetch` is the opposite mood: idle-priority fetch of the *next* navigation's bundle. My rule is that hints are a priority budget, not free speed — I preload the one or two things on the critical path, and for the LCP image specifically I usually prefer `fetchpriority=\"high\"` on the real `<img>` over a preload."

### Critical CSS & above-the-fold

**TL;DR**

CSS is **render-blocking**: the browser won't paint a single pixel until it has downloaded and parsed every stylesheet in the `<head>`. Critical CSS inlines the *small* subset needed to render the above-the-fold view directly in the HTML, then loads the rest asynchronously — trading a round trip for a much faster First Contentful Paint.

**Say this in the interview**

> "The core fact is that CSS is render-blocking: the browser won't paint until it has the full CSSOM, so an external stylesheet a round trip away means a blank screen until it lands. Critical CSS extracts just the rules that style the initial viewport, inlines them in a `<style>` in the head so they ship inside the HTML with zero extra requests, and defers the rest with a preload-and-onload swap so the full sheet doesn't block first paint. That turns FCP into a function of the HTML response alone. The trade-off I'd name is that it's a build-time cost that drifts if you don't re-extract, and inlining isn't cached across pages — so it's a big win for content and landing pages with a stable shell, but often not worth it for a small stylesheet or a JS-shell app. On long pages I'd reach for `content-visibility: auto` first, since it lets the browser skip off-screen rendering without any extraction step."

### HTTP caching & service worker cache

**TL;DR**

The HTTP cache is a passive contract you negotiate with headers (`Cache-Control`, `ETag`); the service worker cache is imperative code *you* run in the network path. Use HTTP caching for versioned static assets, and a service worker only when you need offline, custom routing, or a cache the browser can't evict from under you.

**Say this in the interview**

> "I separate the two caches cleanly. The HTTP cache is declarative — I fingerprint static assets and serve them `max-age=31536000, immutable` so the URL is the version and they never revalidate, while HTML goes out `no-cache` so it's stored but always revalidated with an ETag, giving cheap 304s without ever serving a stale shell. I only add a service worker when I actually need offline or custom routing, because it's a client-side proxy I have to version myself — no `max-age`, invalidation is deleting named caches in the activate event. My default SW strategy is cache-first for hashed assets and network-first for navigations. The two things I watch: the waiting state means a deploy is invisible until tabs close unless I `skipWaiting`, and a Response body is a one-shot stream so I always `clone()` before putting it in the cache."

### CDN & edge delivery

**TL;DR**

A CDN is primarily a **latency** play, not a bandwidth one: it puts your bytes in a PoP near the user so the round trips are short and TLS/TCP setup is cheap. The hard part isn't caching static files — it's caching *dynamic* responses and invalidating them without serving stale data.

**Say this in the interview**

> "I frame a CDN as a latency and origin-offload tool, not a bandwidth one. It puts a distributed cache in a PoP near the user, so round trips drop from hundreds of milliseconds to single digits and TLS gets terminated on the short leg — even a cache miss is faster because the handshakes are local. The real engineering is cache-key hygiene and invalidation: I use `s-maxage` for the edge and `max-age`/`immutable` for the browser, I keep anything with a `Set-Cookie` or a session-keyed `Vary` off the shared cache because it destroys hit ratio, and for dynamic-but-cacheable content I lean on `stale-while-revalidate` plus `stale-if-error` so I get freshness and resilience without hammering origin. The metric I actually watch is cache hit ratio, and for correctness I prefer versioned URLs over purging, since purge is only eventually consistent across PoPs."

### Infinite scroll vs pagination

**TL;DR**

This is a UX-and-data-modelling decision, not a performance one: infinite scroll wins for lean-back discovery feeds, pagination wins for task-oriented finding. The real trap is the data layer — **offset pagination breaks under a live-updating list; cursor pagination is the only correct choice** for feeds.

**Say this in the interview**

> "I treat it as a UX decision driven by intent: infinite scroll for lean-back discovery feeds, pagination for task-oriented finding where people need deep links, totals, and a reachable footer. Then the data layer follows. The key insight is that offset pagination is both O(offset) in the database and *incorrect* on a live list — inserting an item at the top shifts every position, so the user sees duplicates and skips across page boundaries. So for any feed I use cursor pagination: the cursor encodes the last item's sort key, which makes it an O(1) index seek and stable under insertion, at the cost of losing random access and totals. For the trigger I use an IntersectionObserver on a sentinel with a root margin so I fetch before the user hits bottom, I virtualize once the DOM gets large, and I make sure scroll position is restored on back-navigation. Honestly my default is often a 'Load more' button — cursor-fetched but user-initiated, so the footer and accessibility survive."

### Web Workers offloading

**TL;DR**

JavaScript is single-threaded, so any task over ~50ms on the main thread blocks input, animation, and paint. A Web Worker runs your code on a **separate OS thread** with its own event loop and no DOM access, communicating by message passing — the price is serialization cost and no shared mutable state (except `SharedArrayBuffer`).

**Say this in the interview**

> "The reason to reach for a worker is that the main thread is single-threaded and does everything the user sees — JS, layout, paint, input — so any task over about 50ms freezes the UI and tanks INP. A worker runs on its own OS thread with a separate JS environment and no DOM, and I communicate with it via `postMessage`, which structured-clones the data rather than sharing it. The mental model I keep is that workers don't make the work faster, they make the main thread *free* — the parse still costs 300ms of CPU, but it's no longer blocking scroll. The main cost to watch is serialization: if I'm shipping a big buffer I transfer it with the second `postMessage` argument instead of cloning, which moves ownership in near-zero time. So I use workers for pure computation — parsing, crypto, image work, search indexing — and keep anything DOM-bound on the main thread."
