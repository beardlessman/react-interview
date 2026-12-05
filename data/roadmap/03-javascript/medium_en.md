# JavaScript — Medium

### Closures

**TL;DR**

A closure is a function plus a **live reference** to the variables of the scope it was born in — not a snapshot. It's the mechanism behind private state, memoisation, `useState`, and the single most-repeated loop bug in the language.

**Say this in the interview**

> "A closure is a function together with a live reference to the variables in the scope where it was defined — and the key word is *reference*, not copy. When a function is created it keeps a link to its lexical environment, and that environment stays alive as long as the function is reachable, even after the outer function returned. That's how you get private state: a factory returns functions that share a variable nobody else can touch. It also explains the classic loop bug — `var` gives every iteration the same binding so all the callbacks log the final value, whereas `let` creates a fresh binding per iteration. The trade-off I keep in mind is memory: a long-lived closure pins whatever it captures, so an accidental capture of a big object is a real leak."

### `this` binding (4 rules)

**TL;DR**

`this` is neither lexical nor "the function" — it's decided **at call time by how the function is called**. Four rules, in priority order: `new` > explicit (`call`/`apply`/`bind`) > implicit (method call) > default. Arrow functions opt out of all four and inherit `this` lexically.

**Say this in the interview**

> "`this` isn't lexical and it isn't the function — it's set at the call site by how you call the function. I resolve it with four rules in priority order: `new` creates and binds a fresh object; `call`/`apply`/`bind` set it explicitly; a method call binds it to the receiver left of the dot; and a bare call falls back to `undefined` in strict mode or the global object in sloppy mode. The classic bug is losing the dot — assigning `obj.method` to a variable or passing it as a callback drops the receiver, so `this` becomes `undefined`. Arrow functions are the exception: they have no `this` of their own and inherit it lexically, which is exactly why they're the right tool inside callbacks and the wrong tool as object methods or constructors."

### `call` / `apply` / `bind` (+ polyfills)

**TL;DR**

All three set `this` explicitly. `call` and `apply` invoke **immediately** (differ only in how args are packaged — `apply` takes an array); `bind` is **lazy**, returning a new function permanently pinned to that `this`. Writing their polyfills is a classic interview because it forces you to prove you actually understand `this`.

**Say this in the interview**

> "`call`, `apply`, and `bind` all set `this` explicitly. `call` and `apply` invoke immediately and differ only in argument packaging — `apply` takes an array. `bind` is lazy: it returns a new function with `this` permanently pinned, plus optional leading arguments, so it's partial application for `this`. To polyfill `call` I stash the function as a temporary Symbol-keyed property on the context and invoke it, letting the normal method-call rule bind `this`; the Symbol avoids clobbering real properties. The subtle parts are all in `bind`: it must return a function that still works with `new` — where the fresh instance overrides the bound `this` but keeps the bound args — and binding twice is a no-op because `this` can only be fixed once. Practically, I avoid binding in render because it allocates a new reference every time and breaks memoisation."

### Prototypes & prototype chain

**TL;DR**

Every object has a hidden `[[Prototype]]` link to another object; a property read that misses walks *up* that chain until it hits `null`. That delegation chain — not classes — is JavaScript's real inheritance mechanism. `class` is sugar over it.

**Say this in the interview**

> "Every object has a hidden prototype link, and property *reads* that miss walk up that chain until `Object.prototype` and then `null`. That delegation is JavaScript's actual inheritance model — classes are just sugar over it. The distinction I'm careful about is `__proto__` versus `prototype`: `__proto__` is the link an instance has, while `prototype` is a property on a constructor function that becomes the instance's `__proto__` when you call it with `new`. The subtlety people miss is that only reads delegate — assignment always creates an own property and shadows, it never mutates the prototype. I put shared methods on the prototype so all instances share one function instead of allocating a copy each, and I never patch built-in prototypes in shared code because it's effectively a global and a performance deopt."

### Classes & inheritance

**TL;DR**

`class` is sugar over prototypes, but not *only* sugar — it adds semantics you can't cleanly hand-roll: `super`, non-enumerable methods, mandatory `new`, true `#private` fields, and a TDZ on the class binding. Inheritance wires up **two** chains at once — instances up the prototype chain, statics up the constructor chain.

