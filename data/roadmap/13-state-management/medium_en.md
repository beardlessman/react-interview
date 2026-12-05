# State Management — Medium

### Client vs server state (the key distinction)

**TL;DR**

**Server state is a cache of data you don't own** — asynchronous, shared with other clients, and stale the instant it arrives. **Client state is data you do own** — synchronous and private. Conflate them and you'll hand-roll a worse caching library inside Redux.

**Say this in the interview**

> "I split state by ownership first, not by scope. Client state — modals, form drafts, selected tabs — lives in the browser, it's synchronous, and I own it outright. Server state — anything fetched — is fundamentally a *cache* of data that lives on a server, so it's asynchronous, shared, and stale the instant it arrives. The mistake I see everywhere is treating fetched data as 'global state' and parking it in Redux, which means you end up hand-rolling caching, deduplication, and invalidation badly. I'd reach for a query library like TanStack Query for server state, because staleness and refetching become configuration instead of code, and keep a small client store only for the genuinely client-owned bits. Two tools, because they're two different problems."

### Context as state (and its limits)

**TL;DR**

Context is **dependency injection, not state management**: it solves *how a value reaches a component*, never *how a value changes efficiently*. It has no selector, so every consumer re-renders whenever the provider's `value` identity changes — and that single missing feature is why "just use Context" collapses at scale.

**Say this in the interview**

> "I treat Context as dependency injection, not state management — it solves prop drilling, and that's all it solves. The state still lives in `useState` or `useReducer`; Context just moves it. The limit is that it has no selector: when the provider's value changes identity, every consumer re-renders, and `React.memo` won't save you because context bypasses props entirely. So the first bug is always an inline `value={{ ... }}` object that changes identity every render — I'd `useMemo` it. But the deeper fix is splitting: one context for state, one for `dispatch`, which is referentially stable so writers never re-render, and separate contexts by how often things change. Once I need components to subscribe to *different fields* of the same object, I've outgrown Context and I'd reach for Zustand or Jotai, which give me subscriptions with selectors."

### Flux / unidirectional data flow

**TL;DR**

Flux's real invention isn't the dispatcher, it's the constraint: **state changes only ever happen in one direction**, so every mutation has exactly one entry point and the answer to "why did this change?" is always a named action in a log — not a bidirectional binding you have to trace by hand.

**Say this in the interview**

> "Flux is a constraint, not a library: data flows one way — action → dispatcher → store → view — and the view can never write to the store, it can only emit an action describing what happened. That kills the bidirectional-binding problem where you can't tell who mutated a value. Redux then simplified it: one store instead of many, no dispatcher, and crucially *pure reducers* — `(state, action) => newState`. The dispatcher's `waitFor` only existed to sequence side effects between stores, and once reducers can't do I/O, ordering is just composition. Purity is what buys time-travel debugging and mock-free reducer tests. The detail I'd stress is naming: actions should be past-tense events like `profile/nameChanged`, not `SET_NAME`. Setter-shaped actions give you all of Flux's boilerplate and none of its leverage."

### Derived state & selectors

**TL;DR**

If a value can be *computed* from other state, don't store it — derive it. A selector is a pure function `state → value`; memoize it so the derivation is cheap and, crucially, so it returns a *stable reference* that stops downstream components from re-rendering.

**Say this in the interview**

> "My rule is store primary state only and derive everything else, because a stored derived value is a second source of truth that eventually desyncs. A selector is just a pure `state → value` function, and I memoize it with Reselect for two reasons: to skip expensive recomputation, and — more importantly — to return a stable reference. `todos.filter(...)` makes a new array every call, so an unmemoized selector re-renders the component on every single dispatch even when nothing relevant changed. That referential-stability point is the one people miss. The gotcha I watch for is Reselect's default cache size of one: if I share a parametric selector across list rows they thrash each other's cache, so I create a per-instance selector with `useMemo`. And I co-locate selectors with the slice so state-shape refactors stay in one place."

### Immutability & structural sharing

**TL;DR**

Immutable updates copy only the path from the root to the change and *reuse* every untouched branch by reference. That "structural sharing" is what makes `prev !== next` an O(1) truth: React and memoized selectors can detect change with a single `===`, no deep comparison needed.

**Say this in the interview**

> "Immutability in React isn't about purity, it's about change detection. React asks a single `===` question — is next the same object as prev — so if I mutate in place the reference is unchanged and the UI goes stale, and if I always create new objects the reference becomes a perfect O(1) change signal. The part people miss is structural sharing: I don't deep-clone the tree, I copy only the nodes on the path to the change and reuse every untouched branch by reference. Update one leaf in a huge tree and I allocate about log-n nodes, and every memoized component reading an unchanged slice skips re-rendering because that slice is referentially equal. The classic bug is shallow copying the root but then pushing into a shared child array. I use Immer — via Redux Toolkit — so I write draft mutations but get a correctly shared, frozen result."

### Redux & Redux Toolkit

**TL;DR**

