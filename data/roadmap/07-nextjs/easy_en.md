# Next.js — Easy

### Pages Router (legacy)

**TL;DR**

The Pages Router renders **one component per file** and decides rendering strategy through **data-fetching functions** (`getStaticProps`, `getServerSideProps`, `getStaticPaths`) that run only on the server; it's stable, still supported, and worth knowing because most production Next.js in the wild still runs on it.

**Say this in the interview**

> "The Pages Router is the original file-system router: one component per file in `pages/`, and you pick the rendering strategy by which data function you export. `getStaticProps` is build-time static, add `revalidate` and it becomes ISR, `getServerSideProps` is per-request SSR, and `getStaticPaths` enumerates dynamic routes for SSG. Those functions run only on the server and are stripped from the client bundle, so they're safe for secrets and DB queries. The trade-off versus the App Router is that the whole page hydrates on the client — there's no per-component server/client boundary and nothing streams. It's still fully supported and it's what most production Next runs on, so I know it, but for new projects with real server data I'd default to the App Router."

### Font optimization

**TL;DR**

`next/font` does two things a `<link>` to Google Fonts can't: it **self-hosts the font files at build time** (zero requests to a third-party origin, no privacy/consent problem) and it **auto-generates a metric-matched fallback** so text doesn't reflow when the web font swaps in — eliminating font-driven CLS. It's a build-time optimizer, not a runtime loader.

**Say this in the interview**

> "`next/font` does the two things a plain Google Fonts `<link>` can't. First, it self-hosts the font at build time, so production makes zero requests to a third-party font origin — which is both a performance win, one fewer handshake and no render-blocking request, and the GDPR fix in the EU. Second, and this is the part people miss, it generates a metric-matched fallback `@font-face` using `size-adjust` and ascent/descent overrides so the fallback font takes up exactly the same space as the real one. That's what actually kills font CLS — `display: swap` alone still reflows because the fallback has different metrics. I always set `subsets` to ship only the glyphs I need, prefer a variable font so one file covers every weight, and expose it as a CSS variable so Tailwind can reference it. If the design allows a system font stack, I use that and skip web fonts entirely."