**Say this in the interview**

> "`class` is sugar over the prototype system, but it adds semantics I'd struggle to reproduce by hand: methods are non-enumerable, calling without `new` throws, `#` fields are genuinely private, and the class binding is in a TDZ so I can't use it before its declaration. When I use `extends`, two chains get wired up — instances inherit methods up the prototype chain, and the subclass inherits static members up the constructor chain. The rule I never violate is calling `super()` before touching `this` in a derived constructor, because the parent constructor is what actually allocates `this`; using it earlier throws. Design-wise I reach for classes for stateful entities, but for sharing behaviour I lean on composition, because deep inheritance couples subclasses to parent internals and gets brittle fast."

### Objects, descriptors, getters/setters

**TL;DR**

Every property is really a **descriptor**: either a *data* descriptor (`value`, `writable`) or an *accessor* descriptor (`get`/`set`), each carrying `enumerable` and `configurable` flags. `obj.x = 1` just hides all of this by defaulting every flag to `true`; `Object.defineProperty` gives you the control the literal syntax conceals.

**Say this in the interview**

> "Under the hood every property is a descriptor — either a data descriptor with `value` and `writable`, or an accessor descriptor with `get`/`set` — plus `enumerable` and `configurable` flags. Literal assignment just creates a data property with all flags true, which is why people forget the flags exist. The gotcha I always flag is that `Object.defineProperty` defaults every unspecified flag to *false*, so a manually defined property is non-enumerable and won't show up in `Object.keys` or `JSON.stringify` unless you opt in. Getters and setters are accessor descriptors: they look like plain fields at the call site, which is great for validation and computed values but dangerous because they run on every access — including spread and serialization. And I remember `Object.freeze` is shallow, so nested objects still mutate."

### `Symbol` & well-known symbols

**TL;DR**

A `Symbol` is a guaranteed-unique, immutable primitive used as a non-colliding property key. **Well-known symbols** (`Symbol.iterator`, `Symbol.asyncIterator`, `Symbol.toPrimitive`, `Symbol.hasInstance`, `Symbol.toStringTag`) are the hooks the language itself calls, letting your objects plug into built-in syntax and operators.

**Say this in the interview**

> "Symbols do two things. They're unique primitive keys — every `Symbol()` is distinct even with the same description — so libraries can attach metadata to objects without colliding with user keys, and those keys are skipped by `JSON.stringify` and `Object.keys`, though they're still reachable via `getOwnPropertySymbols`, so it's obscurity, not privacy. The more interesting use is the well-known symbols: they're the language's official hooks. If I implement `Symbol.iterator`, my object works with `for…of`, spread, and destructuring; `Symbol.toPrimitive` lets me control coercion; `Symbol.toStringTag` sets the `toString` label. For shared symbols across modules I use `Symbol.for`, which dedupes through a global registry — but I namespace the key because that registry is global."

### Event loop, micro/macrotasks

**TL;DR**

JS runs one **macrotask** to completion, then **drains the entire microtask queue** before it's allowed to render or pick the next macrotask. Promises, `await` continuations and `queueMicrotask` are microtasks; `setTimeout`, I/O and events are macrotasks. "Micro beats macro, always" is the whole exam.

**Say this in the interview**

> "There's one thread and one stack, and the event loop feeds it from two queues. The rule I anchor on: run one macrotask to completion, then drain the *entire* microtask queue — including microtasks queued during the drain — and only then consider rendering and the next macrotask. Promises, `await` continuations and `queueMicrotask` are microtasks; `setTimeout` and events are macrotasks, so a resolved promise always fires before a zero-delay timer. Practically, `setTimeout(0)` isn't zero — it's clamped to about 4ms and it sits behind every microtask. And rendering only happens between macrotasks, so a runaway microtask loop freezes the page while a self-rescheduling `setTimeout` doesn't. Node reorders this with `process.nextTick` and phase-based macrotasks, which I'd call out if we're talking server-side."

### Promises (states, chaining)

**TL;DR**

A promise is a **single-shot** container for a future value in one of three states — *pending*, *fulfilled*, *rejected* — that transitions **at most once** and is immutable after. `.then` returns a **new** promise; what you *return* from a handler becomes the next link's value, and what you *throw* becomes its rejection.

