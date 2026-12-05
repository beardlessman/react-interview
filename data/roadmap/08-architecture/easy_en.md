# Architecture — Easy

### Container vs presentational

**TL;DR**

Split a component into a **presentational** part (props in, JSX out, no idea where data comes from) and a **container** (fetches, subscribes, holds state, renders the presentational one). Hooks made the *literal* two-component version mostly obsolete, but the underlying principle — **isolate I/O from rendering** — is more relevant than ever.

**Say this in the interview**

> "It's the separation between a presentational component — pure, just props in and JSX out, no idea where its data comes from — and a container that does the fetching, subscribing and state-holding, then feeds the presentational one. The point is to quarantine the hard-to-test parts, network and global state, so the visual component stays a predictable mapping from props to markup that I can Storybook and unit-test trivially. I'd be upfront that the *literal* two-component version is largely obsolete: hooks let me extract the exact same impure logic into a custom hook — `useUser(id)` — without a second component, and Abramov himself stopped recommending the split once hooks landed. So the boundary moved from a component boundary to a hook boundary, but the principle, isolate I/O from rendering, is if anything more important now. I still do the full split for design-system components I publish, because those genuinely must be pure of my app's data layer."

### Atomic Design

**TL;DR**

Brad Frost's mental model borrows chemistry: **atoms → molecules → organisms → templates → pages**, building UI from irreducible parts up to full screens. It's a brilliant *vocabulary* for talking about composition and a **terrible folder structure** — the real, durable idea is the **template (structure) vs page (real content)** distinction, not the atom/molecule bikeshed.

**Say this in the interview**

> "Atomic Design is Brad Frost's chemistry metaphor — atoms like a button or input, molecules like a search field, organisms like a header, then templates and pages. I use it as *vocabulary*, not as a folder structure, because the atom-versus-molecule boundary is genuinely subjective and encoding it in directories just creates endless 'which bucket does this go in' debates and file-shuffling PRs. The part I actually find valuable is the template-versus-page distinction: a template is the structural skeleton with placeholder content, and a page is that template filled with real, messy data — a 60-character product name, an empty list, a user with no avatar. That top-down validation is how a design system earns trust, because atoms always look fine in isolation and only break under real content. So I organise code by feature and keep shared primitives flat, but I'll happily say 'that's organism-level' in a design review because the shared language between design and engineering is where the pattern pays off."
