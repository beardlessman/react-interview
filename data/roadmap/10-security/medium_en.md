# Security — Medium

### OWASP Top 10 overview

**TL;DR**

The OWASP Top 10 is a ranked *awareness* document of the ten most critical categories of web-app risk — not a checklist, not a compliance standard, and as of 2021 XSS no longer has its own slot: it lives inside **A03 Injection**.

**Say this in the interview**

> "I treat the OWASP Top 10 as an awareness heat map, not a checklist — it ranks categories of risk from contributed data, and the real verification standard is ASVS. As a frontend engineer the ones I own most directly are Broken Access Control, which is #1 and reminds me that client-side route guards are UX not security; Injection, which is where XSS now lives after the 2021 reshuffle; Security Misconfiguration, meaning my CSP, CORS and headers; and Vulnerable Components, meaning my npm supply chain. The framing I keep coming back to is that the browser is never a trust boundary — anything the server doesn't re-check, an attacker can forge. So the frontend's job is to shrink attack surface, and the server's job is to enforce."

### Clickjacking & frame protection

**TL;DR**

Clickjacking loads your real, logged-in page inside a **transparent iframe** on an attacker's site and tricks the user into clicking something they can't see. You defend by refusing to be framed: `Content-Security-Policy: frame-ancestors` (modern) or `X-Frame-Options` (legacy).

**Say this in the interview**

> "Clickjacking is UI redressing: the attacker loads my real, logged-in page in an invisible iframe over a decoy, so the victim's click lands on a hidden button in my app. Every request is legitimate and authenticated, which is why the server can't detect it — the user genuinely clicked, they just couldn't see what. So the defense is telling the browser never to frame me: `Content-Security-Policy: frame-ancestors 'none'` as the modern control, with `X-Frame-Options: DENY` as a legacy fallback, both set as response headers at the edge for every response. I wouldn't rely on JavaScript frame-busting because a sandboxed iframe defeats it. And for genuinely destructive actions I'd still add a confirmation or re-auth step as defense in depth."

### Injection & input validation

**TL;DR**

Injection happens whenever untrusted data is **concatenated into a language** — SQL, HTML, a shell command, a URL — and the interpreter parses attacker data as *syntax*. Input validation reduces the attack surface, but the real fix is **structural separation** (parameterisation), not filtering.

**Say this in the interview**

> "Every injection bug is the same shape — untrusted data concatenated into a language and parsed as syntax, whether that's SQL, HTML, or a shell command. So I don't think of the fix as cleaning input; I think of it as keeping data and code in separate lanes. For SQL that's parameterised queries, for HTML it's contextual output encoding, for shell it's passing an args array instead of building a command string. Input validation sits on top of that as defense in depth: I allow-list the shape and type of what I accept, because I can enumerate what's valid but never everything that's malicious. And I treat client-side validation as pure UX — instant feedback, but the server revalidates everything, because anyone can bypass the browser with curl."

### Dependency & supply-chain security

**TL;DR**

Your app is only as trustworthy as its `node_modules`, and a modern frontend ships **thousands** of transitive packages you never chose. Supply-chain security is about shrinking that trust: lockfiles, integrity hashes, provenance, and treating every dependency (and its install scripts) as running with your build's full privileges.

**Say this in the interview**

> "My mental model is that `npm install` executes code from thousands of strangers with my build's full privileges, so supply-chain security is about shrinking and pinning that trust. The highest-leverage control is a lockfile with integrity hashes plus `npm ci` in CI, so installs are deterministic and tampered tarballs fail. On top of that I run automated scanning — Dependabot or Snyk — to get reviewed upgrade PRs instead of silent `^`-range adoption, which is exactly how the event-stream and ua-parser incidents spread. I watch specifically for dependency confusion by scoping internal packages, and I disable install scripts for untrusted trees since `postinstall` runs before my app does. For third-party scripts I add SRI so the browser refuses a swapped CDN file. And the cheapest win is often just not adding the dependency."

### CORS (security view)

**TL;DR**

CORS is **not** a defense that protects *your* server — it's a mechanism that *relaxes* the Same-Origin Policy so browsers will let a page **read** cross-origin responses. It guards the reader, never the resource. Treating CORS as authorization is the single most common security misunderstanding.

**Say this in the interview**

