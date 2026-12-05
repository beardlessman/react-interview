# React — Medium

### Rendering & re-render mental model

**TL;DR**

"Rendering" is React **calling your component function** to get a fresh element tree; it is not the same as touching the DOM. A component re-renders when its **state changes** or when its **parent re-renders** — *not* because a prop "looks different". Render → reconcile → commit → paint are four distinct steps.

**Say this in the interview**

> "I separate rendering from painting. Rendering is just React calling my component function to get a new element tree; reconciliation diffs it against the last one, and only the commit touches the DOM. So a re-render isn't automatically expensive — the whole point of the diff is that the commit is minimal. A component re-renders when it sets state or when its parent re-renders, and by default a parent re-render re-renders *all* children — React doesn't compare props unless I wrap the child in `React.memo`. I also lean hard on the snapshot model: each render freezes its own props and state, so a value captured in a timeout is that render's snapshot, not a live variable — that's what people call a stale closure. My first move for perf is usually to move state down, not to memoise everything up."

### Reconciliation & keys

**TL;DR**

Reconciliation is React deciding, for each position in the tree, **"same element → update the existing fiber, or different → throw it away and build a new one."** The decision hinges on **element type + key**. Keys are how you tell React *identity* so it can move a fiber instead of destroying and recreating it — which is what preserves state, DOM, and focus across reorders.

**Say this in the interview**

> "Reconciliation is React deciding, position by position, whether the new element is the same thing as the old one — and the test is element type plus key. Same type and key, it reuses the fiber and keeps its state and DOM; different, it unmounts and remounts, which resets everything. Keys exist because by default React matches siblings by index, and index is a lie the moment a list reorders — the data moves but the state stays pinned to position, so checkboxes and inputs land on the wrong rows. A stable id from the data fixes that by letting React move fibers instead of recreating them. I also use keys deliberately in reverse: putting `key={userId}` on a form is the cleanest way to force a remount and reset all its state when the entity changes."

### Controlled vs uncontrolled inputs

**TL;DR**

A **controlled** input's value is owned by React state (`value` + `onChange`), so React is the single source of truth on every keystroke. An **uncontrolled** input lets the **DOM** own its value (`defaultValue` + a `ref` to read it later). The one thing you must never do is switch a field from one to the other mid-life.

**Say this in the interview**

> "The distinction is who owns the value. Controlled means React state owns it — I pass `value` and `onChange`, so every keystroke round-trips through my code before it's shown, which makes live validation and formatting trivial but re-renders on every character. Uncontrolled means the DOM owns it — I set `defaultValue` and read `ref.current.value` when I need it, usually on submit, so there's no re-render per keystroke. I default to controlled when the value drives the UI live, and uncontrolled for large forms, file inputs, or wrapping non-React widgets. The bug I watch for is a frozen input — `value` bound but `onChange` not updating the state — and the warning about switching from uncontrolled to controlled, which I prevent by defaulting the value with `?? \"\"` so it's controlled from the first render."

### Lists, keys & reconciliation pitfalls

**TL;DR**

When you `.map()` data to elements, the **key** is the identity React uses to match each item across renders. Get it right (stable id from the data) and reorders/inserts/deletes just work; get it wrong (array index, `Math.random()`) and you get mis-attached state, lost focus, wrong animations, and subtle data corruption that looks like a React bug but is yours.

**Say this in the interview**

> "The key is the identity React uses to match each list item across renders — think of it as a join key. Without one, React joins old and new items by array index, which is exactly why index keys break: on a reorder or delete the data moves but React keeps each item's local state pinned to its position, so checkboxes, input text, and focus land on the wrong row. The fix is a stable id from the data. The worse mistake is a key generated at render time, like `Math.random()` — that makes every item look new, so React remounts the whole list every render and you lose focus mid-keystroke. Index keys are only safe for static, stateless lists that never reorder. And I remember keys are sibling-scoped and aren't passed to the component as a prop."

### `useEffect` & effect timing

**TL;DR**

`useEffect` is for **synchronising with systems outside React** (network, subscriptions, non-React DOM), not for reacting to renders. It runs **after the browser paints**, its cleanup runs **before the next effect and on unmount**, and its dependency array is a *correctness* contract, not an optimisation. Most effects people write shouldn't exist.

