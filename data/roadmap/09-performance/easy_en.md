# Performance — Easy

### FCP & FID (legacy)

**TL;DR**

**FCP** (First Contentful Paint) times the first bit of DOM content painted — text, image, or SVG — and is a live, useful **loading** metric (good ≤ 1.8 s). **FID** (First Input Delay) measured only the *delay* before the first interaction's handler could run — and was **retired as a Core Web Vital in March 2024, replaced by INP** because it measured the wrong half of responsiveness.

**Say this in the interview**

> "FCP and FID are the two legacy 'first' metrics. FCP — first contentful paint — is still useful: it's when the first text or image hits the screen, so it isolates render-blocking resources like CSS and blocking scripts, and I aim for under 1.8 seconds by inlining critical CSS and deferring JS. FID is the interesting story: it measured *first input delay*, but only the delay before the handler could start — not the handler's own work or the repaint. That meant it measured the easy part and most sites trivially passed it, so it didn't discriminate. Google replaced it with INP in March 2024, which measures the full latency of every interaction, not just the queueing delay of the first one. So if I'm asked about FID today, I'd flag that it's deprecated and pivot to INP."

### Compression (gzip/brotli)

**TL;DR**

Text compression is the single highest-leverage byte reduction on the web: Brotli typically beats gzip by 15–25% on JS/CSS/HTML, and the real skill is knowing to compress **once at build time** at max level for static files, but at a **low, fast level on the fly** for dynamic responses — because compressing every request at level 11 will melt your server.

**Say this in the interview**

> "Text compression is usually the biggest single byte win — 60–80% off JS, CSS, and HTML. Brotli beats gzip by roughly 15–25% on text, partly from a built-in dictionary of common web strings, so I default to it with gzip as a fallback via `Accept-Encoding`. The nuance I'd stress is levels: for *static* assets I precompress at build time at Brotli 11 because the CPU is free and it's served millions of times; for *dynamic* responses I compress per-request at a cheap level like Brotli 4 or 5, because level 11 on the hot path will pin your CPUs for a couple percent of extra savings. I only compress text — never images, fonts, or video, which are already compressed — and I always send `Vary: Accept-Encoding` so a CDN doesn't hand a Brotli body to a gzip-only client. And I'd flag BREACH: don't compress a response that reflects user input next to a secret."