**Say this in the interview**

> "A promise is a single-shot box for a future value with three states — pending, fulfilled, rejected — that transitions at most once and then is immutable, and its handlers always fire asynchronously as microtasks, which kills the sync/async ambiguity callbacks have. The engine of it is chaining: `.then` returns a *new* promise, so whatever I return becomes the next value, returning a promise makes the chain wait and flatten, and throwing jumps to the next `.catch`. Two things I'm careful about: `fetch` only rejects on network failure, so I check `res.ok` and throw for HTTP errors; and I prefer a downstream `.catch` over the two-argument `.then(onF, onR)`, because in the two-arg form the error handler can't catch a throw from the success handler — they're siblings. And every chain needs a terminal `.catch`, or I get an unhandled rejection."

### `Promise.all/allSettled/race/any`

**TL;DR**

Four combinators over an iterable of promises: **`all`** = every value or the first rejection (fail-fast); **`allSettled`** = wait for everything, never rejects; **`race`** = first to *settle* (fulfil **or** reject); **`any`** = first to *fulfil*, else an `AggregateError`. Picking the wrong one is a correctness bug, not a style choice.

**Say this in the interview**

> "I pick by two questions: do I need all the results or just one, and does a failure end it early. `all` waits for every value but is fail-fast — the first rejection rejects the whole thing, though importantly it doesn't cancel the others, they keep running. `allSettled` waits for everything and never rejects, so it's my choice when I want partial success and to report which ones failed. `race` settles on whichever finishes first *including a rejection*, so it's the timeout primitive; `any` is the one that waits for the first *success* and only rejects, with an `AggregateError`, if they all fail. The traps I watch for: `race` firing on a fast rejection, `allSettled` making `try/catch` pointless because it never throws, and `race([])` hanging forever. If cancellation actually matters, I wire an `AbortController` in, since promises don't cancel themselves."

### async / await + error handling

**TL;DR**

`async`/`await` is not concurrency, it's *sequencing sugar over promises*: `await` suspends the function and hands control back to the event loop, resuming as a microtask. `try/catch` finally makes async errors behave like sync ones — but only if you actually `await` the thing inside the `try`.

**Say this in the interview**

> "I think of `await` as `.then()` with better ergonomics — it suspends the async function and schedules the rest as a microtask, so the thread's never blocked, only that function is. The mistake I watch for is accidental serialisation: if three requests don't depend on each other I use `Promise.all`, not three sequential `await`s. For errors, `try/catch` around awaited code behaves just like synchronous throw/catch — with one gotcha: inside a `try`, `return somePromise()` escapes the catch because the function has already unwound, so if I need the catch to fire I write `return await`. And I never use `forEach` with async callbacks — it doesn't await — I use `for...of` for sequential or `Promise.all(map(...))` for parallel."

### Debounce & throttle

**TL;DR**

Both cap how often a function runs, but with opposite promises: **debounce** waits for the storm to end and fires *once* ("run after they stop"); **throttle** fires at a *steady rate* during the storm ("run at most once every N ms"). Pick by asking whether you care about the *final* state or a *sampled* stream of it.

**Say this in the interview**

> "They both rate-limit, but the promise is opposite. Debounce says 'wait until the calls stop, then run once' — perfect for search-as-you-type or autosave, where I only care about the final value. Throttle says 'run at most once every N milliseconds while calls keep coming' — perfect for scroll or drag, where I want a steady stream of samples. Both are closures over a timer; the details I get right are preserving `this` and `arguments` with `apply` so it works as an event handler, and exposing `cancel`/`flush`. In React I memoise the debounced function so it survives re-renders — a fresh instance each render resets the timer and it never fires. And for anything that drives rendering I throttle with `requestAnimationFrame` instead of a fixed interval, because rAF matches the refresh rate and pauses in background tabs."

### AbortController & cancellation

**TL;DR**

You can't cancel a promise — a promise is a *value that already exists*, not an operation you can stop. `AbortController` is the platform's cancellation *token*: you hand its `signal` to an async operation, call `controller.abort()`, and the operation rejects with an `AbortError`. It's the same primitive for cancelling `fetch`, auto-removing event listeners, and timing things out.

