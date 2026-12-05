# Next.js — Medium

### App Router fundamentals

**TL;DR**

The App Router is a **file-system router built on React Server Components**: folders are URL segments, special files (`page`, `layout`, `loading`, `error`) are the contract, and *everything renders on the server by default* until you opt a subtree into the client with `'use client'`.

**Say this in the interview**

> "The App Router is a file-system router built on React Server Components. Folders are URL segments and special files — `page`, `layout`, `loading`, `error` — are the contract. The big shift is that everything is a Server Component by default, so I fetch data directly in the component with `async/await`, secrets stay on the server, and most of the tree ships no JavaScript. I only add `'use client'` at the leaves that need interactivity. Navigation is client-side and prefetched, but it's fetching an RSC payload, not re-downloading the page — and layouts persist across navigation, which keeps shared shell mounted. The main gotcha I watch for is putting per-route data in a layout, because layouts don't re-run when you move between their children."

### Layouts & nested routing

**TL;DR**

Layouts are **shared shells that wrap segments and persist across navigation**; nested folders compose into a tree of nested layouts, so moving between sibling routes re-renders only the `page`, keeping every enclosing layout mounted with its state and scroll intact.

**Say this in the interview**

> "Layouts are shared shells that wrap a segment and everything below it, and they compose from the root down. The defining behaviour is that they persist across navigation — when I move between sibling pages, only the innermost page re-renders while every enclosing layout stays mounted, keeping its state and scroll. That's what makes navigation feel app-like. The corollary is that layouts are the wrong place for per-route data, because they don't re-run between children — that's the classic stale-data bug. When I actually want a reset per navigation — an enter animation or a fresh error boundary — I use `template` instead of `layout`. And I use route groups in parentheses to apply a layout to a subset of routes or organise files without adding a URL segment."

### Dynamic & catch-all routes

**TL;DR**

Bracket folders turn URL segments into params: `[id]` matches **one** segment, `[...slug]` matches **one or more**, and `[[...slug]]` matches **zero or more**; you enumerate which values to pre-build with `generateStaticParams`, and unlisted ones fall back to on-demand rendering.

**Say this in the interview**

> "Bracket folders capture URL segments as params, and the number of brackets is a quantifier: `[id]` is exactly one segment, `[...slug]` is one or more, and `[[...slug]]` is zero or more. The key distinction is that a plain catch-all doesn't match the parent path but an optional catch-all does — that's why the double-bracket form exists, so `/docs` and `/docs/a/b` hit the same page. I decide what to pre-render with `generateStaticParams`; anything not listed is server-rendered on first request and cached, unless I set `dynamicParams = false` to make the list a strict allowlist. Two things I'm careful about: params are strings, and in Next 15 `params` is a Promise so I have to await it."

### Loading & error UI

**TL;DR**

`loading.tsx` and `error.tsx` are **file-based Suspense and error boundaries** for a route segment: Next automatically wraps your `page` so a slow segment streams a fallback and a thrown error is caught *without taking down the surrounding layout*.

**Say this in the interview**

> "`loading.tsx` and `error.tsx` are file-based Suspense and error boundaries that Next wraps around a route's page. The important structural detail is that the boundary sits inside the layout but around the page — so when the page suspends or throws, the surrounding shell stays visible and interactive, and only the content area swaps to a skeleton or an error UI. `loading.tsx` works because the router streams: it sends the shell and fallback first, then streams the real content in. `error.tsx` has to be a client component, it gets `error` and `reset` props, and it catches errors from its children — not from its own sibling layout, which is a common misunderstanding. For finer control I drop inline `<Suspense>` boundaries around individual slow widgets so the fast parts of the page don't wait on the slow ones."

### Route handlers (API)

**TL;DR**