Redux is a single immutable store mutated only by pure reducers reacting to plain-object actions; Redux Toolkit (RTK) is the official answer to "Redux is too much boilerplate" — `createSlice` writes your action creators and reducers for you, and Immer lets you write "mutating" code that stays immutable.

**Say this in the interview**

> "Redux is a single immutable store where the only way to change state is dispatching a plain action into a pure reducer, which returns a new state reference. That discipline gives you time-travel debugging and a full audit trail, which is the real reason to pay its indirection cost. In practice I reach for Redux Toolkit, never raw Redux — `createSlice` generates the actions and reducers, and Immer lets me write `state.x += 1` while staying immutable. The mistake I watch for is stuffing server data into Redux; API responses are a cache, not client state, so those go to RTK Query or React Query. And the classic performance bug is a selector that returns a new array or object every call — the `===` subscription check always fails and you re-render on every dispatch, so I memoise derivations with `createSelector`."

### Jotai (atomic)

**TL;DR**

Jotai is bottom-up state: you build tiny **atoms** and compose them into a dependency graph, so a component that reads one atom re-renders only when *that* atom (or its dependencies) changes — the granular, tearing-free counter to Context's all-or-nothing re-renders.

**Say this in the interview**

> "Jotai is bottom-up, atomic state — instead of one store you select from, you define many tiny atoms and derive new atoms from them, so state is a dependency graph. A component reading one atom re-renders only when that atom or its dependencies change, which gives you Context-beating granularity without writing memoised selectors. The important subtlety is that atoms are just definitions — the actual value lives in a store keyed by atom identity, which is how the same atom holds different values in different Providers, so scoping and test isolation come for free. Two things I watch: never define atoms inside render, because you'd mint a new atom each time and lose state; and `atomFamily` caches per-parameter forever, so unbounded keys leak unless I remove them. For read-only or write-only components I use `useAtomValue` / `useSetAtom` so I only subscribe to what I actually need."

### Recoil

**TL;DR**

Recoil was Meta's atomic state library — **atoms** (units of state) and **selectors** (pure derived state) forming a data-flow graph with Suspense-native async — but it's effectively unmaintained now, so the honest interview answer is "know the model, but reach for Jotai."

**Say this in the interview**

> "Recoil introduced the atomic model to mainstream React: atoms are units of state addressed by a unique key, and selectors are pure derived state — together they form a data-flow graph, and components subscribe to just the nodes they read, so re-renders are surgical. Its standout feature was treating async data fetching as a derived selector that suspends, integrating cleanly with Suspense. That said, the honest answer today is that Recoil is effectively unmaintained and never fully settled on React 18, so I wouldn't start a new project on it — I'd use Jotai, which is the same model, actively maintained, keyed by reference instead of fragile string keys, and much lighter. So I know Recoil because it's where these ideas came from, but in practice I reach for its successor."

### MobX

**TL;DR**

MobX makes plain mutable objects **transparently reactive**: wrap state in `observable`, and any computed or component that *reads* a field is automatically re-run when that field is *written*. It's the same auto-tracked dependency graph as signals, but at property granularity via Proxies, and you mutate state directly instead of returning new copies.

**Say this in the interview**

> "MobX is transparent reactivity over mutable state. You mark a minimal core as observable, express everything derivable as computed values, and mutate inside actions. Under the hood it Proxies your objects: reads during a derivation record dependencies, writes mark dependents stale — the same auto-tracked graph as signals, just at object granularity. In React, `observer` wraps a component's render and subscribes it to exactly the observables it read, so only affected components re-render and you rarely need `memo`. It's the philosophical inverse of Redux: mutable and implicit versus immutable and explicit. The trade-off is debuggability — a re-render doesn't trace back to a dispatched action. The gotchas I watch for are destructuring, which drops the subscription, and mutating after an `await`, which escapes the action, so I re-wrap those in `runInAction`. I'd reach for MobX on a complex domain model where deriving state cleanly matters more than a time-travel audit log."

### SWR

**TL;DR**

SWR is stale-while-revalidate compressed into one hook: return the cached value **immediately**, revalidate in the background, re-render if it changed. It's React Query with the surface area cut by 80% — a global key→value map plus a broadcast channel — and for most apps that's not a compromise, it's the correct amount of library.

**Say this in the interview**

> "SWR is the stale-while-revalidate pattern from HTTP caching, as a hook: give me the cached value now, revalidate behind the scenes, re-render only if it actually changed. The model I keep in my head is that the key is the identity and the component is a subscriber — twelve components with the same key means one request and twelve subscribers, so I stop prop-drilling data for performance and just call the hook again. The distinction I'm careful about is `isLoading` versus `isValidating`: `isLoading` means I have nothing to show, `isValidating` means I'm refetching in the background — if I put a spinner on the second one I've thrown away the entire benefit. I'd pick SWR when the data layer is straightforward reads, because it's a fraction of the size and concepts; I'd reach for React Query when I need a real freshness model with `staleTime`, serious mutation lifecycles, or devtools to debug the cache."
