# Networking — Medium

### HTTP/1.1 vs HTTP/2

**TL;DR**

HTTP/1.1 sends one request at a time per connection, so browsers open ~6 sockets and you hand-optimise around **head-of-line blocking** (bundling, spriting, domain sharding). HTTP/2 **multiplexes** many streams over **one** connection with binary framing and header compression — which retires most of those hacks, but does *not* fix HOL blocking at the TCP layer (that's HTTP/3's job).

**Say this in the interview**

> "HTTP/1.1's core limit is one outstanding request per connection with in-order responses, so a slow response blocks the queue — head-of-line blocking. Browsers dodged it by opening about six connections per origin, and all the old front-end tricks — bundling, sprites, domain sharding — existed to work around it. HTTP/2 keeps the exact same semantics but changes the wire: binary framing lets it multiplex many independent streams over a single connection, plus HPACK header compression and stream prioritisation. So most of those hacks become unnecessary or actively harmful — sharding defeats multiplexing. The nuance I'd flag: HTTP/2 removes HOL blocking at the HTTP layer but *not* at TCP — every stream shares one TCP connection, so a single lost packet stalls all of them. That residual TCP head-of-line blocking is precisely what HTTP/3 over QUIC was built to fix."

### TLS / handshake

**TL;DR**

TLS turns a raw TCP pipe into an authenticated, encrypted channel. The handshake does three jobs at once: **agree on a cipher**, **prove the server's identity** with a certificate chain, and **derive a shared symmetric key** without ever sending it. TLS 1.3 does it in **one round trip** (0-RTT on resume) using ephemeral keys, so past traffic stays safe even if the server's private key later leaks.

**Say this in the interview**

> "The TLS handshake does three things before any HTTP flows: negotiate a cipher, authenticate the server via its certificate chain up to a trusted root CA, and establish a shared symmetric key. The key point is that the symmetric key is never sent — both sides run Diffie-Hellman and derive the same secret independently, using the certificate only to prove the server actually owns its key so you're not exchanging with a man in the middle. TLS 1.3 does this in one round trip, and zero on resumption, and it mandates ephemeral keys, which gives forward secrecy: even if the server's private key leaks later, past captured traffic stays safe because those session keys were thrown away. The trade-off with 0-RTT resumption is that early data is replayable, so I'd only allow idempotent requests over it. Operationally, the thing that actually breaks in production is certificate expiry and missing intermediates, so I automate renewal."

### REST API design

**TL;DR**

REST models your domain as **resources** (nouns) addressed by URLs, manipulated with HTTP **methods** (verbs), leaning on HTTP's built-in semantics for caching, status, and idempotency. Good REST is boring and predictable; the design skill is picking resource boundaries, using status codes honestly, and knowing when REST's chattiness means you've outgrown it.

**Say this in the interview**

> "REST maps a domain onto HTTP: resources are nouns addressed by URLs, and HTTP methods are the verbs, so instead of `POST /createOrder` I have `/orders` with GET, POST, PUT, PATCH, DELETE carrying the intent. The payoff is uniformity — the whole caching and proxy ecosystem already understands these semantics, and a `GET` is cacheable precisely because REST promises it's safe. I keep it stateless with a token per request, use status codes honestly rather than 200-with-an-error-body, and push filtering, sorting, pagination, and versioning into query params and headers instead of inventing endpoints. Because `POST` isn't idempotent, I accept an idempotency key so retried creates don't double-charge. The honest weakness is chattiness: one screen often needs many resources, causing request waterfalls, and fixed shapes over-fetch on mobile — that's the point where I'd reach for a BFF or GraphQL."

### GraphQL

**TL;DR**

GraphQL is a **query language over a single endpoint** where the *client* specifies exactly the fields it wants, in one round trip, against a strongly-typed schema. It cures REST's over-fetching and request waterfalls — and hands you a new bill: caching is hard, and a naive resolver graph is an **N+1 query** and a DoS vector.

**Say this in the interview**

> "GraphQL inverts REST's control: instead of many fixed-shape endpoints, there's one endpoint and the client sends a query describing exactly the fields it wants, walking the data graph in a single round trip. That directly fixes REST's over-fetching and waterfall problems, and the typed schema gives you introspection and great codegen. But it's not free. The classic trap is N+1: the executor calls resolvers per field per item, so fetching each user's company fires one query per user — you fix it with DataLoader, which batches those loads within a tick into a single `IN` query and caches per request. Two more things I always flag: caching is a real downgrade because every call is an opaque POST that returns 200 even on errors, so HTTP caching doesn't apply and you rebuild it as a normalised client cache; and because clients compose queries, you need depth and complexity limits or a nested query becomes a DoS. I reach for GraphQL when clients are diverse and data is graph-shaped, and stick with REST for simple CRUD."