**Say this in the interview**

> "Promises can't be cancelled because a promise is a value that's already in flight, not a handle on the operation. The platform's answer is `AbortController`: I create one, pass its `signal` into `fetch` or `addEventListener`, and calling `abort()` makes the operation reject with an `AbortError` and detaches any listeners wired to that signal. I lean on it hardest for stale requests — in a React effect I create a controller and return `() => controller.abort()` so a request for an old `id` can't resolve into state after the prop changed. Two things I'm careful about: I treat `AbortError` as expected, not as an error to show the user; and I remember that aborting frees the client but doesn't guarantee the server didn't already do the work, so anything with a side effect still needs to be idempotent. `AbortSignal.timeout` and `AbortSignal.any` let me compose a user-cancel with a timeout cleanly."

### Currying & partial application

**TL;DR**

**Currying** turns `f(a, b, c)` into `f(a)(b)(c)` — a chain of one-argument functions. **Partial application** just pre-fills *some* arguments and returns a function wanting the rest. They're related but not the same thing, and interviewers love that most candidates use the words interchangeably.

**Say this in the interview**

> "Currying converts an n-argument function into a chain of unary functions — `f(a)(b)(c)` — while partial application just pre-fills some arguments and returns a function that wants the rest. `bind` is partial application, not currying. In practice I implement the variadic version: the wrapper collects arguments and compares them against `fn.length`, calling through once it has enough. Two things I watch for: `fn.length` stops counting at the first default or rest parameter, so I always accept an explicit arity override — and I spread into a new args array rather than mutating, because otherwise reusing a partially-applied function corrupts it. The real-world value is specialisation with data-last arguments, and the cost is a closure allocation per step plus worse stack traces, so I keep it out of hot loops."

### Composition (`pipe`/`compose`)

**TL;DR**

Composition builds a big function out of small ones by feeding each output into the next input. `pipe` reads left-to-right in data-flow order; `compose` reads right-to-left in math order. Same machine, opposite direction.

**Say this in the interview**

> "Composition chains unary functions so each output feeds the next input. I implement both as a one-line reduce — `pipe` uses `reduce` and reads left-to-right in the order things happen, `compose` uses `reduceRight` and reads right-to-left to mirror `f(g(x))`. The seed is the input argument, not zero, which is the bug people hit live. The real constraint is that every stage must be unary, so I curry config-taking functions into unary shape first, and the value threading through is a single object if I need to carry state. In practice I default to `pipe` because it matches how I describe a process, I add a `tap` for logging so I don't lose debuggability, and I use an async variant that awaits each stage — otherwise a promise leaks straight into the next function."

### Pure functions & immutability

**TL;DR**

A pure function returns the same output for the same input and touches nothing outside itself; immutability means you never mutate existing data, you produce new data. Together they make code cacheable, testable, and safe to reason about — which is exactly why React, Redux, and every FP toolkit are built on them.

**Say this in the interview**

> "Pure means deterministic and side-effect-free — same input, same output, and it touches nothing outside itself. Immutability is how I enforce that: I never edit data I'm handed, I produce a new value. The detail people miss is that `const` only freezes the binding, not the object, and spread copies are shallow — nested objects are still shared by reference, which is what breaks Redux reducers and React's memoization. For deep updates I either copy along the whole path or use Immer, which gives me a mutable-looking draft but produces immutable state with structural sharing, so untouched branches keep their reference and `===` checks skip re-renders. I keep the core pure and push side effects — network, DOM, the clock — out to the edges, and I'm pragmatic about local mutation in hot loops as long as it isn't observable from outside."

### Memoization

**TL;DR**

Memoization caches a pure function's result keyed by its arguments, so the second call with the same input is a map lookup instead of a recomputation. It trades memory for time, and it's only correct when the function is pure and the key uniquely identifies the inputs.

**Say this in the interview**

