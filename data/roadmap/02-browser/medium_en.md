# Browser — Medium

### Browser high-level architecture (multi-process)

**TL;DR**

A modern browser is not one program but a **fleet of sandboxed processes** — a privileged browser process orchestrating renderer processes (one-ish per site), plus GPU, network, and utility processes — so a crash or exploit in one tab can't take down the others or reach into your OS.

**Say this in the interview**

> "I think of a browser as a mini-OS. There's a privileged browser process that owns the UI, network, and storage, and it spawns sandboxed renderer processes to do the dangerous work — parsing HTML and running JS from untrusted sites. The renderer can't touch my disk or open sockets directly; it brokers everything through the browser process over IPC, which validates every message across that trust boundary. The model isn't one-process-per-tab — it's roughly one renderer per site, with cross-site iframes pushed into their own processes. That's Site Isolation, and it exists specifically because Spectre showed any JS could read same-process memory via timing, so the fix was to guarantee a malicious site and a victim's data are never in the same address space. The trade-off is memory, which is why on low-end devices Chrome consolidates processes and discards background tabs."

### Process/thread model (renderer, GPU, network)

**TL;DR**

Zoom past processes into *threads*: the renderer's **main thread** runs your JS, parsing, style, layout, and paint on **one queue**; the **compositor thread** and **raster/GPU** threads turn the result into pixels off the main thread — which is exactly why scroll and transform animations stay smooth while JS is busy, and why layout does not.

**Say this in the interview**

> "Inside a renderer the thread that matters is the main thread — it runs JS, style, layout, and paint on one serialized queue, so any long task blocks all of it and that's what jank is. The key is that pixels can still move without it: the compositor thread and the GPU handle scrolling and `transform`/`opacity` animations independently, which is why a CSS transform stays at 60fps even while JS is frozen, but animating `left`/`top` stutters because those need main-thread layout every frame. Heavy compute I push to a Web Worker, which is a real separate thread with its own event loop but no DOM. And networking lives in its own process — my `fetch` is really an IPC call to a shared network service that owns the connection pool and cache; JS never touches a socket. So performance work is mostly about keeping expensive things off the main thread."

### Blink rendering engine

**TL;DR**

Blink is the **rendering engine** inside Chromium — it turns HTML + CSS into the DOM, computes style and layout, and paints — while **V8** is the separate JavaScript engine bolted alongside it; the "browser engine" you hear about is really this pair plus the compositor.

**Say this in the interview**

> "Blink is Chromium's rendering engine — it builds the DOM and CSSOM, resolves style, does layout with LayoutNG, and records paint. It's distinct from V8, which is the JavaScript engine; they share the renderer's main thread and talk through Web IDL bindings. The mental model I lean on is that the DOM isn't JavaScript — it's a C++ tree inside Blink that V8 gets a wrapped view of, so every DOM call is a boundary cross that can also invalidate style and layout. That's the real reason DOM manipulation is 'expensive' and why we batch writes. Blink is a 2013 fork of WebKit, so Chrome and Safari share ancestry but have diverged — and it's worth remembering that on iOS every browser is still WebKit, so Blink-specific behaviour won't hold there."

### SpiderMonkey / JavaScriptCore (other engines)

**TL;DR**

V8 isn't the only game: **SpiderMonkey** (Firefox) and **JavaScriptCore** (Safari) implement the *same* ECMAScript spec with the *same* tiered-JIT shape, but differ in GC timing, tier thresholds, and platform reach — and because **iOS forces every browser onto JavaScriptCore**, "works in Chrome" is never proof it works on iPhone.

**Say this in the interview**

> "There are three engines that matter — V8 in Chrome and Node, SpiderMonkey in Firefox, and JavaScriptCore in Safari. They all implement the same ECMAScript spec and all use the same shape of pipeline: interpret for fast startup, JIT the hot code with runtime type feedback, deoptimize when assumptions break. The differences are tuning — tier thresholds, inlining, and especially garbage collectors — not language semantics, so JS is highly interoperable. What actually breaks apps is the *rendering* engine paired with each: Blink, Gecko, WebKit. The one fact I never forget is that on iOS every browser is forced onto WebKit and JavaScriptCore — so 'Chrome on iPhone' is really Safari's engine, and I have to test WebKit because it's effectively my entire mobile-Safari and iOS audience. That's why I rely on feature detection, never UA sniffing."

### HTML parsing & the DOM tree

**TL;DR**