**Say this in the interview**

> "I treat `useEffect` as synchronisation with the outside world, not as 'run after render.' It fires after paint, and its cleanup runs before the next run and on unmount — those two halves are one unit, so every subscription gets an unsubscribe. The dependency array is a correctness contract: React re-creates the effect when a dep changes, so if I leave a value out, the effect closes over that render's snapshot forever — that's the real cause of a stale closure, not something 'going stale.' Before writing an effect I ask whether I'm actually reaching outside React; if I'm just deriving state, I compute it in render, and if I'm resetting on a prop change I use a key. For fetching I add an `ignore` flag to kill races, and in production I'd reach for React Query or a loader rather than raw fetch-in-effect. StrictMode double-invoking in dev is a feature — it tells me my cleanup is incomplete."

### `useLayoutEffect` vs `useEffect`

**TL;DR**

`useEffect` runs **after** the browser paints (async, non-blocking); `useLayoutEffect` runs **after DOM mutation but before paint** (synchronous, blocking). Use `useLayoutEffect` only when you must **measure or mutate the DOM before the user sees it** — otherwise `useEffect`, because blocking paint costs frames.

**Say this in the interview**

> "They differ only in when they run relative to paint. `useEffect` runs asynchronously after the browser paints, so it never blocks the frame — that's my default. `useLayoutEffect` runs synchronously after React mutates the DOM but before paint, so I can measure an element and reposition it and the user only ever sees the final result. The decision rule is the flicker test: if doing it in `useEffect` shows a visible flash of the wrong layout — like a tooltip appearing at the origin before it jumps into place — then it has to be `useLayoutEffect`. The cost is that it blocks the frame, so I keep the body to just measure-and-write and nothing heavy. And I remember it doesn't run on the server, so in SSR I either wrap it isomorphically or restructure so the first render is already correct."

### `useMemo` / `useCallback`

**TL;DR**

Both are a **one-slot cache keyed by a dependency array**: `useMemo` caches a *value*, `useCallback` caches a *function*. They don't make rendering faster for free — you pay an allocation and a dep comparison **every** render — so they only earn their keep when the identity is load-bearing (a `memo` child, a hook dependency) or the computation is genuinely expensive. Everywhere else they're cargo cult.

**Say this in the interview**

> "`useCallback(fn, deps)` is literally `useMemo(() => fn, deps)` — one primitive, a single-slot cache keyed by a dependency array compared with `Object.is`. The thing people miss is that it isn't free: the closure and the deps array are allocated every render, and React runs the comparison every render, so on the fast path you're *adding* work. That means it only pays off in two cases: when the identity is load-bearing — the value feeds a `memo` child or a hook dependency, so a stable reference stops downstream work — or when the computation itself is genuinely expensive, like sorting tens of thousands of rows. Wrapping a `price * qty` or an inline handler on a plain button is cargo cult; I'd delete it. And on a React Compiler codebase I'd delete essentially all of it, since the compiler memoises from real data flow at build time."

### `useRef` & imperative handles

**TL;DR**

`useRef` is a **mutable box that survives re-renders but never triggers one** — use it for DOM access and for values the UI shouldn't react to (timer ids, the "latest" of something). An *imperative handle* (`useImperativeHandle`) lets a component hand its parent a **curated method API** instead of the raw DOM node, keeping the escape hatch narrow.

**Say this in the interview**

> "A ref is a mutable `{current}` box that persists across renders but never causes one — the imperative escape hatch. I use it for DOM work like focus, scroll, and measurement, for wiring non-React libraries, and for render-invisible values like a timer id. My rule: if changing it should update the screen, it's state, not a ref. DOM refs are populated at commit, so I only read `current` in effects or handlers, never during render. When a parent needs to drive a child imperatively, I don't expose the DOM node — I use `useImperativeHandle` to hand out a curated API like `{open, close}`, which keeps the contract small and protects my invariants. In React 19 that's even cleaner because `ref` is a normal prop, so `forwardRef` is gone. And for stable callbacks that still need fresh state, I reach for the latest-ref pattern to dodge stale closures."

### `useContext` & context perf

**TL;DR**

