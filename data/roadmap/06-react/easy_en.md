# React — Easy

### JSX & `createElement`

**TL;DR**

JSX is **syntax sugar for a function call** that returns a plain object. `<Foo a={1}/>` compiles to `jsx(Foo, { a: 1 })`, which returns `{ type: Foo, props: { a: 1 }, key: null }` — a *description* of UI, not a DOM node and not a component instance.

**Say this in the interview**

> "JSX is compile-time sugar. `<Card title='x'/>` becomes a call — `React.createElement` under the classic transform, or `jsx()` from `react/jsx-runtime` under the automatic transform that shipped in React 17, which is why we no longer import React in every file. Either way, the return value is a plain immutable object: `{ type, props, key }`. It's a description of UI, not a DOM node and not an instance. Lowercase tags compile to a string type, capitalised ones to an identifier from scope — that's why casing matters. And `key` isn't a prop; it's lifted out because it's reconciliation metadata. The mental model I hold on to is: elements are cheap data, components are functions that return that data, and React decides what to do with it later."

### Components, props, composition

**TL;DR**

A component is a **pure function from props to a UI description**. Props flow one way (parent → child) and are read-only inside the child; you compose behaviour by *passing UI as props* (`children`, render props, slots) rather than configuring one god-component with 40 booleans.

**Say this in the interview**

> "A component is a pure function from props to a description of UI. Props are a one-way channel — the parent owns the data, the child gets a read-only snapshot, and if the child needs to change something it calls a callback the parent passed down. That unidirectional flow is what makes a React app traceable. For reuse I lean on composition instead of inheritance: rather than growing a component a boolean at a time, I pass UI in through `children` or named slots, so the caller assembles the pieces. Compound components like `Dialog.Title` are the clean expression of that. I also use composition for performance — passing an expensive subtree as `children` lets a parent re-render its own state without re-rendering the child."

### Rules of hooks

**TL;DR**

Call hooks **only at the top level, only from React functions, and in the same order every render.** This isn't style policing: React stores hook state in a **positional linked list** and matches each call to its slot **by call order** — a conditional hook shifts every later index and hands the wrong state to the wrong hook.

**Say this in the interview**

> "React stores hook state in a linked list on the fiber and matches each hook call to its slot purely by call order — there are no names. So the rules — top level only, and only from React functions — exist to guarantee the same hooks are called in the same order every render. If I put a hook behind an `if` or an early return, then on the render where it's skipped every later hook shifts up one slot and reads the wrong state; you get corrupted state or the 'rendered fewer hooks' crash. The fix is always to call hooks unconditionally and move the condition inside — guard the effect body instead of the call. That same positional model is why custom hooks compose so cleanly: they just flatten into the caller's ordered list, and it's why two components using one hook get independent state."

### `useState` & batching

**TL;DR**

`setState` doesn't mutate a variable; it **schedules a re-render**, and the state value is a frozen snapshot for the current render. React **batches** multiple updates in the same tick into one render (in React 18, *everywhere* — including promises and timeouts), so read the previous value with the **functional updater** `setX(x => x + 1)`, never `setX(x + 1)`.

**Say this in the interview**

> "`setState` doesn't mutate anything — it schedules a re-render, and the state I read in this render is a frozen snapshot. So three `setN(n+1)` calls in one handler all read the same snapshot and collapse to a single increment, especially since React 18 batches every update in a tick into one render, even inside promises and timeouts. The fix is the functional updater, `setN(v => v + 1)`, which reads the value as the queue is applied — I default to it whenever the next state depends on the previous. Two other things I'm careful about: mutating state in place doesn't re-render because React bails out on `Object.is`, so I always return a new object; and I use the lazy initialiser for expensive initial state so it runs once. If I ever need the DOM updated synchronously between two updates I reach for `flushSync`, but that's rare."

### Portals

**TL;DR**

`createPortal(children, domNode)` renders children into a **different place in the DOM** while keeping them in the **same place in the React tree** — so a modal escapes `overflow: hidden` and stacking-context traps, yet context, state, and event bubbling still flow as if it were where you wrote it.

**Say this in the interview**

> "A portal lets me render children into a different DOM node — usually a top-level `#modal-root` — while keeping them in the same React tree. The point is to escape CSS containment: an ancestor's `overflow: hidden`, or a `transform` that creates a stacking context, will clip or trap a modal or tooltip no matter what `z-index` I set, and a portal to `<body>` sidesteps that whole chain. The subtlety I always mention is that it's a DOM relocation only — context still flows in, and events bubble through the *React* tree, not the DOM tree, so a click in the portalled modal reaches the React parent even though the modal is a `<body>` sibling in the DOM. And critically, a portal is not accessibility: it gives me the right DOM position but I still have to add focus trapping, `Esc`, focus restore, and `inert` on the background — which is why for modals I now often reach for the native `<dialog>` or the Popover API instead."