The HTML parser is a **streaming, error-tolerant state machine** that turns bytes into tokens into a DOM tree *as they arrive* — it never throws on bad markup (it repairs it per a strict spec algorithm), it stops dead for synchronous `<script>`, and it uses a **preload scanner** to fetch resources ahead of where it's blocked.

**Say this in the interview**

> "The HTML parser is a streaming, error-tolerant state machine. It tokenizes bytes and builds the DOM incrementally as they arrive, and crucially there are no syntax errors — the spec defines deterministic recovery for malformed markup, so every browser builds the same DOM from the same broken HTML. The performance-critical rule is that a synchronous script blocks the parser: tokenization stops, the script fetches and runs, then parsing resumes, because the script could `document.write`. That's why we use `defer` or `async`, and why modules are deferred by default. The detail I'd add is the preload scanner — a lightweight second pass that races ahead while the main parser is blocked and starts fetching discoverable resources early, which is why `rel=preload` matters for things it can't see, like fonts referenced from CSS. And `DOMContentLoaded` fires when the DOM and deferred scripts are done, not when images load — that's `load`."

### CSS parsing & the CSSOM

**TL;DR**

CSS bytes are tokenized and parsed into the **CSSOM**, a tree of rule objects the browser needs *in full* before it can compute any element's final style — which is exactly why CSS is render-blocking — and selectors are matched **right-to-left**, not the way you read them.

**Say this in the interview**

> "CSS is parsed into the CSSOM — a tree of rule objects. The key fact is that it's not incremental like HTML: because the cascade lets a later rule override an earlier one, the browser needs the *entire* stylesheet before it can compute any element's final style, and that's precisely why CSS is render-blocking. It'll build the DOM while CSS downloads, but it won't paint until the CSSOM is ready. Two details I'd flag: selectors are matched right-to-left starting from the element, which is why the rightmost selector should be the selective one; and `getComputedStyle` forces a synchronous style recalc, so I never call it in a hot loop. The CSSOM is also a live API — `insertRule`, `styleSheets`, `el.style` — which is what CSS-in-JS is really poking at."

### Paint & layers

**TL;DR**

**Paint** turns layout boxes into an ordered list of draw commands (not pixels yet); **layers** are the slices of the page the browser paints *separately* so the compositor can move them without repainting — and creating too many is a real performance bug, not a free win.

**Say this in the interview**

> "Paint is the browser recording an ordered display list of draw commands — fill this rect, draw these glyphs — in stacking-context order. It's not pixels yet; rasterization does that later. Layers are the part I care about for performance: the browser promotes some elements to their own compositing layer, and once an element is on its own layer, moving it with `transform` or fading it with `opacity` is a recomposite with no repaint — that's why those two properties are cheap to animate. The catch is that layers aren't free: each one costs GPU memory roughly its pixel area times four bytes, and overlap triggers *implicit* promotion that cascades, so you can get a layer explosion. So I use `will-change: transform` to promote deliberately just before an animation and remove it after, rather than sprinkling it everywhere, and I keep an eye on the layer count and paint-flashing in DevTools."

### Render-blocking resources

**TL;DR**

Nothing paints until the browser has **both** a DOM and a CSSOM, so every stylesheet in `<head>` blocks the first pixel by construction; scripts are worse, because a synchronous `<script>` blocks the *parser* and, since it might call `getComputedStyle`, also waits for every stylesheet above it.

**Say this in the interview**

> "There are two separate blocks and I keep them apart. CSS is render-blocking: the browser won't paint without a CSSOM, deliberately, because painting unstyled DOM would flash and reflow. JavaScript is parser-blocking: a sync script stops DOM construction because it might `document.write`. The interaction is where it gets interesting — a parser-blocking script placed after a stylesheet can't execute until that stylesheet loads, because it might read computed styles, so one slow CSS file stalls the parser through an unrelated script. Practically: inline critical CSS, load the rest with a preload-and-swap, `defer` anything that needs the DOM, and reserve `async` for genuinely independent things like analytics. Then I verify with `renderBlockingStatus` on the resource timing entries rather than guessing."

### Event loop (browser)

**TL;DR**

The browser's event loop is not "a queue of callbacks" — it's a **scheduler over many task sources plus a rendering step that only runs when the display is ready for it**, and everything you feel as jank is a task overstaying its welcome between two vsyncs.

**Say this in the interview**

