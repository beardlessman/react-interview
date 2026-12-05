# TypeScript — Easy

### Type basics & inference

**TL;DR**

TypeScript is a *compile-time* layer that is erased to nothing before your code runs, so it gives you **zero runtime safety**; its job is to infer and check the shapes flowing through your program, and the skill is knowing when to let inference work and when to annotate the *inputs* it can't see.

**Say this in the interview**

> "The mental model I lead with is that TypeScript is entirely compile-time — every type is erased before the code runs, so it gives me zero runtime safety. Its value is catching shape mismatches during development and powering editor tooling. Practically, I let inference do the work inside a function and I annotate the boundaries: parameters, exported return types, and anything crossing into the program from outside — network, storage, the DOM — because that's where TS can't see the real shape. I avoid `any` because it silently disables checking on everything it touches and spreads; I use `unknown` when a value is genuinely dynamic and narrow it before use. And at true runtime boundaries like `fetch`, I validate with something like Zod, because the type annotation is a promise TS can't enforce."

### Interfaces vs type aliases

**TL;DR**

`interface` and `type` are ~90% interchangeable for object shapes; the real differences are that **interfaces merge and extend** (open, great for public APIs and augmentation) while **type aliases can name anything** — unions, tuples, primitives, mapped and conditional types — and are closed.

**Say this in the interview**

> "For object shapes they're mostly interchangeable, so I focus on the differences that actually decide it. Interfaces are open — they support declaration merging, which is how you augment `Window` or a third-party module — and they give the compiler nicer, name-based error messages, so I lean on them for public and class-facing contracts. Type aliases can name *anything*: unions, tuples, function types, and computed mapped or conditional types, none of which an interface can express, and they're closed, which is what I want for internal definitions. One trap I call out: `interface extends` will reject an incompatible property override, but composing with `&` silently collapses it to `never`. And both are fully erased at runtime, so neither gives me any runtime type checking."

### Union & intersection types

**TL;DR**

A union `A | B` is "**one of** these" so you can only touch the members they *share* until you narrow; an intersection `A & B` is "**all of** these at once" and combines every member — and the names lie to your set-theory intuition: union types have the *smaller* usable surface, intersections the larger.

**Say this in the interview**

> "A union is 'one of', an intersection is 'all of'. The counterintuitive part is that a union has the *smaller* usable surface — since the value could be either shape, I can only touch members common to all of them until I narrow with `typeof`, `in`, or a discriminant. An intersection has the larger surface because the value satisfies every member at once. I think of it as values and operations moving in opposite directions. In practice I use unions to model state — `loading | success | error` — so the compiler forces me to handle each case, and intersections to compose capabilities like `Props & ExtraProps`. Two traps I watch for: intersecting incompatible types silently gives `never`, and conditional types distribute over union members individually unless I wrap them in a tuple to stop it."

### Literal & enum types

**TL;DR**

A **literal type** narrows a primitive to one exact value (`'GET'`, `200`, `true`), and a union of literals is the idiomatic "enum"; the `enum` *keyword* generates real runtime objects with quirks (reverse mappings, non-erasable), so prefer **union literals** or **`as const` objects** unless you specifically need a runtime value.

**Say this in the interview**

> "I default to unions of literal types over the `enum` keyword. A union like `'GET' | 'POST'` is fully erased, it's just a string at runtime so it's JSON- and API-friendly, and it auto-completes. The `enum` keyword is the one TS feature that emits runtime JavaScript — it's both a type and a value — and numeric enums generate a reverse map and accept loose numbers, so if I do use one I pick a string enum. When I need the values at runtime, say for a dropdown, I use an `as const` object and derive the union with `typeof obj[keyof typeof obj]`, giving one source of truth. I'd also flag that `const enum` breaks under esbuild and `isolatedModules`, so I avoid it. And the big payoff of literal unions is exhaustiveness checking with a `never` in the default branch."