### Pagination (cursor vs offset)

**TL;DR**

Offset pagination (`?page=3`) is easy and lets you jump to any page, but it's **slow at depth** and **skips/duplicates rows** when the data shifts under you. Cursor pagination (`?after=<opaque_token>`) is stable and O(1)-fast at any depth, at the cost of no random page access. For infinite scroll on live data, cursors are the correct answer — full stop.

**Say this in the interview**

> "Offset pagination skips N and takes M — it's simple and supports jumping to any page, but it has two problems at scale. It's O(offset): the database generates and discards every skipped row, so deep pages get slow. And it's unstable — if a row is inserted while you're paging, every later page shifts and you get duplicates; a deletion makes you skip rows. Cursor pagination fixes both: instead of a position, you pass an opaque token pointing at the last row's sort key, and the query seeks straight to that boundary via the index — `WHERE (created_at, id) < (...)` — so it's the same speed at any depth and stable under concurrent writes. The subtle detail is the tiebreaker: if you sort by a non-unique column like `created_at`, the cursor must also include the primary key, or rows sharing a timestamp get dropped at the page boundary. The price is no random page access and expensive total counts, so I use offset for small admin tables and cursors for anything that's a feed, infinite scroll, or large."

### Server-Sent Events (SSE)

**TL;DR**

SSE is a **one-way, UTF-8-text stream** over a single HTTP response the server never closes. The browser's built-in `EventSource` parses the wire format, **auto-reconnects**, and **resumes from the last event ID** for you. Reach for it when the server does the talking and the client mostly listens.

**Say this in the interview**

> "SSE is just a long-lived HTTP response with `Content-Type: text/event-stream` — the server keeps writing tiny `data:` frames and the connection stays open. What makes it worth choosing over rolling my own WebSocket is the native `EventSource` client: it auto-reconnects on drop and re-sends a `Last-Event-ID` header, so if the server replays from that ID I get gap-free delivery across network blips with basically no client code. The constraints are that it's server-to-client only and text-only, so it's perfect for notifications, live feeds, and progress streams, but wrong for chat or gaming. Two things I always check in production: that we're on HTTP/2 so I'm not burning the six-connection-per-origin budget, and that the proxy isn't buffering the stream — plus a periodic heartbeat comment to keep intermediaries from closing an idle connection."

### Polling vs long-polling vs push

**TL;DR**

Three ways to learn about server-side changes: **short-poll** (ask on a timer — simple, laggy, wasteful), **long-poll** (ask and let the server *hold* the request until it has news — near-real-time over plain HTTP), and **push** (the server keeps a connection and speaks first — WebSocket/SSE). The real decision is *latency budget vs infrastructure cost*, not "which is newest".

**Say this in the interview**

> "I pick based on latency budget versus operational cost. Short-polling is a timer around fetch — dead simple and proxy-proof, but latency is half the interval and you pay for every request even when nothing changed, so it's for 'eventually' data. Long-polling gets me near-real-time over plain HTTP: the client asks, the server holds the request open until it has news or times out, then the client immediately re-asks. The subtlety is a cursor or `since` token so the tiny gap between responding and re-requesting doesn't drop events. Push — WebSocket or SSE — is one persistent connection with the lowest per-message cost, which I want for chat or tickers, but I'm now on the hook for reconnect logic and sticky routing. My default: SSE or long-poll for server-to-client notifications, WebSocket only when the client is also a chatty low-latency sender."

### HTTP caching (Cache-Control, ETag)

**TL;DR**