> "I think of the event loop as a scheduler over many task sources, with rendering as a real step in the loop rather than a callback. It takes one task, runs it to completion, drains microtasks, and then *may* render — may, because the rendering step is throttled to vsync and skipped entirely if the tab's hidden or nothing was invalidated. The thing I'd emphasise is that `await` does not yield the loop; it queues a microtask, and the current task keeps the thread. So making a function async doesn't fix jank — only ending the task does, via `scheduler.yield()` or a timer. And the browser doesn't treat sources equally: input gets priority over timers, and continuous input like `pointermove` is coalesced to one delivery per frame. When I'm diagnosing this I don't guess — I watch the `longtask` observer, because anything over 50ms means no paint and no input handling for 50ms."

### Microtasks vs macrotasks

**TL;DR**

The event loop runs **one macrotask**, then **drains the entire microtask queue to completion** before it's allowed to render or pick up the next macrotask. Promises are microtasks; `setTimeout` is a macrotask. That "drain to completion" rule is the whole exam.

**Say this in the interview**

> "The event loop isn't two equal queues. It runs one macrotask — a timer, an event, a message — and then drains the *entire* microtask queue before it's even allowed to render or take the next macrotask. Promise `.then` callbacks and `await` continuations are microtasks; `setTimeout` is a macrotask. The consequence I care about most is atomicity versus starvation: a promise chain settles fully before any paint, which is great for keeping the DOM consistent, but an unbounded microtask loop will freeze the tab because the render step never runs. So when I actually want to *yield* — let the browser paint or take input — I use a macrotask like `setTimeout` or, better, `scheduler.yield()`, not another microtask."

### `requestAnimationFrame`

**TL;DR**

`requestAnimationFrame` schedules a callback to run **once, right before the browser's next paint**, synced to the display's refresh rate. It's the only correct clock for visual work — it batches with layout, pauses in background tabs, and adapts from 60Hz to 144Hz for free.

**Say this in the interview**

> "`requestAnimationFrame` runs a callback once, right before the next paint, synced to the display refresh rate — it's a step inside the rendering pipeline, not a timer beside it. So DOM changes I make in the callback land in that same frame's layout and paint, with no tearing. Three properties matter to me: it gives me the frame's timestamp so I drive animation off delta-time and it works on any refresh rate, not just 60Hz; it pauses in background tabs instead of piling up backlog like `setInterval`; and it drops frames under load rather than queuing them. The nuance I'd add is that for plain `transform`/`opacity` I'd actually prefer CSS or the Web Animations API, because those run on the compositor thread and survive a busy main thread — I reserve rAF for work the compositor can't do, like canvas or custom scroll-linked layout."

### `requestIdleCallback` & scheduling

**TL;DR**

`requestIdleCallback` runs low-priority work in the **leftover time at the tail of a frame**, and hands your callback a deadline (`timeRemaining()`) so you can do a chunk and bail before you steal time the browser needs for input or rendering.

**Say this in the interview**

> "`requestIdleCallback` schedules low-priority work in the idle slack at the end of a frame, and it hands my callback a deadline object so I can check `timeRemaining()` and stop before I steal time the browser needs for input or rendering. I use it for deferrable, non-visual work — analytics, prefetching, warming caches, building a search index. Two things I'm always deliberate about: I pass a `timeout` so the work can't be starved forever on a busy page, and I keep each callback under the ~50ms the browser will ever give me by chunking a work queue and re-requesting. The honest caveat is Safari didn't ship it for a long time, and it has no priority levels — so on a greenfield project I'd actually prefer `scheduler.postTask` with a `background` priority, which is cancellable and standardized, and keep rIC as the fallback."

### Storage internals (cache/quota)

**TL;DR**

All modern client storage (IndexedDB, Cache API, Service Worker) shares one **per-origin quota** governed by the Storage Standard, and it's **best-effort by default** — the browser can silently evict your whole origin under disk pressure unless you become **`persistent`**.

**Say this in the interview**

> "The key insight is that there isn't a separate limit per API — IndexedDB, the Cache API, and Service Workers all share one per-origin quota defined by the Storage Standard, and that quota is a dynamic fraction of free disk, reported through `navigator.storage.estimate()` with the numbers deliberately fuzzed. The part that bites people is durability: by default storage is *best-effort*, so under disk pressure the browser evicts least-recently-used origins entirely and silently. If I'm building something genuinely offline-critical I call `navigator.storage.persist()` to opt into persistent mode, which is exempt from automatic eviction. I also keep the Cache API and the HTTP cache separate in my head — the Cache API is an explicit store I version and prune myself, it doesn't honour `Cache-Control`. And I remember storage is now partitioned by top-level site, so a third-party embed can't share state across the sites that embed it."
