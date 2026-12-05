# Testing — Easy

### The testing pyramid / trophy

**TL;DR**

The pyramid says "mostly unit, a few E2E" and optimises for *speed*. The **trophy** re-optimises for *confidence per test*: a static base (types + lint), a thin unit layer, a **fat integration middle**, and a few E2E on top — because on the frontend the bugs live in the *wiring*, not the units.

**Say this in the interview**

> "The pyramid optimises for speed — lots of fast unit tests, few slow E2E. For a frontend I prefer the testing trophy, which optimises for confidence per test. Its base is static analysis, TypeScript and lint, because that eliminates a whole class of bugs for free. Then a thin unit layer for pure logic, a *fat* integration layer, and a few E2E on top. The reasoning is that UI bugs almost always live in the wiring — component plus state plus events plus DOM — and unit tests mock exactly that wiring away. An integration test renders the real component tree and drives it like a user, mocking only the network, so it catches the bugs that actually ship, at a fraction of E2E's runtime and flake. Rauch's line sums it up: write tests, not too many, mostly integration."

### Unit testing with Jest

**TL;DR**

Jest is a batteries-included test runner: assertions, mocking, a fake JSDOM browser, coverage, and snapshots all in one binary — the tax you pay is a slow, Babel-transformed, sandbox-per-file execution model that Vitest was built to undercut.

**Say this in the interview**

> "Jest is a runner, an assertion library, and a mocking framework in one. The model I keep in mind is that every test file gets its own isolated module registry in its own worker process, with a fresh JSDOM — that's what makes tests independent, and also what makes Jest slower than esbuild-based runners. I lean on `jest.spyOn` over auto-mocking whole modules because auto-mock silently stubs everything to `undefined`. The two things I'm most careful about are awaiting async assertions — an unawaited promise is a false pass — and choosing the right equality matcher: `toBe` is reference identity, `toEqual` is deep but ignores `undefined` keys, `toStrictEqual` is the strict one. And I always reset mock state between tests so history doesn't leak."

### Vitest

**TL;DR**

Vitest is a Jest-compatible runner that reuses your Vite config and transform pipeline, so it runs native ESM through esbuild and shares one module graph across tests — dramatically faster startup and watch mode, with an almost identical `expect`/`vi.mock` API.

**Say this in the interview**

> "Vitest is basically Jest's API running inside Vite. The win is that it reuses my Vite config and transform pipeline, so aliases, TypeScript paths, and env handling all work with zero extra config, and esbuild plus a shared module graph make startup and watch mode far faster than Jest's per-file Babel transform. The watch mode is the killer feature — Vite already knows the dependency graph, so editing a module re-runs only the tests that import it. The API is a near-drop-in: `vi` instead of `jest`. The gotchas I watch for are that globals aren't on by default, and `vi.mock` is hoisted so shared variables need `vi.hoisted`. For a Vite-based app it's my default; I wouldn't churn a large healthy Jest suite in a webpack project just for the speed."
