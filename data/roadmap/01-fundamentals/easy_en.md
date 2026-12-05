# Fundamentals — Easy

### How the web works (request → render)

**TL;DR**

A URL becomes pixels in two halves: **get the bytes** (DNS → TCP → TLS → HTTP) and **turn bytes into pixels** (HTML→DOM, CSS→CSSOM, render tree → layout → paint → composite). Every frontend performance lever you will ever pull lives in one of those two halves.

**Say this in the interview**

> "I'd split it into getting the bytes and painting the bytes. Getting the bytes is DNS, TCP, TLS, then the HTTP request — that's roughly three round trips before any HTML, which is why `preconnect` and connection reuse matter more than micro-optimising payloads on high-latency links. Then the browser streams the HTML into the DOM, with a preload scanner running ahead to start fetching subresources early. CSS is render-blocking because painting unstyled content and repainting would flash. DOM plus CSSOM gives the render tree, then layout, paint, composite. Once I've got that pipeline, I can hang each metric off it — TTFB on the network phase, FCP/LCP on the render phase, INP on main-thread availability afterwards — and every fix is either removing a round trip, starting work earlier, or doing less main-thread work."

Then stop, and let them pick the branch they want to go deep on.

### Semantic HTML

**TL;DR**

Semantic HTML means choosing elements for **what they mean**, not how they look. The payoff is not tidiness: the right element ships you keyboard behaviour, focus management, an accessibility role, and browser defaults **for free** — all of which you must otherwise reimplement, badly, in JavaScript.

**Say this in the interview**

> "I treat each element as a contract with the browser. A `<button>` gives me focusability, Enter *and* Space activation, a `button` role in the accessibility tree, and form participation — all free. The moment I write `<div onclick>` I've opted out of that contract and I now owe `tabindex`, two key handlers, a role, and focus styles, which teams almost never fully pay. So my rule is: use the element that already means the thing, and drop to a `div` only when nothing carries that meaning. That's also why the first rule of ARIA is don't use ARIA — `<div role=button>` gives you the semantics with none of the behaviour, which is the worst of both."

### The DOM

**TL;DR**

The DOM is a **live, in-memory object tree** the browser builds from your HTML, and the API through which JavaScript reads and mutates the page. It is *not* your HTML, it is *not* what you see on screen, and the gap between those three things is where most DOM interview questions live.

**Say this in the interview**

> "The DOM is a live object tree the browser builds from the HTML, and the API JS uses to read and mutate the page. Three things I keep separate: the HTML I shipped, the DOM — which can already differ, because the parser corrects markup and injects nodes like `tbody` — and the render tree, which is only the painted subset. The word that matters is *live*: `getElementsByTagName` returns a collection that keeps re-querying, so appending inside a loop over it never terminates, whereas `querySelectorAll` is a static snapshot. And I'm careful with `innerText` versus `textContent` — `innerText` is 'as rendered', so *reading it forces a layout flush*, while `textContent` is just the raw text and is cheap."

### DOM manipulation & traversal

**TL;DR**

Manipulating the DOM is easy; manipulating it *fast* is about one thing: **never interleave reads and writes**. A read after a write forces the browser to synchronously recompute layout, and doing that in a loop is **layout thrashing** — the single most common self-inflicted frontend performance bug.

**Say this in the interview**

> "The correctness part is easy; the part that matters is layout thrashing. The browser batches DOM writes and defers layout to the next frame — but the moment I *read* a layout-dependent property like `offsetHeight` or `getBoundingClientRect`, it must flush all pending writes and recompute layout synchronously to give me a correct answer. So a loop that reads a dimension and then writes a style does one forced layout per iteration — O(n) layouts. The fix isn't a faster API, it's phase separation: read all the values into an array first, then do all the writes. Same for insertion — build into a `DocumentFragment` off-tree and append once rather than mutating the live tree N times."

### Responsive design

**TL;DR**

Responsive design is building **one layout that adapts to any viewport** using fluid units, flexible layouts (flexbox/grid), and breakpoints. The modern shift: stop asking "how wide is the *screen*?" (media queries) and start asking "how wide is *this component's container*?" (container queries).

**Say this in the interview**

> "My default is intrinsically responsive CSS that adapts with no breakpoints at all — a grid with `repeat(auto-fit, minmax(...))` and fluid type with `clamp()`. I only reach for breakpoints where the content actually breaks, and I choose them by content, not by chasing device widths. The big recent shift I lean on is container queries: instead of a component asking how wide the screen is, it asks how wide its container is, which makes it genuinely reusable across a sidebar or a hero without knowing the page layout. I go mobile-first with `min-width` queries because the CSS ends up simpler. And the two things that bite people: you need the `width=device-width` viewport meta tag or none of it works on mobile, and `100vh` is broken by the mobile address bar so I use `100dvh`."

### HTTP fundamentals

**TL;DR**

HTTP is a **stateless, text-based request/response protocol**: a method + URL + headers (+ body) goes up, a status code + headers + body comes back. Everything else — auth, caching, content negotiation, CORS — is just conventions layered on top of headers.