Context is a **dependency-injection channel, not a state manager**. When a Provider's `value` changes by identity, **every** consumer re-renders — React has no idea which slice each one reads — so the perf trap is a single fat context holding fast-changing state. Split by change frequency, memoise the value, and reach for an external store when you need selectors.

**Say this in the interview**

> "Context is dependency injection, not a state store. The key fact is that it has no selectors: when the Provider's value changes by identity, *every* consumer in the subtree re-renders, because React can't tell which slice each one reads — and `React.memo` can't stop it, since a context read bypasses props. So the two things I watch for are, first, never pass an inline object as `value` — memoise it, or you re-render everyone on every parent render for no reason. Second, split contexts by change frequency: I'll put stable setters in one context and the changing state in another, so dispatch-only components never re-render on state updates. Once I need components to read genuinely disjoint slices of fast-changing state, I stop using context as the store and move to an external store with `useSyncExternalStore` or a library like Zustand, which gives me real per-field subscriptions."

### `useReducer` & state machines

**TL;DR**

`useReducer` moves state transitions out of the component and into a **pure `(state, action) => state` function**, so *how* state changes lives in one testable place. Its real superpower isn't "complex state" — it's modelling your UI as an **explicit state machine** where illegal states are unrepresentable, instead of a soup of booleans that can contradict each other.

**Say this in the interview**

> "I reach for `useReducer` when state has *transitions*, not just a value. The framing I use is state machines: instead of three booleans like `isLoading`, `isError`, `isSuccess` — which allow contradictory combinations nothing prevents — I model status as one value from a fixed set, so illegal states are literally unrepresentable. The reducer is a pure `(state, action) => state` function, which means all the transition logic lives in one place I can unit-test with zero React. Two mechanics I lean on: `dispatch` is referentially stable for the component's life, so I can pass it into effects and memoised children without stale-closure worries; and if the reducer returns the same state reference, React bails out of the re-render for free. I *wouldn't* use it for a single independent toggle — that's just `useState` with extra steps. And I write actions as events that describe what happened, not as setters, so the reducer owns the logic."

### `useId`, `useImperativeHandle`

**TL;DR**

Two unrelated escape hatches. `useId` generates an ID that's **identical on server and client** so SSR'd `label`/`aria-*` links don't cause hydration mismatches — it is *not* a key generator. `useImperativeHandle` lets a component hand its parent a **curated method API** (`{ focus, scrollTo }`) instead of the raw DOM node, keeping the imperative escape hatch narrow.

**Say this in the interview**

> "They're two different escape hatches. `useId` gives me an ID that's identical on the server and client, which matters because anything random or counter-based produces a different value on each and breaks hydration on `htmlFor` or `aria-describedby`. It derives the ID from the component's position in the tree, so it's deterministic — and I'm careful that it's for accessibility wiring, not list keys, since keys come from data identity. `useImperativeHandle` lets a child expose a curated API to its parent's ref — like `{ focus, scrollIntoView }` — instead of leaking the raw DOM node, which keeps the imperative surface narrow. In React 19 I just take `ref` as a normal prop; pre-19 I'd wrap it in `forwardRef`. And I treat it as a last resort — if I'm exposing setters, the state usually wants to be lifted instead."

### Custom hooks

**TL;DR**

A custom hook is just a function that calls other hooks; it shares *stateful logic*, never *state itself*. Every component that calls `useCounter()` gets its own completely independent counter — the code is shared, the state is not.

**Say this in the interview**

> "A custom hook is just a function that calls hooks — it shares logic, not state. Each component that calls it gets its own independent state cells, because React inlines the hook's calls into that component's hook list and matches them by position. That call-order invariant is exactly why hooks can't be conditional. When I write one I care about three things: the dependency array is honest, the effect has a cleanup — for fetching that means an `ignore` flag to kill race conditions — and the return value is a small state machine rather than three loose booleans that can contradict each other. And I'm conscious that a hook hides re-render cost: `useWindowSize` looks free at the call site but re-renders every consumer on every resize, so the throttling belongs inside the hook."

### `React.memo` & referential equality

**TL;DR**

`memo` skips a re-render only when **every prop is referentially equal** (`Object.is`, prop by prop); the instant a parent passes a fresh object, array, or arrow function it does nothing — which is why it usually drags `useMemo`/`useCallback` along, and why the whole trio is often cheaper to delete than to maintain.

