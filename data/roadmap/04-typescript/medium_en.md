# TypeScript — Medium

### Functions & overloads

**TL;DR**

Overloads let you expose several **public call signatures** backed by one **implementation signature** (which callers never see); they exist to express "these input shapes map to these *different* output types," but they're clumsier and less honest than a union or generic, so reach for them last.

**Say this in the interview**

> "Overloads let me publish several call signatures over one implementation, and the key subtlety is that the implementation signature is private — callers only see the overloads, so a call that only matches the impl signature won't type-check. TS also picks the first compatible overload in source order, not the best fit, so I order specific signatures before general ones. I reach for overloads only when the *input value* selects an unrelated output type and there's no indexable relationship — like the DOM's `createElement`. Most of the time a generic with a constraint and a lookup type, or a single union signature, expresses the same thing more honestly and doesn't let the public contract drift from the body. Overloads are my last resort, not my first."

### Narrowing & type guards

**TL;DR**

Narrowing is TS following your *runtime* control flow (`typeof`, `in`, `instanceof`, truthiness, equality) to shrink a broad type to a specific one inside a branch; a **user-defined type guard** (`x is Foo`) lets you package that logic into a reusable function — but it's a **promise you make**, not a check TS verifies.

**Say this in the interview**

> "Narrowing is TS reading my runtime control flow — `typeof`, `in`, `instanceof`, truthiness, equality — and shrinking a broad type inside each branch, so I don't cast after a check because the compiler already knows. When I need reusable narrowing I write a type guard returning `x is T`, but the key thing I stress is that TS *trusts* that function without verifying the body, so a guard can lie and reintroduce runtime unsafety — that's why for real boundaries like network data I use a validator like Zod that actually checks. A few traps I keep in mind: `typeof null` is `'object'`, truthiness narrowing drops legitimate `0` and empty string, and narrowing resets across `await` or a closure for `let` variables because the compiler can't prove they didn't change."

### Discriminated unions

**TL;DR**

A discriminated (tagged) union is a set of object types sharing a single **literal** field (`kind`, `status`, `type`) that the compiler uses to narrow the whole union in a `switch`/`if`; it's the single best pattern in TS for modelling state, because it makes **impossible states unrepresentable** and gives you compile-time exhaustiveness.

**Say this in the interview**

> "A discriminated union is a set of object shapes sharing one literal tag field — `status`, `kind`, `type` — that the compiler narrows on. I reach for it to model anything with distinct states, like a fetch result, because it makes impossible states unrepresentable: `data` only exists on the success member, `error` only on the error member, so I can't accidentally have both. That replaces the bag-of-booleans anti-pattern where loading, data, and error are all optional and the UI has to defend against nonsense combinations. The feature I lean on hardest is exhaustiveness: in the `switch` default I assign the value to a `never`, so if someone adds a new state and forgets a case, it fails to compile. The one requirement is that the discriminant has to be a literal type — a widened `string` won't narrow."

### `unknown` vs `any` vs `never`

**TL;DR**

`any` is the **opt-out** (turns off checking, contagious, dangerous); `unknown` is the **safe top type** (accepts anything but forces you to narrow before use); `never` is the **bottom type** (no value at all — the return of a throw, the empty union, the "this can't happen" branch).

**Say this in the interview**

> "`any` turns off the type checker — it accepts anything and then lets you do anything with it, and it's contagious, so one `any` at a boundary silently spreads unsafety across a module. `unknown` is the safe version of that: it also accepts any value, but it won't let me touch it until I narrow with `typeof`, a guard, or validation. So my rule is: anywhere I'm tempted to write `any` — `JSON.parse`, `fetch`, a `catch` clause — I use `unknown` instead. `never` is the opposite end: the bottom type, a value that can't exist. It's what a throwing function returns, it disappears from unions but takes over intersections, and it's assignable to everything while nothing's assignable to it — which is precisely what makes the `never` exhaustiveness check catch a missing switch case at compile time."

### Generics

**TL;DR**

Generics are **type-level parameters**: they let a function or type preserve the *relationship* between inputs and outputs (identity of type flows through) instead of collapsing everything to `any`; the skill is putting the type parameter where inference can *capture* it from the arguments, not making callers spell it out.

**Say this in the interview**

> "Generics are type-level parameters — they let a function keep the relationship between its inputs and outputs instead of flattening everything to `any`. `first<T>(arr: T[]): T` says the element type that goes in is the type that comes out, and the compiler infers `T` from the argument, so callers rarely spell it out. The design principle I apply is that a good type parameter appears in *multiple* positions — it's connecting them; if it only shows up once, it's relating nothing and I'd use a concrete type. I also make sure the parameter sits where inference can capture it from the arguments, because a generic that forces callers to annotate is usually misplaced. And I remember they're erased at runtime — there's no reflecting on `T`, so any runtime decision needs an actual value."

### Generic constraints & defaults

**TL;DR**

A **constraint** (`<T extends U>`) is a *lower bound on capability*: it restricts what callers may pass **and** unlocks `U`'s members inside the body. A **default** (`<T = U>`) is unrelated — it's the fallback `T` becomes when inference finds nothing. One narrows the door; the other fills in a blank.

