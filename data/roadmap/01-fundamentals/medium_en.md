# Fundamentals — Medium

### Event handling, bubbling & delegation

**TL;DR**

Every event travels in **three phases**: capture (root → target), target, then bubble (target → root). **Delegation** exploits the bubble phase: attach one listener to a stable ancestor and identify the real source with `event.target.closest(...)`. One listener replaces thousands, and it keeps working for elements that don't exist yet.

**Say this in the interview**

> "Events propagate in three phases — capture down from the root, then the target, then bubble back up — and `addEventListener` defaults to the bubble phase. Delegation just takes advantage of the fact that the event passes through the ancestor anyway: I put one listener on a stable container, and inside the handler I use `event.target.closest('.delete')` to find the element that actually matters, because the raw target might be an icon nested inside the button. That gives me one listener instead of thousands, and it keeps working for rows added later, which is the real win. The two things I'm careful about: `target` is where it originated while `currentTarget` is where the listener is attached — and `focus`/`blur` don't bubble, so for those I use `focusin`/`focusout` or listen in the capture phase."

### Virtual DOM

**TL;DR**

The Virtual DOM is a lightweight JS object tree describing what the UI *should* look like. On update, the framework diffs the new tree against the old and applies the **minimum set of real DOM mutations**. The point is **not raw speed** — hand-written DOM code is always faster. The point is that it makes a *declarative* programming model affordable.

**Say this in the interview**

> "The Virtual DOM is a plain JS object tree describing the intended UI. On update, the framework builds a fresh tree, diffs it against the previous one, and commits only the minimal real-DOM mutations. The nuance I'd stress is that it's **not** a speed optimisation — imperative DOM code is always faster. It's what makes a *declarative* model affordable: I describe what the UI should be for a given state and never hand-write update paths, which kills a whole class of stale-UI bugs. A general tree diff is O(n³), so React gets to O(n) with two heuristics: different element type means blow away the subtree, and children are matched by key. That's exactly why index keys are dangerous — on a prepend, identity follows position, so component state ends up attached to the wrong item. And it's worth noting Svelte and Solid reject the premise entirely and compile to direct updates or fine-grained signals."

### Shadow DOM & Web Components

**TL;DR**

Web Components are three browser-native primitives (**Custom Elements**, **Shadow DOM**, **`<template>`**) that let you ship a reusable element with **real, browser-enforced encapsulation** — styles cannot leak in or out. Shadow DOM is the *only* true style isolation on the web; everything else (CSS Modules, BEM, CSS-in-JS) is a naming convention enforced by a build tool.

**Say this in the interview**

> "Web Components are three native primitives: custom elements to define the tag with lifecycle callbacks, `<template>` for inert cloneable markup, and Shadow DOM for encapsulation. The thing I'd emphasise is that Shadow DOM is the *only* real style isolation the platform has — CSS Modules and CSS-in-JS are cooperative naming schemes a build step enforces, whereas a shadow boundary is enforced by the browser: outside selectors can't match inside, and `document.querySelector` can't even see in. The two ways through are custom properties, which do pierce, and `::part()`, which the author explicitly exposes — so a component's styling API is basically tokens plus parts. Two details people miss: events *retarget* to the host when they cross the boundary, so you need `composedPath()` to find the true origin, and `mode: 'closed'` is not a security feature. I'd reach for them for a cross-framework design system or an embeddable widget on a page I don't control — not inside a single React app, where I'd just be fighting my framework."

### Forms & validation

**TL;DR**

The platform already gives you validation, accessible error announcement, keyboard submit, and autofill — **for free**, via native form semantics and the Constraint Validation API. Client-side validation is a **UX affordance, never a security control**: the server must re-validate everything, because anyone can `curl` your endpoint.

**Say this in the interview**

> "I'd start from the platform: a real `<form>` element, proper `label`/`for` associations, `name` attributes, and native constraints like `required` and `type=email`. That gets me Enter-to-submit, autofill, and validation for free. Then I add `novalidate` — which is the trick people miss: it kills the browser's unstyleable bubbles but keeps the whole Constraint Validation API, so I still get `validity.valueMissing`, `checkValidity()` and `setCustomValidity()` while owning the visual design. For accessibility, each field gets `aria-invalid` and an `aria-describedby` error node with `role=alert` so it's announced, and on failed submit I move focus to the first invalid field. On timing, I validate on blur and only re-validate on input once a field is *already* invalid, so I'm not yelling at someone who's typed one character. And critically — client-side validation is purely UX. The server must re-validate everything, because `required` is one DevTools click away from being deleted."

