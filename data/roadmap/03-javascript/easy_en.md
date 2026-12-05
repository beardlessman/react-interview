# JavaScript — Easy

### `var` / `let` / `const`, scope, hoisting, TDZ

**TL;DR**

All declarations are hoisted; the difference is what they're **initialised to**. `var` is initialised to `undefined` at scope entry, `function` to the whole function, and `let`/`const` to *nothing at all* — which is what the Temporal Dead Zone is.

**Say this in the interview**

> "All three are hoisted — the difference is initialisation. When the engine enters a scope it creates every binding first: `var` gets initialised to `undefined`, function declarations get their function object, and `let`/`const`/`class` get created but left *uninitialised*. Reading one in that window throws a `ReferenceError` — that's the Temporal Dead Zone. So 'let isn't hoisted' is wrong; it's hoisted but unreachable, which you can prove because a `let` in a block shadows an outer variable even *before* its declaration line. The TDZ exists so `const` can actually mean 'never observably unassigned'. In practice I default to `const`, use `let` when I need reassignment, and never `var` — mainly because `var`'s single function-scoped binding is what makes the classic `setTimeout`-in-a-loop print `3 3 3`."

### Data types & coercion (`==` vs `===`)

**TL;DR**

`===` compares type *and* value with no conversion; `==` runs the **Abstract Equality** algorithm, which coerces both sides toward **number** (except for `null`/`undefined`, which only equal each other). Coercion isn't random — it's a short, learnable set of rules, and knowing them is what separates "avoid `==`" cargo-culting from actually understanding the language.

**Say this in the interview**

> "`===` compares type and value directly. `==` runs Abstract Equality, which coerces toward number — with two special cases worth memorising: `null` and `undefined` equal each other and nothing else, and objects are converted via `ToPrimitive` before comparison. That's why `[] == false` is true: `[]` becomes `''`, which becomes `0`, and `false` becomes `0`. My rule is `===` everywhere, with the one deliberate exception of `x == null` as a nullish check — it's idiomatic and unambiguous. The thing I'd flag to a teammate is that equality and *relational* comparison use different algorithms: `null == 0` is false, but `null >= 0` is true, because `>=` does a plain numeric conversion. And `NaN` isn't equal to itself, which is why `Number.isNaN` and `Object.is` exist."

### Destructuring, spread, rest

**TL;DR**

Destructuring pulls values *out* by shape; spread scatters values *out* into a new list/object; rest gathers the *remainder* *in*. `...` on the left of `=` is rest (gather), on the right it's spread (scatter) — and every one of them is **shallow**.

**Say this in the interview**

> "Destructuring, spread, and rest are three tools in two directions. Destructuring pattern-matches shape to pull values out — by key for objects, by iteration for arrays — with renames and defaults, where defaults only apply when the value is strictly `undefined`, not `null` or zero. Spread scatters an object's own enumerable properties or an iterable's elements into a new literal, last-wins for objects. Rest is the inverse — it gathers leftovers and must come last. The thing I always call out is that all of this is shallow: `{...obj}` is a one-level copy, nested objects stay shared, and it drops the prototype, so it's not a real clone of a class instance — for that I'd use `structuredClone`. And I avoid spreading inside a reduce because it's quietly O(n²)."

### Optional chaining & nullish coalescing

**TL;DR**

`?.` short-circuits to `undefined` the instant a reference is null/undefined instead of throwing; `??` supplies a fallback **only** for null/undefined — unlike `||`, which also fires on `0`, `''`, `false`, and `NaN`. Together they retire the `a && a.b && a.b.c` dance and the classic `x || default` bug.

**Say this in the interview**

> "Both operators key off the same idea — is a value null or undefined. Optional chaining guards access: `a?.b` returns `undefined` the moment `a` is nullish and short-circuits the entire rest of the chain, so I don't need the old `a && a.b && a.b.c` ladder. Nullish coalescing guards values: `x ?? fallback` only substitutes when `x` is null or undefined. The key difference from `||` is that `||` uses falsiness, so it wrongly replaces `0`, empty string, and false — the classic bug is `config.port || 8080` clobbering a valid port of zero, where `??` keeps it. I lean on `?.` for genuinely optional data, but I'm careful not to sprinkle it over data that should always exist, because that hides real nulls and turns a crash into a silent failure downstream."

### `Map` / `Set` vs objects/arrays

**TL;DR**

Use `Map` when keys aren't strings or you need ordered, size-aware, frequently-mutated key/value storage; use `Set` for uniqueness and O(1) membership. Objects are *records* with a known shape; arrays are ordered lists. Reaching for `{}` as a general-purpose hash map is the default that quietly bites.

**Say this in the interview**

> "I split them by intent: objects and arrays are structures with meaning — a record, a list — while `Map` and `Set` are general collections. My default rule is: the moment keys aren't fixed strings, or I need frequent add/delete, ordered iteration, or a real size, I use a `Map`. A plain object is a poor dictionary because keys are stringified — `1` and `'1'` collide, every object key becomes `'[object Object]'` — and it inherits prototype keys, so `'toString' in obj` is a false positive. `Map` uses SameValueZero and preserves insertion order, which objects don't for integer-like keys. `Set` gives me O(1) membership instead of `includes`'s O(n). And `WeakMap` is my go-to for caching data against an object without leaking memory, since entries are collected with their keys."

### Callbacks & callback hell

**TL;DR**

A callback is a function you hand to someone else to call later. "Callback hell" is the pyramid you get when you sequence async steps by nesting — but the deep problem isn't indentation, it's **inverted control**: you've trusted a third party to call your function exactly once, with the right arguments, and to not swallow your errors.

**Say this in the interview**

> "A callback is just a continuation — you pass a function to be invoked later because the value isn't ready yet. Callback hell is what you get sequencing dependent async steps by nesting, but I'd push back on the framing: the indentation is cosmetic. The real problems are inversion of control — you're trusting someone else's code to call your function exactly once, with the right args, and not eat your errors — and the fact that `try/catch` can't catch a throw from an async callback because the stack has already unwound, which is why Node uses error-first `(err, data)` and you must forward `err` at every level. Promises exist to fix exactly that: single settlement, immutable, always async, with errors flowing to `.catch`. I'd still keep callbacks for multi-shot things like event listeners, where a single-shot promise doesn't fit."

### Higher-order functions

**TL;DR**

A higher-order function takes a function as an argument, returns a function, or both. That's it — but it's the mechanism behind every callback, every decorator, every hook, and every middleware you've ever written.

**Say this in the interview**

> "A higher-order function either takes a function, returns one, or both — and the reason that matters is inversion of control: `map` owns the loop, I own the transform. The pattern I actually use day to day is the decorator: a function that takes a function and returns an enhanced one, so I can add retries or memoization or logging without touching the original. The two things I'm careful about there are that the wrapper must be a regular function, not an arrow, so `fn.apply(this, args)` correctly forwards `this` when I wrap a method — and that I forward the rest args and return the result, because dropping the return value is the classic silent bug. The trade-off is debuggability: every layer adds a stack frame and hides the original function's name."