> "The key reframe is that CORS doesn't protect my server — the Same-Origin Policy is the boundary, and CORS is how I *relax* it so a browser will let a cross-origin page read my response. The request usually reaches the server either way; auth and authz protect the data, not CORS. Practically: I never reflect the `Origin` header blindly, I match it against an explicit allowlist, and I know that `Allow-Origin: *` plus credentials is flat-out refused by the browser, so for cookie-based APIs I echo the specific trusted origin and set `Allow-Credentials: true` and `Vary: Origin`. And I'm clear that CORS is not a CSRF defense — a simple cross-site POST still fires, so I still need SameSite cookies or CSRF tokens for state-changing requests."

### Security headers (HSTS, X-Frame-Options…)

**TL;DR**

Security headers are cheap, server-side instructions that shrink the browser's attack surface: force HTTPS forever (HSTS), forbid framing (frame-ancestors), stop MIME-sniffing (nosniff), and control what leaks in the `Referer`. None fix a vulnerability — each closes a *class* of exploitation.

**Say this in the interview**

> "I treat these as a hardening checklist, each mapped to a threat. HSTS forces HTTPS forever and I'll add `preload` so the very first request can't be downgraded — knowing `includeSubDomains; preload` is basically a one-way commitment. `nosniff` stops MIME confusion turning an uploaded file into stored XSS. For clickjacking I use CSP `frame-ancestors 'none'` and keep `X-Frame-Options: DENY` only as a legacy fallback, since `frame-ancestors` supersedes it. `Referrer-Policy: strict-origin-when-cross-origin` to limit URL leakage. The two things I flag as traps: `X-XSS-Protection` is deprecated and I don't set it, and I make sure the headers are applied at the edge so error pages, redirects and CDN-served assets aren't silently uncovered."

### Subresource Integrity (SRI)

**TL;DR**

SRI puts a cryptographic hash of a `<script>`/`<link>` file in an `integrity` attribute; the browser downloads the file, hashes it, and **refuses to run it if the hashes don't match** — so a compromised CDN can't silently swap your code for malware.

**Say this in the interview**

> "SRI is about shifting trust from the source to the exact bytes. I put a sha384 hash of a third-party file in the `integrity` attribute; the browser hashes what it downloads and blocks execution on any mismatch, so a compromised CDN can't inject malware into my origin. The detail people miss is CORS — a cross-origin script needs `crossorigin=\"anonymous\"` too, otherwise the response is opaque, the browser can't hash it, and it's blocked. I'd scope SRI to code I don't control — vendored CDN libraries — because for first-party files an attacker who can change the file can also change the hash. And I'd flag that it pins you to an exact version: anything designed to auto-update is fundamentally incompatible, so I generate hashes at build time with my bundler."

### Permissions-Policy

**TL;DR**

`Permissions-Policy` is an HTTP header that declares **which powerful browser features your page (and its iframes) are even allowed to request** — camera, geolocation, autoplay, etc. — so a compromised third-party frame or injected script can't reach for a capability you never intended to use.

**Say this in the interview**

> "`Permissions-Policy` is least-privilege for browser capabilities. It answers a different question from the permission prompt: the prompt is user consent at call time, but the policy decides whether a feature is even *available* to the document. So I declare up front `camera=()`, `usb=()`, `payment=()` for anything my app will never use — and if an attacker injects a script or an embedded widget goes rogue, those APIs simply aren't reachable; no prompt, the call just fails. The containment property I'd highlight is that iframes inherit the policy and can only *narrow* it, never widen it, and cross-origin frames get powerful features only if I both allow them in the header and delegate them via the iframe's `allow` attribute. It doesn't stop XSS, but it shrinks the blast radius when something does get in."

### Authorization (RBAC/ABAC)

**TL;DR**

Authorization decides **what an authenticated user may do**, and the two dominant models answer it differently: **RBAC** grants permissions to *roles* ("editors can publish"), **ABAC** evaluates *attributes* at request time ("you may edit a doc **if** you own it **and** it's in your region"). The one rule that never changes: **the server decides, every time — the frontend only decides what to render.**

**Say this in the interview**

> "Authorization is the (subject, action, resource) decision that happens after authentication. RBAC attaches permissions to roles — coarse and easy to reason about; ABAC evaluates a policy over attributes at request time, which is what you need for 'only their own records'. In practice I use both: a role gate for the vertical check and an attribute check for the horizontal, object-level one. That horizontal check is the important one, because Broken Access Control is OWASP #1 and IDOR — swapping an ID in the URL — is the classic exploit when only the role was verified. My non-negotiables are: the server decides on every request, the frontend only decides what to render, and every route fails closed by default. I also watch for mass assignment, where a request body quietly sets a privileged field the user should never control."