### Rendering strategies (CSR/SSR/SSG/ISR)

**TL;DR**

The only real question is **where and when the HTML gets built**: in the browser at runtime (CSR), on the server per request (SSR), at build time (SSG), or at build time but refreshed lazily (ISR). Each choice trades **TTFB, freshness, and infra cost** against each other — there is no free option.

**Say this in the interview**

> "I don't pick one strategy for the whole app — I pick per route based on freshness and SEO. Static, rarely-changing content like marketing or docs is SSG or ISR so it's served straight from a CDN with the best possible TTFB. Content that's personalised and must be indexed is SSR, accepting the server cost and hydration latency. Pure app surfaces behind a login are CSR because SEO is irrelevant and it's the cheapest to run. The key trade-off I keep in mind is that SSR helps first paint but can hurt TTFB and adds a hydration gap where the page looks ready but isn't interactive — so I lean on streaming and, ideally, partial hydration or RSC to only ship JS for the interactive parts."

### Critical Rendering Path

**TL;DR**

The Critical Rendering Path is the sequence the browser runs to turn HTML + CSS + JS into pixels: **DOM + CSSOM → render tree → layout → paint → composite**. Optimising it means minimising the number, size, and order of the resources that *block the first paint*.

**Say this in the interview**

> "The critical rendering path is DOM plus CSSOM into a render tree, then layout, paint, composite. To optimise first paint I focus on the render-blocking resources: CSS is always render-blocking and synchronous JS blocks the parser, so I inline just the critical above-the-fold CSS, load the rest non-blocking, and `defer` scripts. I keep the number of critical requests and bytes small so the path is short in round trips. On the runtime side I avoid layout thrashing by batching DOM reads before writes, and I animate only `transform` and `opacity` so changes stay on the compositor and skip layout and paint. The subtle bit I always mention is that CSS can block the parser transitively — a script after a stylesheet waits for the CSSOM because it might read computed styles."

### Event Loop

**TL;DR**

JavaScript runs on one thread. The event loop is the rule that decides *what runs next*: it drains the call stack, then runs **all microtasks** (Promises, `queueMicrotask`), then renders, then takes **one macrotask** (timer, I/O, event) — and repeats. Understanding that order explains almost every async surprise.

**Say this in the interview**

> "JavaScript is single-threaded with one call stack, and the event loop decides what runs when. Each turn it runs the current task to completion, then drains the *entire* microtask queue — Promises, awaits, `queueMicrotask` — then does a render if needed, then takes exactly one macrotask like a `setTimeout` or an event. So a Promise callback always beats a zero-delay timer. The practical consequences I care about: a runaway microtask chain freezes paint because rendering never gets a turn, and any task over about 50ms hurts INP, so I chunk heavy work across macrotasks or push it to a Web Worker, which is the only real parallelism on the platform. `requestAnimationFrame` is the right queue for visual updates because it fires just before paint."

### SEO fundamentals

**TL;DR**

SEO for frontend engineers is three jobs: make the page **crawlable** (the bot can reach it), **renderable** (it can read the content without running your app for 10 seconds), and **understandable** (semantic HTML, metadata, structured data). Most SEO bugs are actually *rendering* and *routing* bugs.

**Say this in the interview**

> "I think of SEO in three layers I actually control as a frontend dev: crawlability, renderability, and understandability. Crawlability means real anchor tags with hrefs, a sitemap, and a robots.txt that permits the right paths. Renderability is the big one — I don't hide primary content behind pure client-side rendering, because Google renders JS on a deferred, best-effort queue and other crawlers barely do, so I serve real HTML via SSR or SSG. Understandability is semantic markup, a unique title and description per page, canonical tags to avoid duplicate-content splits, and JSON-LD structured data for rich results. And I remember robots.txt is permission to crawl, not a way to deindex — for that I need a `noindex` meta tag on a page that's still crawlable. Core Web Vitals also feed ranking, so performance is part of SEO."

### Progressive Web Apps (PWA)

**TL;DR**

