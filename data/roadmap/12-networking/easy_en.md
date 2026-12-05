# Networking — Easy

### HTTP methods, status codes, headers

**TL;DR**

An HTTP request is a **method** (the verb — what you want done), a **status code** (the server's one-line verdict), and **headers** (the metadata that decides caching, auth, content type and CORS). The senior skill is knowing the *contracts* these carry — idempotency, safety, and which status the client is allowed to retry.

**Say this in the interview**

> "An HTTP exchange is a method, a status code, and headers, and the thing I actually reason about is the *contract* each carries. Methods have three properties — safe, idempotent, cacheable — and the whole infrastructure trusts them: a CDN replays `GET`s, a retry library re-fires a `PUT`. `POST` is neither safe nor idempotent, which is exactly why double-submitted checkouts double-charge and why we add idempotency keys. On status codes, the distinctions I watch for are 401 versus 403 — unauthenticated versus forbidden — and that `fetch` doesn't throw on 4xx or 5xx, so I always check `res.ok`. Headers are where the real behaviour lives: `Content-Type` and `Accept` drive content negotiation, `Cache-Control` and `ETag` drive caching, and the `Origin`/`Access-Control` family is browser-enforced CORS."

### DNS

**TL;DR**

DNS is the internet's phone book: it turns `example.com` into an IP address through a hierarchy of caches and authoritative servers. It happens *before* the first byte of your request, it's cached aggressively at many layers, and a stale or slow lookup is a latency and outage source that front-end perf work routinely forgets.

**Say this in the interview**

> "DNS resolves a hostname to an IP through a cached hierarchy — root, then TLD, then the authoritative server — but in practice almost every lookup is served from a cache: the OS, then the recursive resolver, each honouring the record's TTL. The full walk only happens on a cold miss. The thing I care about as a front-end engineer is that resolution is a serial prerequisite — DNS, then TCP, then TLS, then the request — so a cold lookup to a third-party origin is pure latency before anything starts, which is why I use `preconnect` for origins I'm certain about and `dns-prefetch` liberally for the rest. On operations, the detail people get wrong is 'DNS propagation' — nothing propagates; old answers just expire on their TTL, so I lower the TTL before a planned migration and raise it after."

### Fetch, XHR & request cancellation

**TL;DR**

`fetch` is the modern Promise-based HTTP API; XHR is its event-based predecessor. The single most important thing to master is **cancellation** via `AbortController` — because a search box, a route change, or a stale request that resolves *after* a newer one will silently corrupt your UI if you don't abort it.

**Say this in the interview**

> "The two things I lead with on `fetch`: it only rejects on network failures, not on 4xx or 5xx, so I always check `res.ok`; and it has no built-in cancel or timeout, so I wire in an `AbortController`. Cancellation isn't a nicety — it fixes a real correctness bug. In a search box, three keystrokes fire three requests that can resolve out of order, so a stale response overwrites a fresh one. By aborting the previous request before firing the next, 'last wins' means last *requested*, not last *arrived*. I abort on unmount and route change too, otherwise a late response updates a component that's gone. The one time I'd still use XHR or Axios is upload progress, which `fetch` has no event for. And I'm careful that aborting only stops the client from waiting — the server may already have processed a non-idempotent request, so I never treat an abort as a rollback."

### Compression (gzip/brotli)

**TL;DR**

Text compresses ~70–90%, so gzip/brotli are the cheapest big win on the wire. The client advertises support with `Accept-Encoding`; the server picks and marks it with `Content-Encoding`. Rule of thumb: **Brotli (static, max level) for build-time assets, gzip or low-level Brotli for dynamic responses, and never compress already-compressed formats.**

**Say this in the interview**

> "Compression is the cheapest large win on the wire because text is hugely redundant — HTML, JS, JSON compress 70–90%. The client sends `Accept-Encoding`, the server picks and responds with `Content-Encoding`, and I always add `Vary: Accept-Encoding` so caches don't cross the streams. My rule is to match algorithm and level to whether the work is amortized: static build assets get Brotli at level 11, precompressed once at deploy and served forever, because Brotli beats gzip by 15–25% on text and has a web dictionary that helps small files. Dynamic per-request responses can't afford level 11, so I use gzip around level 6 or Brotli at a low level like 4–5. And I never compress already-compressed formats — JPEGs, WOFF2, video gain nothing and cost CPU, so I scope the MIME types and set a minimum size around 1KB. The one security note is BREACH: don't compress responses that mix a secret token with reflected user input."