> "Memoization caches results keyed by arguments so a repeat call is a lookup. It's a memory-for-time trade that's only correct when the function is pure and the key captures every input. Implementing it, the two things I'm careful about: I check `cache.has(key)` not the truthiness of `get`, because a cached `0` or `false` would otherwise recompute forever; and I use `fn.apply(this, args)` so methods keep their receiver. The naive `JSON.stringify` key is order-sensitive and drops `undefined`, so when the argument is an object I prefer a `WeakMap` keyed by reference — it's O(1) and lets entries get garbage-collected when the argument dies. And a real cache needs eviction — an unbounded `Map` is a memory leak — so I bound it with LRU. For async I cache the promise, not the value, so concurrent identical calls dedupe."

### Iterators & iterables

**TL;DR**

An **iterable** is any object with a `[Symbol.iterator]()` method; an **iterator** is the object it returns, with a `next()` that yields `{ value, done }`. `for...of`, spread, and destructuring are all just sugar over this protocol — implement it and your object works everywhere they do.

**Say this in the interview**

> "An iterable has a `[Symbol.iterator]` method; the iterator it returns has `next()` giving `{ value, done }`. Everything that loops — `for...of`, spread, destructuring, `Array.from`, `Promise.all`, `new Map()` — is just sugar over that protocol, so if I implement it my object works with all of them. The cleanest way to make something iterable is a generator method for `[Symbol.iterator]`, because I get `next`, lazy evaluation, and the optional `return()` cleanup hook for free — and `return()` matters, it's what runs on an early `break` so resources get released. Two distinctions I'd flag: plain objects aren't iterable, only array-like or via `Object.entries`; and a generator is a one-shot iterator that returns itself, so looping it twice gives nothing, whereas `Map` and `Set` hand back a fresh iterator each time."

### Modules (ESM vs CJS)

**TL;DR**

CommonJS (`require`) is **synchronous, dynamic, and copies values**; ES Modules (`import`) are **asynchronous, static, and export live bindings**. The static, live-binding nature of ESM is what makes tree-shaking and top-level `await` possible — and what makes mixing the two painful.

**Say this in the interview**

> "CommonJS is synchronous and dynamic — `require` is a function call that runs at runtime and hands you a copy of the exports at that moment. ES Modules are static and asynchronous — the engine parses all the imports before executing, builds the dependency graph, and wires up live bindings, which are read-only views onto the exporter's variables, so you see later mutations, not a snapshot. That static graph is exactly what enables tree-shaking, parallel loading, and top-level await. The interop trap is that a CJS file can't `require` an ESM module because ESM is async — you need dynamic `import()`, which is also how I do conditional and lazy loading for code-splitting. And circular dependencies are where they diverge sharply: CJS quietly returns a half-built exports object, while ESM gives a clear temporal-dead-zone error."

### Web Workers

**TL;DR**

A Web Worker runs JavaScript on a **separate OS thread** with its own event loop, so heavy CPU work never blocks the main thread that paints and handles input. It has no DOM access; you talk to it only through `postMessage`, which copies (or transfers) data across the thread boundary.

**Say this in the interview**

> "A Web Worker is a real second thread with its own event loop, so CPU-heavy work runs in parallel instead of blocking the main thread that paints and handles input. The constraints define the tool: no DOM access, and communication only through `postMessage`, which by default deep-copies data with the structured clone algorithm. That copy is the hidden cost — for large payloads I use transferable objects like `ArrayBuffer`, passing them in the transfer list so ownership moves with zero copy, though that neuters the buffer on my side, or `SharedArrayBuffer` with `Atomics` when I need genuinely shared memory. I reach for workers on CPU-bound work — parsing megabytes of JSON, image processing, big sorts — never for I/O, which is already async, and never for tiny tasks where the messaging overhead exceeds the work. In production I pool and reuse workers rather than spawning per task, and I often wrap the message protocol with Comlink so it reads like a normal async call."

### WeakMap & WeakSet

**TL;DR**

`WeakMap`/`WeakSet` hold their keys **weakly**: if the only reference to a key object is the one inside the WeakMap, the garbage collector is free to remove it. That makes them the correct tool for attaching data to objects you don't own the lifecycle of — no manual cleanup, no leaks.

**Say this in the interview**