A PWA is a normal website that adds three things: a **service worker** (a network proxy for offline/caching), a **web app manifest** (so it installs to the home screen), and **HTTPS** (mandatory). It's not a framework — it's a set of platform capabilities that make the web behave like an installed app.

**Say this in the interview**

> "A PWA is just a website plus a service worker, a manifest, and HTTPS. The service worker is the heart of it — a separate worker thread with no DOM access that acts as a programmable proxy in front of the network, so I can implement caching strategies: cache-first for immutable hashed assets, network-first for HTML and API data, stale-while-revalidate for things like avatars. The manifest makes it installable to the home screen. The lifecycle is the part I'm careful with: a new service worker waits until old tabs close before activating, and I have to version and prune caches on activate or a deploy won't reach returning users. I'm also mindful that a broken service worker sits in front of every request, so it can take the whole site down — it needs a kill switch."

### Progressive enhancement

**TL;DR**

Build in layers: **HTML that works alone**, then CSS to style it, then JS to enhance it. If any upper layer fails to load or run, the layer beneath still delivers the core task. It's the opposite of graceful degradation — you start from the floor, not the ceiling.

**Say this in the interview**

> "Progressive enhancement means building in layers: HTML that completes the core task on its own, CSS for presentation, and JS purely as an enhancement — so if the JS layer fails, and it's the most fragile layer, the user can still do the thing. Concretely, a search or checkout is a real `<form>` with an action that the browser can submit by itself; then I intercept the submit with `preventDefault` and a `fetch` for a smoother experience, but the server endpoint still exists. This is the opposite of graceful degradation, which starts from the full JS experience and retrofits fallbacks. The reason it still matters even when everyone has JS is the hydration gap — there's always a window where only the HTML baseline is live — and it doubles as an accessibility and SEO strategy because semantic HTML is what screen readers and crawlers get first."

### HTTPS & TLS

**TL;DR**