`route.ts` files define API endpoints using the **Web `Request`/`Response`** standard (not Node's `req`/`res`): export a function named after the HTTP method (`GET`, `POST`…), return a `Response`, and it's served at that segment's path — the App Router replacement for `pages/api`.

**Say this in the interview**

> "Route handlers are the App Router's API layer — a `route.ts` file exporting functions named after HTTP methods, built on the Web `Request`/`Response` standard rather than Node's `req`/`res`. A segment is either a page or a route handler, not both. I reach for them when the caller *isn't* my own React app — webhooks, mobile clients, public APIs — because for my own app's mutations, Server Actions are less code and give progressive enhancement, and for reading data into my own pages I just fetch directly in the Server Component. Two currency details I'd flag: in Next 15, `GET` handlers are dynamic by default — the opposite of Next 14 — so I use `dynamic = 'force-static'` to cache one, and `params` is now async."

### Data fetching patterns

**TL;DR**

In the App Router you fetch **in the Server Component with `async/await`** — no `useEffect`, no client waterfall — and the two decisions that matter are *where* (server by default, client only when you must) and *how to parallelise* so independent requests don't wait on each other.

**Say this in the interview**

> "In the App Router I fetch in the Server Component with `async/await` — data goes straight into the render, no `useEffect`, no client waterfall, and secrets stay on the server. The thing I actively watch for is the accidental waterfall: because awaiting inline is so easy, independent requests get serialised. So I use `Promise.all` for independent data, or I don't await at the top at all and wrap the slow part in `<Suspense>` so the fast parts stream first. React dedupes identical `fetch` calls per request automatically, and for a DB or SDK call I wrap it in React's `cache()` to get the same dedupe. Client fetching with something like React Query I reserve for genuinely interaction-driven data. One currency note: in Next 15 `fetch` isn't cached by default anymore, so I opt in explicitly."

### Server Actions & mutations

**TL;DR**

A Server Action is an `async` function marked `'use server'` that runs **only on the server** but is callable directly from client code — Next compiles it into a **public POST endpoint** with a stable ID. It's the mutation half of RSC: forms that work without JS, and no hand-written API route.

**Say this in the interview**

> "A Server Action is an async function marked `'use server'` that runs only on the server but I can call straight from client code — Next compiles it into a POST endpoint with a stable ID and handles the transport. Bound to a form's `action` prop it gives progressive enhancement, so the mutation works before JS hydrates. The thing I never forget: that endpoint is *public*. The directive isn't an auth boundary, so I authenticate and validate inside every action exactly like a raw route — session check first, then parse the FormData with Zod, then write. Next gives me CSRF protection via the Origin check and encrypts closed-over variables, but authorization is on me. After the write I call `revalidateTag` to purge the cache the reader uses, and for pending and error state I use `useActionState` plus `useFormStatus` instead of a `useEffect`."

### ISR (Incremental Static Regeneration)

**TL;DR**

ISR lets a **statically generated** page refresh itself in the background *after* deploy, without a rebuild. You serve the cached HTML instantly (stale-while-revalidate), and the *next* visitor after the window expires triggers a silent regeneration. In the App Router it's not a separate feature — it's the **Full Route Cache** with a `revalidate` timer plus on-demand `revalidateTag`/`revalidatePath`.

**Say this in the interview**

> "ISR is stale-while-revalidate for entire pages. I statically generate the route, serve the cached HTML at CDN speed, and after a revalidation window the next request still gets the stale copy instantly while Next regenerates in the background — so no user ever waits on a rebuild. In the App Router it's just the Full Route Cache with a `revalidate` timer. I set the window with `export const revalidate` or per-fetch, and `generateStaticParams` picks which paths build ahead of time; the rest render on first hit and cache. But my default for correctness is on-demand: I fire `revalidateTag` or `revalidatePath` from the mutation, so the page is fresh the instant data changes instead of on a timer. The thing I watch for is accidentally going dynamic — one `cookies()` call opts the whole route out of the cache."

### Middleware

**TL;DR**

Middleware is **one function that runs before the cache**, on every matched request, with no database and no Node APIs — which makes it the right place for redirects, rewrites and header stamping, and the *wrong* place for your actual authorization logic.

**Say this in the interview**

> "Middleware is a single root-level function that runs before the cache on every matched request, in the Edge runtime — so no database, no Node built-ins, and a few milliseconds of budget. That position makes it perfect for redirects, rewrites and header stamping, because I can bounce a logged-out user off a *static* page without forcing that page to render dynamically. But I'm deliberate about scope: I treat it as an optimistic UX check — is there a session cookie, does the JWT verify — and I re-authorize properly in the Server Component or Server Action that actually touches data. Middleware isn't a security boundary; CVE-2025-29927 proved that when a spoofed header let people skip it entirely. And I always write a tight matcher, otherwise it fires on every static chunk and taxes the whole site."

### Metadata & SEO

**TL;DR**

In the App Router you never touch `<head>` directly: you `export const metadata` (static) or `export async function generateMetadata()` (dynamic), and Next dedupes, merges down the layout tree, and streams the tags. The senior insight is that `generateMetadata`'s `fetch` calls are **deduped with the page's own fetches**, so pulling the title from your CMS costs zero extra requests.

**Say this in the interview**

> "In the App Router I don't render head tags — I export metadata. Static values go in `export const metadata`; anything data-driven goes in `generateMetadata`, which gets the route params and whose fetches are deduped with the page's own fetches, so pulling the title and OG image from the CMS is free. Layouts set a `title.template` like `%s · Acme` and define shared OG defaults; leaf pages override per key with a shallow merge. I set `metadataBase` so canonical and OG URLs resolve to absolute, add `alternates.canonical` to kill duplicate-content issues, and use file conventions — `sitemap.ts`, `robots.ts`, and `opengraph-image.tsx` with `ImageResponse` for per-page social cards. JSON-LD I render as a script in the body, since structured data isn't part of the Metadata API. And because Next flushes the head before streaming the body, none of this is stuck behind a Suspense boundary for crawlers."

### Image optimization

**TL;DR**

`next/image` isn't "a fancy `<img>"` — it's an on-demand image CDN plus a layout contract. It reserves space to kill CLS, serves the right size per device via `srcset`, transcodes to AVIF/WebP on the fly, and lazy-loads by default. The one rule that makes or breaks it: **you must tell it the aspect ratio** (via `width`/`height`, `fill`, or a static import) or you lose the layout-stability win.

**Say this in the interview**

> "`next/image` is really an on-demand image CDN with a layout contract. It solves three things at once: it reserves the box from the aspect ratio so there's no CLS, it emits a `srcset` so a phone doesn't download a desktop-sized file, and it transcodes to AVIF or WebP based on the `Accept` header. The two props I never skip: `sizes`, because without it a responsive or `fill` image assumes `100vw` and silently overserves the biggest candidate everywhere; and `priority` on exactly the LCP image to preload it and opt it out of lazy-loading. I prefer static imports so dimensions and the blur placeholder come for free. If the team already runs Cloudinary, I wire a custom loader so Next still owns lazy-loading and layout while their CDN does the resizing — you don't want to pay for two optimizers. And remote hosts have to be allow-listed in `remotePatterns`, which is really an SSRF guard."
