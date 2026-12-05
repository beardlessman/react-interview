# State Management — Easy

### Local component state & lifting

**TL;DR**

Keep state as **low in the tree as possible** (colocation); the moment two components must agree on it, **lift it to their closest common ancestor** and pass it down as props. State has one owner — the rest read it.

**Say this in the interview**

> "My default is colocation — keep each piece of state in the smallest component that actually uses it, so re-renders stay scoped and the component is self-contained. The moment a *sibling* needs the same value, I lift it: React data flow is one-way, so two siblings can't talk directly — I move the `useState` up to their closest common ancestor and pass the value down as a prop and a setter down as a callback. That gives me a single source of truth and makes the children controlled and easy to test. I'm deliberate about lifting only to the *nearest* shared ancestor, not the root, because over-lifting re-renders the whole tree. And once lifting means drilling props through many layers that don't care, that's my signal to switch to Context or a small store."

### Zustand

**TL;DR**

Zustand is a ~1KB store built on a plain closure and `useSyncExternalStore`: you `create` a store, components subscribe with a **selector**, and only components whose selected slice changed re-render — no Provider, no reducers, no boilerplate, no Context re-render tax.

**Say this in the interview**

> "Zustand is a tiny external store — basically a closure holding state plus a React hook built on `useSyncExternalStore`. There's no Provider; components subscribe with a selector and re-render only when that selected slice changes, which is the granularity Context can't give you. Because the store lives outside React, I can also read and write it from event handlers or a websocket via `getState`/`setState`, which is really handy. The two things I'm careful about: selectors that return a new object or array re-render on every update since the default equality is `Object.is`, so I use `useShallow`; and `set` merges at the top level rather than replacing like `useState`, so nested updates I still spread myself. And I'd never put server data in it — that's a cache, it belongs in React Query."