HTTPS is just HTTP inside a **TLS** tunnel. TLS gives you three things: **encryption** (nobody can read it), **integrity** (nobody can tamper with it), and **authentication** (you're really talking to the site you think). The handshake uses slow asymmetric crypto once to agree a fast symmetric key for the session.

**Say this in the interview**

> "HTTPS is HTTP wrapped in TLS, and TLS gives three guarantees people often shorten to just 'encryption' — it's encryption, integrity, and authentication. Authentication is the one candidates drop, and it's essential, because without verifying the certificate you'd have a perfectly secure channel to an attacker. Mechanically, the handshake uses expensive asymmetric crypto once, via ephemeral Diffie-Hellman, to derive a symmetric session key that's never sent on the wire — which also gives forward secrecy, so a later private-key leak can't decrypt past recorded traffic. Then all the actual data uses fast symmetric encryption. TLS 1.3 got this down to one round trip with zero-RTT resumption, so it's a performance win too. Two things I flag: the padlock only means encrypted-and-domain-verified, not trustworthy, and the hostname still leaks via SNI even though the path and body don't."

### CORS

**TL;DR**

CORS is a **browser**-enforced relaxation of the same-origin policy: the *server* uses response headers to opt specific origins into **reading** a cross-origin response. It protects the user's browser, not your API — a `curl` request ignores it entirely.

**Say this in the interview**

> "CORS is a browser-enforced relaxation of the same-origin policy. The same-origin policy lets me *send* a cross-origin request but hides the *response* from my JavaScript; CORS is the server using response headers to opt specific origins into reading that response. The nuance I'd stress is that CORS protects the user, not the server — the request usually still hits the backend, so it's not authorization and it's not a CSRF defense. Mechanically, non-simple requests like a JSON `PUT` trigger a preflight `OPTIONS` that the server has to answer with the allowed origin, methods, and headers, and I'd cache that with `Access-Control-Max-Age`. The classic footgun is combining credentialed requests with a wildcard origin — that's illegal, so you have to echo the exact origin and add `Allow-Credentials`. And when I see a CORS error in the console, I look at the server, not my fetch call."

### Caching (HTTP + browser)

**TL;DR**

There are two caches, not one. **Freshness** (`Cache-Control: max-age`) decides whether the browser can skip the network entirely; **validation** (`ETag`/`Last-Modified`) decides whether a revalidation round trip returns a cheap `304` or a full body. The whole game is: make static assets *fresh forever* with a content hash, and make HTML *always revalidate*.

**Say this in the interview**

> "I think in two layers: freshness and validation. Freshness — `Cache-Control: max-age` — lets the browser skip the network completely, so it's the big win. Validation — `ETag` or `Last-Modified` — only saves the download; you still pay a round trip for the `304`. So my default architecture is the two-bucket split: static assets get a content hash in the filename plus `max-age=31536000, immutable`, which means a deploy produces new URLs and there's nothing to invalidate; the HTML entry point gets `no-cache` so it always revalidates and picks up the new hashes. For semi-dynamic data I reach for `stale-while-revalidate` to serve instantly and refresh in the background. And I'm careful about the two classic traps — `no-cache` means revalidate not skip, and never mark authenticated responses `public`."

### Browser storage (cookies/localStorage/IndexedDB)

**TL;DR**

Pick by **access pattern, not by habit.** Cookies travel to the server on every request (auth). `localStorage` is a tiny **synchronous** key/value store that blocks the main thread (small prefs only). IndexedDB is the real database — **async**, large, structured — for anything you'd actually call "app data" or "offline".

**Say this in the interview**

> "I choose by access pattern. If the server needs it on every request — session, auth — it's a cookie, ideally `HttpOnly` so XSS can't read it. If it's a handful of small, non-sensitive preferences and I can tolerate a synchronous read, `localStorage` — but I'm clear-eyed that it's synchronous and blocks the main thread, it's string-only, and it caps around 5MB. Anything I'd actually call app data or offline data goes in IndexedDB, because it's async, transactional, indexed, and stores structured objects — I'll wrap it with `idb` because the raw API is brutal. The two things I never do: put tokens in `localStorage`, and treat any of it as durable — it's all evictable under quota pressure unless I explicitly request persistence, so it's a cache of the server's truth, not the truth."

### Cookies (attributes, SameSite)

**TL;DR**

A cookie is a string the browser re-sends on every matching request. The value is trivial; the **attributes are the entire security story**. `HttpOnly` blocks XSS theft, `Secure` blocks eavesdropping, and `SameSite` is your first-line CSRF defence by controlling whether the cookie rides along on *cross-site* requests.

**Say this in the interview**

> "The cookie value barely matters — the attributes are the security model. For a session cookie I set it server-side with `HttpOnly` so XSS can't steal it, `Secure` so it never crosses plain HTTP, and `SameSite` to control cross-site behaviour. `SameSite=Lax` is my default — the cookie still rides top-level GET navigations so inbound links stay logged in, but it's withheld from cross-site POSTs and fetches, which blocks the common CSRF pattern. If I need maximum protection I go `Strict`, accepting that users following an external link arrive logged out. For third-party contexts I need `SameSite=None`, which mandates `Secure`. And I'll use the `__Host-` prefix to pin the cookie to the exact host so a compromised subdomain can't overwrite it. `SameSite` is defence-in-depth, though — I still pair it with a CSRF token for anything state-changing."

### Web APIs (Intersection/Resize/Mutation Observer)

**TL;DR**

The three observers exist to kill three classic performance disasters: **scroll handlers** (→ IntersectionObserver), **resize handlers + `getBoundingClientRect` in a loop** (→ ResizeObserver), and **polling the DOM for changes** (→ MutationObserver). They're all async, batched, and — critically — run *without* forcing synchronous layout.

**Say this in the interview**

> "These three exist to replace three anti-patterns that all share the same root cause — doing measurement work on the main thread in a hot loop. IntersectionObserver replaces scroll handlers for visibility: instead of a `scroll` listener calling `getBoundingClientRect` every frame — which forces synchronous layout — I declare which elements I care about and the browser notifies me asynchronously using geometry it already has. That's what powers lazy-loading and impression tracking. ResizeObserver watches an element's *own* box, which `window.resize` never catches because that only fires on viewport change — so it's how I do container queries or responsive charts in JS. MutationObserver watches DOM I don't own, batching many changes into one microtask callback. The through-line is: stop polling, subscribe; and none of them force a synchronous layout, which is the actual performance win. I always disconnect them on teardown to avoid leaks."

### Accessibility basics

**TL;DR**

Accessibility is not a layer you add with ARIA; it's a **tree you either keep or destroy**. Semantic HTML gives you a correct accessibility tree for free — ARIA only *patches* that tree, and the first rule of ARIA is don't use ARIA.

**Say this in the interview**

> "I think about the accessibility tree as a sibling of the render tree, not an add-on. Semantic HTML populates it correctly for free — a `<button>` isn't a styled div, it's a bundle of role, focusability, Enter and Space handling, disabled semantics and forced-colors support, and if I use a div I'm re-implementing all of it and I'll miss Space. So my order of operations is: native element first, then ARIA only for things HTML genuinely can't express — custom widgets, live regions, relationships like `aria-describedby`. The key thing about ARIA is that it changes what's announced but adds zero behaviour, so bad ARIA is worse than none. Beyond markup, the two things I actively manage are focus — move it into dialogs, restore it on close, never use positive tabindex — and announcements via a live region that already exists in the DOM. And I treat automated tooling as a floor: axe catches maybe a third of it, so I keyboard-test every flow."

### Performance basics (Core Web Vitals)

**TL;DR**

Core Web Vitals are Google's three user-centric metrics — **LCP** (loading), **INP** (responsiveness), **CLS** (stability) — each measured at the **75th percentile of real users**, not on your fast laptop. They matter because they're a search ranking signal *and* a proxy for whether the page actually feels fast.

**Say this in the interview**

> "Core Web Vitals are three field metrics at the 75th percentile: LCP for loading — when the biggest element paints, target under 2.5 seconds; INP for responsiveness — worst-case interaction latency, under 200 milliseconds; and CLS for visual stability, under 0.1. The key nuance is that Google ranks on *field* data from real Chrome users, not your Lighthouse lab score — so I treat Lighthouse as a debugging tool and RUM as the source of truth. In 2024 INP replaced FID, which matters because INP covers every interaction and includes render time, so it exposes main-thread jank that FID missed. My go-to fixes: preload and set `fetchpriority` on the LCP image, always set width/height to kill layout shift, and break up long tasks — yield to the main thread or move work to a worker — to protect INP."

### Security basics (XSS/CSRF overview)

**TL;DR**

**XSS** is the attacker running *their* JavaScript in *your* origin (a confidentiality/integrity break); **CSRF** is the attacker making the *victim's browser* send an authenticated request they didn't intend (an authority break). Different bugs, different fixes: XSS → output encoding + CSP; CSRF → `SameSite` cookies + tokens.

**Say this in the interview**

> "XSS and CSRF both abuse browser trust but at different layers. XSS is code injection — untrusted data reaches an HTML or JS parsing context and executes in my origin; I defend by using non-executing sinks like `textContent` or framework escaping, sanitizing with DOMPurify only when I must render user HTML, and layering a strict nonce-based CSP so injected scripts are inert anyway. CSRF is the browser sending my session cookie on a request the user didn't intend, because cookies are ambient authority; I defend with `SameSite=Lax` cookies plus a CSRF token the attacker's cross-site page can't read. The key relationship I'd flag: XSS is the more severe bug because it defeats CSRF defenses outright — a script in my origin can just read the token — so `HttpOnly` on the session cookie limits the blast radius even if I get popped."

### Internationalization (i18n) basics

**TL;DR**

i18n is not "swap the strings" — it's designing so that locale (language, plurals, number/date format, currency, text direction, collation) is *data* you pass in, never something you hardcode. The browser ships a whole formatting engine, `Intl`, so you almost never format these things by hand.

**Say this in the interview**

> "I separate internationalization — the engineering to make the app locale-agnostic — from localization, which is the actual translations. The key mental shift is that a locale is a BCP-47 tag bundling language, region, and conventions, so `en-US` and `en-GB` are different locales even though they share a language. In code I never hardcode formatting or concatenate translated fragments: number and date formatting go through the built-in `Intl` APIs — `NumberFormat`, `DateTimeFormat`, `RelativeTimeFormat`, `Collator` — and messages are whole sentences with named placeholders using ICU MessageFormat, so plurals are driven by `Intl.PluralRules` and CLDR categories rather than a `count === 1` check, which is wrong in most languages. I also treat direction as layout: `dir="rtl"` plus CSS logical properties so RTL locales mirror for free. Two gotchas I watch for: `toLocaleString` defaulting to the runtime locale and causing SSR hydration mismatches, and `Intl` constructors being expensive enough to need memoizing."