**Say this in the interview**

> "I think of a constraint as a lower bound on capability — `<T extends { length: number }>` lets callers pass anything with a `length`, and in return the body is allowed to read `length`. The subtlety I always flag is that the constraint gates *entry* but doesn't widen the inferred type: pass a string literal and `T` stays that literal, not the constraint. A default is a completely different tool — `<T = string>` is just what `T` falls back to when inference has nothing to go on, and it only fires if no argument pinned `T` first. You can use both together. And I remember all of this is erased: a constraint is a compile-time gate, not a runtime guard, so anything crossing a real boundary still needs validating with actual code."

### Utility types (Partial/Pick/Omit/Record…)

**TL;DR**

Utility types are just the standard library's pre-built **mapped and conditional types**: `Partial`, `Pick`, `Omit`, `Record` *derive* a variant of a type you already have instead of you re-declaring the shape. They're pure compile-time transforms — none of them exist or validate anything at runtime.

**Say this in the interview**

> "Utility types are the standard library's pre-built mapped and conditional types — they let me keep one source-of-truth type and derive the variants: `Partial` for a patch, `Omit` for a public DTO, `Record` for a lookup. I lean on them so derived types can't drift from the base. The gotcha I always call out is that `Omit`'s key argument is `keyof any`, not `keyof T`, so it won't catch a typo'd key — `Pick` will, because it's constrained to real keys, so I prefer `Pick` when the keep-list is small. And I'm clear that all of this is erased: `Readonly` and `Partial` are compile-time only, they don't freeze or validate anything, so untrusted input still gets a real runtime check at the boundary."

### `keyof` & `typeof`

**TL;DR**

`keyof T` produces the **union of `T`'s property keys** as a type; `typeof value` **lifts a runtime value up into the type world**. Chained as `keyof typeof obj`, they let a type track a real object instead of you hand-maintaining a parallel union that drifts.

**Say this in the interview**

> "`keyof` gives me the union of a type's keys, and `typeof` — in type position — lifts a runtime value into the type world; it's a type query, totally separate from the JavaScript `typeof` operator that returns a string. The pattern I use constantly is `keyof typeof someConst` so a key union is derived *from* the real object and can't drift from it, and with `as const` I can pull the value union out too via `typeof OBJ[keyof typeof OBJ]`. The gotcha I'd flag is that `keyof` on an index signature is `string | number`, not `string`, because JS coerces numeric keys. And I keep in mind it's all erased — it describes a shape, it doesn't verify one, so untrusted input still needs a runtime check."

### Indexed access types

**TL;DR**

`T['key']` looks up the *type* of a property exactly the way `obj['key']` looks up a *value* — and because the index is itself a **type**, you can index with a union (`T['a' | 'b']`) or with `keyof`/`number` to extract member types without ever duplicating them.

**Say this in the interview**

> "Indexed access is `T['key']` — it reads a property's *type* the way bracket access reads a value, and because the index is a type I can pass a union or `keyof` and get a union back. The form I use most is `typeof arr[number]` over an `as const` array to derive a union straight from the data, so there's one source of truth. Two things I keep straight: `T[keyof T]` gives me the *value* types while `keyof T` gives the *keys*, and `arr[number]` means 'any element' whereas `arr[0]` is specifically the first slot, which matters for tuples. I'd also flag `noUncheckedIndexedAccess`, because by default an index lookup hides the `undefined` that's genuinely possible at runtime — and none of this validates anything, so external data still needs a real guard."

### Declaration files (`.d.ts`)

**TL;DR**

A `.d.ts` file is **types with no implementation** — the contract layer that lets TypeScript understand JavaScript it can't see the source of. `declare` means "trust me, this exists at runtime," and that word is also the whole risk: a hand-written declaration is an *unverified promise*, not a proof.

**Say this in the interview**

> "A `.d.ts` is types without implementation — it's how TypeScript understands JavaScript it can't see, whether that's a global from a script tag or an untyped npm package. The keyword is `declare`, and I treat it as a promise the compiler can't verify, so I prefer libraries that generate their declarations from source with `declaration: true` rather than maintaining a separate file that drifts. Two things I keep straight: a file is a *module* only if it has a top-level import or export — otherwise its declarations are global, which explains most 'why isn't this applying' bugs — and augmentation works through *interface merging*, so I can reopen `express`'s `Request` to add a `user` field, but I can't extend something a library exposed as a `type` alias. For genuinely untyped modules I write the real shape rather than a bare `declare module` that turns the whole thing into `any`."

### Decorators

**TL;DR**

A decorator is a **function that observes or replaces a declaration at definition time** — it runs once when the class is defined, not per instance. The catch nobody warns you about: there are now **two incompatible decorator systems** — TypeScript's legacy `experimentalDecorators` (what Angular, NestJS, TypeORM use) and the TC39 **Stage 3** standard (TS 5.0+, the default going forward). They have different signatures and do not mix.

