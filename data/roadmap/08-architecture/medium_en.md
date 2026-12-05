# Architecture — Medium

### Component architecture & composition

**TL;DR**

Good component architecture is about **where complexity lives**, not how many components you have. Composition (passing behaviour and UI *in*, via `children`/slots) beats configuration (adding another boolean prop) because it keeps components open to cases you didn't predict — the cost is that the caller now assembles the pieces.

**Say this in the interview**

> "I think about component architecture as deciding where complexity lives — in the component's prop API, or at the call site. My default is composition: I let a component own layout, spacing and behaviour, and I pass the actual content in through `children` or slots. That keeps it open to cases I didn't anticipate without me adding yet another boolean prop, which is how components rot into 15-prop config languages. For things that need to coordinate — tabs, menus, accordions — I use compound components sharing state through context, so the caller controls structure declaratively. The trade-off I'm honest about is that composition moves assembly to the call site, so if I see the same five pieces wired up identically everywhere, I ship a second opinionated wrapper on top of the flexible one. And I don't abstract early — I wait for the third real repetition, because a component extracted too soon bakes in the wrong assumptions."

### Feature-based / feature-sliced structure

**TL;DR**

Organise the codebase by **what the app does** (checkout, search, profile) instead of by **what things technically are** (components, hooks, utils). The type-based tree scales with framework concepts; the feature-based tree scales with your product — and only one of those keeps growing forever.

**Say this in the interview**

> "I organise by feature, not by file type, because a type-based tree scales with the framework's vocabulary while a feature-based tree scales with the product — and it's the product that keeps growing. The concrete win is that a feature becomes a unit you can own, move, or delete as one folder, with high cohesion inside and low coupling across. Feature-Sliced Design pushes this further with layers that enforce a one-way import direction — features can use entities but entities can never reach up — and a public API per slice so internals stay private. The two things I watch: the `shared` folder becoming the new junk drawer, and someone letting one feature import another 'just once,' which is exactly how the layering rots. I lint the boundaries so the architecture is enforced, not just documented — and I scale the ceremony to the app; a small CRUD app doesn't need the full grid."

### MVC / MVVM in the frontend

**TL;DR**