**Say this in the interview**

> "`memo` changes a component's re-render rule from 'whenever my parent renders' to 'only when my props change by shallow reference comparison' — `Object.is` per prop. The catch is *referential* equality: the moment a parent passes an inline arrow, object, or array, the reference is new every render and `memo` does nothing, which is why it usually needs `useCallback`/`useMemo` around it to be worth anything. And `children` is a prop, so wrapping a component that takes children rarely helps. I treat `memo` as a measured optimisation, not a default — it costs a comparison and retained memory, and on a cheap leaf that's a net loss. My first move is usually to restructure: colocate state or pass the expensive subtree as `children` so it never re-renders in the first place. And on the React Compiler I'd delete most manual memoisation entirely."

### Code splitting & `lazy`/`Suspense`

**TL;DR**

`lazy(() => import('./X'))` tells the bundler to emit `X` as a **separate chunk** fetched on first render, and `Suspense` renders a fallback while it loads; you're not shrinking the app, you're **deferring the bytes the user doesn't need yet** — so split at route and interaction boundaries, not everywhere.

**Say this in the interview**

> "`lazy` plus `Suspense` is React's front end to the bundler's dynamic `import()`. The bundler cuts the lazily-imported module into its own chunk, and on first render `lazy` throws the import promise, which the nearest `Suspense` boundary catches to show a fallback until it resolves. The framing I hold onto is that this doesn't reduce total bytes — it defers the bytes you don't need yet — so I split at route and heavy-interaction boundaries, never per component, because over-splitting creates a request waterfall. Two things I always handle: chunk-load failures after a deploy, which need an error boundary since `Suspense` only catches the pending state; and the fallback flash, which I avoid by preloading on hover and wrapping route swaps in `startTransition` so the old screen stays put instead of flashing a spinner."

### Error boundaries

**TL;DR**

An error boundary is a **class** component with `getDerivedStateFromError`/`componentDidCatch` that catches errors thrown **during render/commit of its children** and shows a fallback instead of unmounting the whole tree — but it catches **nothing** from event handlers, async code, or the server.

**Say this in the interview**

> "An error boundary is a circuit breaker: a class component with `getDerivedStateFromError` and `componentDidCatch` that catches errors thrown while React renders or commits its children, and shows a fallback instead of letting one thrown error unmount the whole tree to a blank screen. The key limitation is scope — it only catches what happens on React's own call stack, so event handlers, `setTimeout`, promises, and SSR are *not* covered; those I wrap in `try/catch` and surface through state. It's still a class in React 19 because those two methods have no hook equivalent, though I'd usually reach for `react-error-boundary`. In practice I place boundaries around independent units — routes, widgets — so a broken chart doesn't blank the dashboard, I always log the `componentStack` to Sentry in `componentDidCatch`, and I pair them with `Suspense` so loading and error states are both covered."

### Refs & `forwardRef`

**TL;DR**

A ref is an **escape hatch to imperative DOM/instance access** that persists across renders without triggering one; `forwardRef` used to be required to pass a ref *through* your component to a child DOM node — but in **React 19 `ref` is just a regular prop**, so `forwardRef` is on its way out.

**Say this in the interview**

> "A ref is React's imperative escape hatch: a mutable `{current}` box that persists across renders but never triggers one. I use it for DOM access — focus, scroll, measurement, wiring a non-React library — and for render-invisible mutable values like a timer id. The rule I hold is: if changing it should update the screen, it's state, not a ref. Passing a ref *through* a component used to require `forwardRef`, but in React 19 `ref` is just a regular prop, so I'd write `function Input({ ref })` directly and treat `forwardRef` as deprecated. When I expose imperative behaviour to a parent, I use `useImperativeHandle` to hand out a curated API like `{open, close}` rather than the raw DOM node, so callers can't break the component's invariants. And the gotcha I always keep in mind is that refs are `null` during render and only populated at commit, so I read them in effects or handlers, never in the render body."

### HOCs

**TL;DR**

A higher-order component is a **function that takes a component and returns a wrapped component** with extra props/behaviour (`withAuth(Page)`); it was the pre-hooks way to share logic, and for **logic reuse hooks have replaced it** — but HOCs still earn their keep for cross-cutting *rendering* concerns like error/loading wrappers and instrumentation.