**Say this in the interview**

> "HTTP is a stateless request/response protocol — the server keeps nothing between requests, so every request carries its own context via cookies or tokens, and that statelessness is exactly what lets it scale horizontally. A request is a method, a URL, headers, and an optional body; the response is a status code, headers, and a body. The semantics I lean on are safe versus idempotent: GET must never mutate, and PUT and DELETE must be retryable, because caches, prefetchers, and retry logic all depend on those guarantees — which is also why POST needs an idempotency key to avoid double-charging on a retry. On status codes I'm precise: 401 is unauthenticated, 403 is authenticated-but-forbidden. And a practical gotcha I always flag is that `fetch` only rejects on network errors, not on 4xx or 5xx, so I check `res.ok` explicitly."

### REST & JSON APIs

**TL;DR**

REST is an **architectural style**, not a protocol: model your domain as **resources** (nouns) at URLs, act on them with HTTP **methods** (verbs), and lean on HTTP's own machinery — status codes, caching, statelessness. JSON is just the usual payload format. "REST" ≠ "any JSON over HTTP."

**Say this in the interview**

> "REST is an architectural style, not a wire format — the discipline is nouns in the URL and verbs in the HTTP method, so I model resources like `/articles/42` and act on them with GET, POST, PUT, PATCH, DELETE rather than inventing `/getArticle` endpoints. The payoff is that I inherit HTTP's machinery for free: statelessness gives horizontal scaling, GETs are cacheable by browsers and CDNs via ETag and Cache-Control, and status codes are part of the contract — 201 with a Location for creates, 204 for deletes. JSON is just the payload; I envelope the top level so I can add pagination later without breaking clients, and I prefer cursor pagination over offset at scale. The honest limitation I'd raise is over- and under-fetching — when a screen needs data from many resources, that's where GraphQL or a backend-for-frontend earns its place."

### Fetch & AJAX

**TL;DR**

`fetch` is a two-stage promise: it resolves the moment the **headers** land, not the body, and — the trap everyone hits — it only rejects on a *network* failure, never on a `404` or `500`. You must check `response.ok` yourself.

**Say this in the interview**

> "The mental model I hold is that `fetch` returns a two-stage promise — it resolves when the headers arrive, and the body is a stream I consume separately, which is why parsing is async and single-use. The single biggest gotcha is that it only rejects on network-level failures, so a 404 or 500 still *resolves* — I always branch on `response.ok` before parsing. Beyond that I'm careful about three things: there's no default timeout, so I attach an `AbortSignal.timeout`; cross-origin cookies need `credentials: 'include'` plus server CORS; and if I need upload progress I fall back to `XMLHttpRequest`, which is the one thing `fetch` still can't do. In a real codebase I'd wrap all of this in one small client rather than sprinkling raw `fetch` calls around."

### Geolocation, Notifications, Clipboard APIs

**TL;DR**

These three APIs look unrelated but are the same API three times: a **powerful capability** gated behind a **secure context**, a **permission**, and (increasingly) a **transient user activation**. Learn the gate and all three become boring.

**Say this in the interview**

> "I treat these as one problem, not three: a powerful capability behind a secure context, a permission, and a user activation. The thing I design around first is that permission state is tri-state — granted, denied, prompt — and denied is sticky, so I can never re-prompt from JavaScript. That means I never prompt on load. I query the Permissions API first, which doesn't trigger a prompt, show an in-page explainer, and only call the real API from a click. For geolocation specifically I always pass a timeout, because it defaults to Infinity and will hang indoors, and I default `enableHighAccuracy` to false unless I genuinely need GPS. For notifications I'd distinguish the foreground `Notification` constructor from Push plus a service worker, which is the only version that works when the tab is closed. And for clipboard, writing is cheap but reading needs an explicit prompt, so I design around the paste event instead."

### Character encoding (UTF-8/Unicode)

**TL;DR**

Unicode is the *catalog* that maps every character to a number (a code point); UTF-8 is one *encoding* that serializes those numbers into bytes. Confusing "character," "code point," and "byte" is the root of nearly every mojibake bug and every `emoji.length === 2` surprise.

**Say this in the interview**

> "I keep three layers distinct: Unicode is the catalog mapping characters to code points like `U+1F600`; UTF-8 is one encoding that serializes code points into bytes, variable-length, one byte for ASCII up to four for emoji, and it won the web because it's ASCII-compatible and self-synchronizing. The gotcha in JavaScript is that strings are UTF-16 internally, so `.length` counts 16-bit code units — an emoji is a surrogate pair and reports length 2. Above that there's a third layer: a grapheme, what a user perceives as one character, can be many code points joined by zero-width joiners, like the family emoji. So for anything user-facing — reversing, truncating, counting — I iterate code-point-aware with spread or `for...of`, and grapheme-aware with `Intl.Segmenter`. Most 'weird character' bugs are either mojibake, which is a decode with the wrong charset, or a normalization mismatch between NFC and NFD, which I fix by normalizing on input."