MVC, MVVM and friends are all one idea: **keep the thing that holds state separate from the thing that paints pixels.** The differences are only in *how the view stays in sync* — manual wiring (MVC), an observable binding layer (MVVM), or a re-render function (React's `UI = f(state)`, which is closest to MVVM in spirit).

**Say this in the interview**

> "All these patterns solve one problem: keep state separate from rendering, and define how the view learns that state changed. MVC mediates through a controller and you wire the sync yourself; MVVM adds a ViewModel — a display-shaped projection of the model — and a binding layer keeps view and ViewModel in sync automatically, which is what Angular and Vue do. React is deliberately not MVC: it's `UI = f(state)`, one-way, where you describe the view and the reconciler updates the DOM. It's MVVM-ish in spirit but rejects two-way binding because implicit mutation from the view is what makes those apps hard to trace. In practice on the frontend the useful version is presentational-vs-container: dumb components paint, smart components hold logic — same principle, no ceremony. The distinction I always make explicit is where ephemeral UI state lives, because that's the question classic MVC never cleanly answered."

### Dependency injection

**TL;DR**

Dependency injection means a module receives its collaborators instead of constructing them, so the thing that decides *which* implementation to use is separated from the thing that *uses* it — the entire point is that you can swap a real API client for a fake one at a seam, which is what makes code testable and configurable without editing it.

**Say this in the interview**

> "Dependency injection just means a module receives its collaborators instead of constructing them. The real payoff is the test seam — anywhere I'd otherwise have to `jest.mock` a module is a place a hard-wired dependency should have been injected. On the frontend I rarely need a container; passing a dependency as a parameter is DI, and React Context is a perfectly good DI mechanism for providing a service to a whole subtree and swapping it for a fake in tests. I inject specifically at the side-effect boundaries — network, storage, time, randomness — and I'd inject a clock so time-based logic is deterministic. I don't inject into pure leaf components; that's just indirection with no payoff. And I'm careful to distinguish this from a service locator, where a module reaches into a global registry — that hides the dependency instead of declaring it."

### Component libraries & API design

**TL;DR**

A component's props *are* its public API, and the whole craft is choosing the right amount of flexibility: too few props and teams fork it, too many and it becomes an unmaintainable config bag — the senior move is reaching for **composition** (children/slots) instead of piling on `boolean` props.

**Say this in the interview**

> "I treat a component's props as its public API — every prop is a promise I have to keep across versions, so I keep the surface small. The failure mode I design against is prop explosion, where a button slowly grows a dozen booleans and every combination is a state to test. The fix is inverting control with composition: give the caller children and slots instead of configuration props, so the question becomes 'should the component decide this or should the caller?' For anything with variable content I reach for compound components sharing context. And there are non-negotiables: support both controlled and uncontrolled with a stable rule, forward the ref, and spread the rest of the props so `className`, `aria-*`, and event handlers reach the real DOM node — a component that swallows those gets forked. I match the API's openness to how much the content actually varies; a fixed branded component doesn't need any of this."

### Design tokens

**TL;DR**

Design tokens are **named design decisions stored as data** (`color.action.primary = #2563eb`), decoupled from any platform, so one change to the data re-themes every component on every platform — the key move is a three-tier structure (primitive → semantic → component) that lets you rebrand or add dark mode by swapping one layer.

**Say this in the interview**

> "Design tokens are named design decisions stored as platform-agnostic data, so one change re-themes everything. The part that makes them a system rather than a variables file is the tiering: primitive tokens hold raw values, semantic tokens express intent like `color.action.primary` and alias the primitives, and components only ever consume the semantic layer. That gives every kind of change one place to happen — dark mode re-points semantics at different primitives, a rebrand changes primitives, a one-off overrides at the component layer. On the web I compile them to CSS custom properties, so switching themes is just overriding those variables under a selector — it happens at runtime with no rebuild and no re-render, which is the web's superpower here and the reason I avoid Sass variables for theming. The thing I'd stress is naming: tokens named after their role survive a rebrand, tokens named after their appearance don't, and renaming one is a breaking change."

### Versioning & release strategy

**TL;DR**

Semver is a **promise about breakage**, not a changelog ritual: the number you bump encodes what consumers must do to upgrade, and the whole game in a monorepo is deciding *which packages* changed, *how their version should move*, and *what to tell humans* — which is exactly the problem Changesets automates.

**Say this in the interview**

> "I treat the version number as a promise about upgrade cost — major means the consumer changes code, minor and patch are safe to take — so the real work is deciding *is this breaking* and doing it honestly. In a monorepo I use Changesets because it captures that decision at PR time: the author declares which packages changed and the bump type in a committed markdown file, with a human summary. At release, that aggregates into version bumps — including automatically bumping internal dependents so the graph stays coherent — a generated changelog, and a reviewable 'Version Packages' PR before anything publishes. I lean toward independent versioning for a component library so I'm not forcing phantom releases, and I use dist-tags like `next` to ship pre-releases without touching what `latest` resolves to. The thing I stay paranoid about is caret ranges: a breaking change mislabeled as a patch silently breaks every consumer on their next install."

### Backend-for-Frontend (BFF)

**TL;DR**

A BFF is a thin server owned by the frontend team that sits between one specific client and your downstream services, existing to shape data for **that** client's screens. It's not an API gateway and not a microservice — it's a translation layer that trades an extra hop for a client that stops over-fetching, stops orchestrating, and stops leaking secrets.

**Say this in the interview**

> "A BFF is a thin server owned by the frontend team that sits between one client experience and the downstream services, and its whole job is to shape data for that client's screens — aggregating several service calls into one, trimming payloads to what the UI actually renders, and holding secrets and tokens server-side so they never ship to the browser. The distinction I'd draw is against an API gateway: a gateway is generic shared infrastructure, whereas a BFF is client-specific code that knows what a screen looks like. The rule I follow is one BFF per experience, not per platform, so web and desktop can share one. The cost is real — it's another deployable and an extra hop — so I only reach for it with many divergent downstreams, and I make it degrade gracefully with parallel fan-out and per-call timeouts, because otherwise one slow service hangs the whole page."

### Build tooling (Vite/Webpack/esbuild)

**TL;DR**

A bundler exists to solve two different problems that people conflate: **dev-time feedback loop** and **production output**. Webpack bundles everything for both; Vite serves unbundled native ESM in dev (instant) and bundles with Rollup for prod; esbuild/SWC are the Go/Rust compilers underneath that made "instant" possible by replacing JS-based transforms.

**Say this in the interview**

> "I separate the two problems build tooling solves: dev feedback loop and production output. Webpack bundles the whole graph for both, so its cold start and HMR scale with app size. Vite's insight is that the browser understands native ESM now, so in dev it doesn't bundle at all — it serves modules on demand and transforms each with esbuild, which is why cold start is basically instant regardless of app size. The nuance I'd flag is that Vite still bundles for production with Rollup, because shipping unbundled ESM to real users means hundreds of requests and no tree-shaking. esbuild and SWC are the native-code compilers underneath that replaced Babel for transforms. The trap I watch for is the dev/prod asymmetry — dev and prod use different engines, so I always test the actual production build, and I lean on route-level `import()` and stable vendor chunks because that's where the real user-facing wins are."

### Error handling & observability

**TL;DR**

Error handling is what you do *in* the app so a failure doesn't take down the page; observability is what you do *around* it so you find out before your users tweet about it. The staff move is treating errors as a signal to instrument, not just a `try/catch` to swallow — capture, contextualize, sample, and alert on **rates**, never single events.

**Say this in the interview**

> "I separate two things: handling, which is recovery inside the app, and observability, which is aggregated visibility around it — and the failure mode is a silent `catch` that does neither. On the handling side I use React error boundaries for render-phase errors, but I'm careful because they don't catch async — event handlers, timeouts, and promise rejections escape them, so those need `try/catch` and a global `unhandledrejection` listener. I also always check `res.ok` on fetch because it doesn't reject on a 500. On the observability side, the whole thing lives or dies on source maps to de-minify stacks, plus context — release, user, and breadcrumbs of the last few actions, which are usually more useful than the stack itself. And I alert on error *rates* and new-issues-after-deploy, not individual events, because per-event alerting just trains everyone to ignore the alerts."