**Say this in the interview**

> "An HOC is a function that takes a component and returns a wrapped one with extra props or behaviour — the component-level version of a higher-order function, essentially a decorator. Before hooks it was how we shared stateful logic — `connect`, `withRouter` — but hooks replaced that use because they reuse logic without adding a wrapper to the tree, without ref and static forwarding, and with the dependencies visible at the call site instead of hidden in injected props. Where I still reach for an HOC is cross-cutting *rendering* concerns a hook can't express: wrapping a component in an error boundary, a loading or empty state, analytics, or feature-flag gating — anything that has to sit *around* the render. The bugs I watch for are refs, which land on the wrapper and must be forwarded; lost static methods, which I hoist; a missing `displayName` that makes DevTools unreadable; and never creating the HOC inside render, which makes a new type every render and remounts everything."

### React Compiler

**TL;DR**

The React Compiler is a **build-time tool** that reads your components, figures out what each render actually depends on, and **auto-inserts memoization** — making most hand-written `memo`/`useMemo`/`useCallback` obsolete, provided your code follows the Rules of React.

**Say this in the interview**

> "The React Compiler is a build-time transform that analyses each component's data flow and auto-inserts memoization at a finer grain than `useMemo` could — individual JSX elements and sub-expressions, not just whole values. The practical upshot is that it makes most hand-written `memo`, `useMemo`, and `useCallback` obsolete: I write plain function components and let it cache what's safe to cache. The catch is that it relies completely on the Rules of React — components and hooks must be pure — because it assumes purity to prove a value is reusable; if you mutate during render or read refs in render, it either bails or the ESLint plugin flags it. So it doesn't lower the bar on discipline, it raises it, and a lint warning becomes a performance signal. And it fails safe: anything it can't prove, it leaves un-optimized rather than miscompiling. It handles memoization; I still colocate state and pass `children` for the architectural wins."

### Server Actions

**TL;DR**

Functions marked `'use server'` that **run on the server but are callable from the client** — React handles the RPC for you. They're the **write/mutation** counterpart to RSC's read, wire straight into `<form action={fn}>` for **progressive enhancement** (they work before JS loads), and integrate with `useActionState`, `useFormStatus`, and `useOptimistic`. Critically: a Server Action is a **public POST endpoint** — you must authenticate and validate inside it.

**Say this in the interview**

> "Server Actions are async functions marked `'use server'` that run on the server but I can call from the client — React serializes the call and does the RPC for me, so there's no hand-written API route or client fetch. They're the write side of RSC: RSC reads data, actions mutate it. The feature I like most is progressive enhancement — wiring one to `<form action={fn}>` means the form submits and works before JS loads, then upgrades to a no-reload fetch after hydration — and React 19 gives me `useActionState`, `useFormStatus`, and `useOptimistic` for pending and optimistic UI. The thing I never forget, and that trips people up, is security: a Server Action is a public POST endpoint, so I authenticate and validate every argument inside it with a schema — I treat the args as hostile, because anyone can hit that endpoint directly."

### Testing React

**TL;DR**

Test **behaviour, not implementation.** React Testing Library's whole philosophy is to query the DOM the way a **user** does — by role, label, and text — and assert on what they see, so tests survive refactors. Testing internal state, instance methods, or "did `useState` get called" is the Enzyme-era anti-pattern that makes tests break on every rename while missing real bugs.

**Say this in the interview**

> "My rule is test behaviour, not implementation. With React Testing Library I query the DOM the way a user or screen reader does — by role, label, or text — and assert on what's visible, so the tests survive refactors: I can swap `useState` for `useReducer` and if the behaviour's the same, they stay green. I use `userEvent` rather than `fireEvent` because it simulates the full interaction, and I remember it's async in v14 so I await it. I'm deliberate about queries — `getBy` when it must exist, `queryBy` to assert something's absent, `findBy` for async content that appears later — and an `act` warning tells me an update escaped, usually an un-awaited promise, so I await a `findBy` instead. For network I use MSW to intercept at the network layer so my real data-fetching code actually runs. And I avoid big snapshots and test-id queries — they're brittle and prove little."