HTTP caching has two independent gears: **freshness** (`Cache-Control: max-age` — how long a response is served *without asking the server*) and **validation** (`ETag`/`Last-Modified` — a cheap `304 Not Modified` check *when* it's stale). Master the combo of **immutable hashed assets** for statics and **`no-cache` + `ETag`** for HTML/APIs, and you've solved 90% of web caching.

**Say this in the interview**

> "I think of HTTP caching as two independent levers. Freshness — `Cache-Control: max-age` — decides whether the browser hits the network at all; while fresh it serves from disk with zero requests. Validation — `ETag` with `If-None-Match` — decides how cheap it is to check when it's stale, giving me a tiny `304` instead of a full re-download. My default architecture is two-tier: content-hashed static assets get `max-age=31536000, immutable` because the filename is the version, so a deploy is a new URL and I never revalidate; HTML and API responses get `no-cache` plus a strong `ETag`, so they always revalidate but cost nothing when unchanged. The trap I'm careful about is that `no-cache` means 'store but always revalidate,' not 'don't store' — and that you can never invalidate a long `max-age` you've already shipped on a stable URL, which is exactly why hashed filenames exist."

### CDN & edge caching

**TL;DR**

A CDN is a fleet of caches placed physically **close to users**; requests hit the nearest edge (via anycast), get served in single-digit milliseconds on a hit, and only "miss" back to your origin occasionally. It cuts latency, offloads your origin, and absorbs traffic spikes — but only if you get **cache keys and invalidation** right.

**Say this in the interview**

> "A CDN is a shared HTTP cache the provider runs for me, spread across edge PoPs close to users, with anycast routing each request to the nearest one — so a hit is single-digit milliseconds and origin only sees the occasional miss. It obeys the same `Cache-Control` semantics as the browser, with `s-maxage` as the shared-cache TTL. The two things I focus on are cache keys and invalidation. Cache keys decide correctness and hit rate: I strip tracking params like `utm_*` so campaign links don't shatter the cache into millions of entries, and I make sure per-user responses are `private`/`no-store` so a session cookie never gets served to the next visitor. For invalidation I strongly prefer versioned, content-hashed URLs over active purges, because a new URL is instant and global while a purge is eventually consistent across PoPs. For dynamic content I lean on `stale-while-revalidate` and edge compute to personalize without a full origin round-trip."

### Load balancing (client view)

**TL;DR**

A load balancer is the single public address that fans requests out across many backend servers. As a frontend engineer you rarely configure one, but you must design *as if any request can hit any server*: **assume no server-side memory of you** (or explicitly ask for stickiness), and know why sticky sessions quietly break WebSockets and deploys.

**Say this in the interview**

> "From the frontend I never touch the load balancer config, but I design as if every request can hit a different backend — because it can. The LB is one public address fanning requests across interchangeable servers, using round-robin or least-connections, and pulling unhealthy servers via health checks. The rule that falls out of that is statelessness: I never assume a server remembers me between requests, so session state, chunked uploads, and caches live in shared storage like Redis or the token itself, not a server's local memory. The one place this gets subtle is real-time: a WebSocket physically lives on one server, so the LB needs sticky sessions for it — but stickiness means a deploy that drains that server disconnects those clients, so the client must own reconnection with jittered backoff and resume from a cursor. I'd also flag reading `X-Forwarded-For` for the real client IP, since behind the LB everything otherwise looks like it comes from one address."

### Rate limiting & retries/backoff

**TL;DR**

When a request fails or gets throttled, **retry — but politely**: only retry *retryable* failures, back off **exponentially**, add **jitter** so clients don't resynchronize into a stampede, honour `Retry-After`, and **cap** attempts. A naive `retry 3 times immediately` loop turns a hiccup into a self-inflicted outage.

**Say this in the interview**

> "My rule is retry, but politely. First, only retry retryable failures — 5xx, timeouts, and 429 — never a 4xx that'll fail identically forever, and never a non-idempotent POST unless it carries an idempotency key, because a timeout doesn't tell me whether the write actually landed. Then I back off exponentially so the server gets room to recover, and critically I add full jitter — a random delay up to the exponential ceiling — because without it every client that failed at the same instant retries at the same instant and you get synchronized waves that keep the service down. That's straight out of the AWS backoff-and-jitter work. I honour `Retry-After` when the server sends it, cap both the delay and the attempt count, and pair retries with a circuit breaker so I stop hammering a dependency that's clearly dead. On the flip side, servers rate-limit with a token bucket and return 429, and a good client paces itself off the `RateLimit-Remaining` headers before it ever hits the wall."

### Idempotency & request dedupe

**TL;DR**

An operation is **idempotent** if doing it twice equals doing it once. Networks make duplicates inevitable (a timeout doesn't tell you whether the write landed), so for unsafe writes you send an **idempotency key** — a client-generated unique ID the server remembers, so a retried `POST` returns the *original* result instead of charging the card twice.

**Say this in the interview**

> "Idempotency matters because a failed response isn't a failed request — if `POST /charge` times out, the charge may have gone through and I just lost the reply, so a blind retry double-charges. The fix is an idempotency key: the client generates a unique ID once per logical action, before the first attempt, and reuses it on every retry. The server records key-to-result, so the first request executes and every duplicate replays the stored response instead of re-running the side effect. The details I'd call out are: generate the key per action, not per HTTP attempt, or you defeat the whole thing; lock the key so two concurrent retries don't both slip through and execute; and keep the record for long enough — Stripe keeps them 24 hours. Where I can, I prefer to make the operation naturally idempotent by `PUT`-ing to a client-generated resource ID, so the resource ID *is* the dedupe key. And I'll add client-side promise coalescing to kill double-click duplicates, but that's a UX nicety — real safety has to be enforced server-side."