> "A `WeakMap` holds its keys weakly — the entry doesn't count as a reference for the garbage collector, so when nothing else points to the key object, the whole entry is collected automatically. That makes it the right tool for attaching data to objects whose lifecycle I don't own: metadata on DOM nodes, per-instance private state, or an object-keyed cache. The equivalent `Map` would hold every key strongly and leak, because the Map keeps them reachable forever. The constraints follow from the weakness: keys must be objects, and it's deliberately not iterable and has no `size` — if you could enumerate it, GC timing would become observable and non-deterministic, which the language won't allow. Two things I'm careful about: only the *key* is weak, so a value that references its key can still keep things alive; and collection timing is non-deterministic, so I never build logic that assumes prompt cleanup."

### Regular expressions

**TL;DR**

A regex is a tiny **backtracking state machine** that walks a string trying to match a pattern. Ninety percent of interview regex is knowing the flags, the difference between `test`/`exec`/`match`/`matchAll`, and that a badly-nested quantifier can hang your main thread for seconds (**catastrophic backtracking**).

**Say this in the interview**

> "I think of a regex as a backtracking state machine that walks the string. The things I'm precise about: the `g` flag makes the regex *stateful* via `lastIndex`, so reusing a `/g` regex with `.test()` in a loop gives alternating results — that's the classic bug. To get every match *with* capture groups I use `matchAll`, because `match` drops groups once `/g` is set. I lean on named groups and lookarounds for readability, and I always add the `u` flag when Unicode or emoji are in play, otherwise `.` and `\w` work on UTF-16 code units. The failure mode I actively watch for is catastrophic backtracking — nested quantifiers like `(a+)+` go exponential and on user input that's a ReDoS denial-of-service. And I won't parse nested structures like HTML with a regex; that's a parser's job."

### `structuredClone` & deep clone

**TL;DR**

`structuredClone()` exposes the browser's **structured clone algorithm** (the one `postMessage` has always used) as a synchronous call: it copies cycles, `Map`, `Set`, `Date`, typed arrays and shared references correctly — but it **drops prototypes, functions and symbols**, so it deep-clones *data*, not *objects*.

**Say this in the interview**

> "`structuredClone` is the structured clone algorithm — the same thing `postMessage` and IndexedDB use — exposed as a direct call. That framing predicts its behaviour: anything that could meaningfully exist in another JS realm survives, so `Map`, `Set`, `Date`, typed arrays, cycles and even shared references all clone correctly. Anything tied to *this* realm doesn't: functions throw `DataCloneError`, and — the one people miss — prototypes are dropped, so a class instance comes back as a plain object with no methods and `instanceof` false. It's strictly more correct than `JSON.parse(JSON.stringify())`, which silently turns Dates into strings, `NaN` into `null`, and drops `undefined`. But I wouldn't claim it's faster — for plain JSON-shaped data the JSON round-trip is often quicker, and `structuredClone` is synchronous, so cloning a big graph blocks the main thread. Mostly, if I reach for a deep clone at all, I ask first whether I should be sharing structure instead of copying it."

### Numbers, `BigInt`, floating point

**TL;DR**

Every JS `number` is an IEEE-754 double: 64 bits, ~15–17 significant decimal digits, and it **cannot exactly represent most decimals** (that's why `0.1 + 0.2 !== 0.3`) or integers beyond 2⁵³. `BigInt` fixes the integer limit but not the fractions; for money you use integer minor units or a decimal library.

**Say this in the interview**

> "JavaScript has a single number type — a 64-bit IEEE-754 double — so there are two limits I design around. First, precision: most decimals like `0.1` can't be represented exactly in binary floating point, which is why `0.1 + 0.2` comes out as `0.30000000000000004`. It's not a JS bug; any language with doubles behaves identically. So I never compare floats with `===` — I use an epsilon — and for money I work in integer minor units like cents, or a decimal library, and only format at the very edge with `Intl.NumberFormat`. The second limit is integer safety: integers are exact only up to 2⁵³ minus one, so large 64-bit IDs from a backend have to travel as strings, otherwise `JSON.parse` silently corrupts them. When I genuinely need exact math above that range I use `BigInt`, keeping in mind it's integer-only, doesn't mix with `Number` in arithmetic, and won't `JSON.stringify`. And I avoid `toFixed` for rounding — it's string formatting with its own float artifacts."