**Say this in the interview**

> "A decorator is a function that runs at class-definition time to observe or replace a declaration — it fires once, not per instance. The thing I'd flag immediately is that there are two incompatible systems: TypeScript's legacy `experimentalDecorators`, with a `target/key/descriptor` signature and `emitDecoratorMetadata`, and the TC39 Stage 3 standard that shipped in TS 5.0 with a `value/context` signature and no metadata emit. That distinction is load-bearing because Angular, NestJS, and TypeORM are built on the legacy metadata reflection, so they can't move to standard decorators yet — meanwhile new framework-agnostic code should use Stage 3. The other detail I keep straight is application order: stacked decorators apply bottom-up, like function composition. And I use them sparingly, because they move behaviour off-screen into an annotation, which is powerful for cross-cutting concerns and painful to debug for anything else."

### `tsconfig` deep dive

**TL;DR**

`tsconfig.json` answers three separate questions people constantly conflate: **which files** to include, **how strictly** to check them, and **what to emit**. Most `tsconfig` pain is mixing a *checking* flag with an *emit* flag — and the single biggest footgun is `module`/`moduleResolution`, which decides whether your imports even resolve.

**Say this in the interview**

> "I read `tsconfig` on three axes: input — which files; checking — how strict; and output — what gets emitted. Most confusion comes from mixing them. The flag I watch hardest is `moduleResolution`: `bundler` for a Vite or webpack app because it does extension-less node-style lookup like the bundler does, and `nodenext` for code Node executes directly so extensions and `package.json` exports maps are honoured. And I'm careful that `paths` aliases are a type-check-only convenience — `tsc` never rewrites them into the emitted JavaScript, so the bundler has to mirror every alias or it works in the editor and crashes at runtime. Beyond that I turn on `strict`, add `noUncheckedIndexedAccess` because `strict` doesn't include it, enable `skipLibCheck` for build speed knowing it hides dependency type bugs, and set `noEmit` when the bundler owns the build."

### `strict` mode & flags

**TL;DR**

`strict: true` is not one flag, it's an **umbrella** that turns on ~8 independent checks — the important ones being `strictNullChecks` (null/undefined stop being assignable to everything) and `noImplicitAny` (untyped values error instead of silently becoming `any`). Without strict, TypeScript is a linter that lies to you; with it, the types actually mean something.

**Say this in the interview**

> "`strict` is a meta-flag — it switches on about eight independent checks. The one that matters most is `strictNullChecks`: without it, `null` and `undefined` are assignable to every type, so the compiler happily lets you deref something that can be null and it crashes at runtime. With it on, null is its own type you have to narrow away. `noImplicitAny` is the other big one — it stops values silently degrading to `any`. I turn `strict` on from the first commit on new projects because retrofitting it later means auditing every latent null bug at once. On top of strict I usually add `noUncheckedIndexedAccess` so array indexing returns `T | undefined`, which is technically correct and catches real off-by-ones. And I'd flag that none of this exists at runtime — it's all erased; the only emit change is the `use strict` pragma."

### Typing React components & hooks

**TL;DR**

Type the **props object directly** and let inference do the rest: skip `React.FC`, reach for `useState<T>()` only when the initial value is too weak to infer, and give every `useRef` and reducer an explicit type because that's where inference silently gives you the wrong thing.

**Say this in the interview**

> "My default is to type the props object directly as a `type` and let inference handle everything else — I avoid `React.FC` because it implicitly injects a `children` prop and fights generic components. For hooks, I intervene only where React's inference is wrong: `useState<User | null>(null)`, because a bare `null` infers as just `null`; `useRef<HTMLInputElement>(null)` for DOM refs so `.current` is typed and I get the read-only ref shape; and `useReducer` with a discriminated action union so the reducer's `switch` is exhaustively checked. For components that wrap native elements I extend `React.ComponentPropsWithoutRef<'button'>` so I inherit every real attribute and stay correct over time. `children` I type as `ReactNode` and opt into deliberately rather than getting it for free. The through-line is: infer aggressively, annotate surgically at the few boundaries where the defaults lie."

### Typing async & generics in APIs

**TL;DR**

A generic API function should **thread the caller's type through** so the return is `Promise<T>` (not `Promise<any>`), but remember TypeScript only *describes* the shape — it does nothing at runtime, so `await res.json()` is a lie until you validate it.

**Say this in the interview**

> "I make an API function generic only when the type parameter relates the input to the output — `getJSON<T>(url): Promise<T>` threads the caller's expected shape through instead of leaking `any`, since `res.json()` is typed `Promise<any>`. But I'm explicit that this is an *assertion*, not a check: types are erased at runtime, so the compiler can't stop the server from sending something else. At a real trust boundary I validate with a schema — Zod or similar — and derive the type from the schema with `z.infer`, so the runtime check and the static type come from one source and can never drift. For error handling I lean on `async` returning a rejected promise, and where failures are expected I model them with a discriminated `Result<T, E>` so callers are forced to handle both branches. And I remember `catch` binds `unknown` now, so I narrow before touching `.message`."
