# Accessibility — Medium

### WCAG & POUR principles

**TL;DR**

WCAG organises every accessibility requirement under four principles — **P**erceivable, **O**perable, **U**nderstandable, **R**obust — each with testable success criteria graded A / AA / AAA. **AA is the real-world and legal bar**; if content isn't POUR, no assistive technology can rescue it.

**Say this in the interview**

> "WCAG groups everything under POUR — Perceivable, Operable, Understandable, Robust — and I think of those as a pipeline: content has to be perceived, then operated, then understood, and the whole thing robust enough for assistive tech to relay. You don't test principles though, you test the success criteria under them, and each is graded A, AA, or AAA. AA is the bar that matters — it's what the ADA, Section 508, and the European Accessibility Act effectively require, and I target WCAG 2.2 AA specifically because 2.1 and 2.2 added mobile, reflow, focus-visibility, and 24-pixel target-size criteria. AAA I treat as per-component, not a site-wide promise, because some AAA criteria conflict with product goals. And I'm clear that passing every criterion isn't the same as being usable — automation catches maybe a third, so I still test with a keyboard and a screen reader."

### The accessibility tree

**TL;DR**

The browser builds a second tree beside the DOM — a filtered, semantic version where each node exposes a **role, name, state, and value**. Assistive tech reads *that*, never your DOM or CSS. Accessibility work is really just curating what ends up in this tree.

**Say this in the interview**

> "The mental model I work from is that the browser builds an accessibility tree next to the DOM — a semantic projection where every node exposes a role, an accessible name, and state — and assistive tech reads that tree through a platform accessibility API, never the DOM or CSS directly. So my job is really curating that tree: if a fact about the UI isn't represented there, a screen-reader user can't perceive it. That framing makes the visibility rules click — `display:none` drops a node from the tree, `aria-hidden` hides it from AT but leaves it on screen, and an off-screen `.sr-only` span stays in the tree so it gets announced. I inspect the computed node in the DevTools accessibility pane rather than trusting my markup, because the accessible name follows a specific algorithm where `aria-label` overrides visible text — which is easy to get wrong and easy to verify."

### Screen readers (how they work)

**TL;DR**

A screen reader turns the accessibility tree into speech/braille and gives users their *own* navigation model — by heading, landmark, form field, or link — on top of tabbing. It reads **role + name + state**, not your visuals, and it has two modes that change what your keystrokes even mean.

**Say this in the interview**

> "I think of a screen reader as a navigation tool, not a text-to-speech pass over the page. The user perceives serially, so they steer by structure — 'next heading', 'next landmark', 'next form field' — which is why a correct heading outline and real landmarks are load-bearing, not decoration. It reads each node as name, role, state, so my markup exists to make those three correct: a toggle should announce 'toggle button, pressed', not 'clickable'. The detail I always raise is that screen readers have a browse mode where they intercept keystrokes for their own navigation, so 'my keyboard handler works' isn't the same as 'the screen reader works' — the key may never reach my code. And dynamic changes are silent unless they're in a live region. I test the real pairings, at least NVDA with Firefox and VoiceOver with Safari, because their behaviour genuinely differs."

### When NOT to use ARIA

**TL;DR**

ARIA only edits the accessibility tree — it adds **zero** behaviour, keyboard handling, or focus. So the first rule is: if a native element gives you the role, name, and interaction for free, use it. **No ARIA beats bad ARIA**, and bad ARIA is the more common outcome.

**Say this in the interview**

> "My first move is always native HTML, because ARIA only edits the accessibility tree — it adds no behaviour. The moment I write `role='button'` on a div, I've promised keyboard support, focusability, and Enter and Space handling that ARIA doesn't provide, and in practice that promise gets half-kept. A real `<button>` gives me all of it for free and stays correct. So I treat ARIA as a gap-filler for things HTML can't express — tablists, comboboxes, `aria-expanded`, live regions — and I follow the APG pattern including the keyboard model when I do. The spec's own first rule sums it up: no ARIA is better than bad ARIA, and I'd rather ship a clean tree from semantic markup than a busy one I have to keep in sync by hand."

### Keyboard navigation & tab order

**TL;DR**

Tab order follows **DOM order**, not visual order, and only natively-interactive elements are in it. `tabindex="0"` adds a node to that natural sequence, `tabindex="-1"` makes it focusable by script only, and any **positive** `tabindex` is an anti-pattern that hijacks the order for the whole page.

**Say this in the interview**

> "Tab order is DOM order, filtered to focusable elements, and my default is to keep those two aligned by using native controls — links, buttons, inputs — which are focusable and keyboard-operable for free. `tabindex` has three meanings I keep straight: `0` puts a custom widget into the natural order at its DOM position, `-1` makes something focusable only by script — which is how I move focus to a heading or dialog — and any positive value is an anti-pattern because it's a page-global override that desyncs the moment anyone edits the markup. For composite widgets like tabs or a toolbar I use roving tabindex, so the whole widget is one tab stop and arrows move within it, which matches how native radio groups already behave. And I watch for CSS reordering focus visually without touching the DOM — that's a WCAG focus-order failure."

### Reduced motion & `prefers-*`

**TL;DR**

`prefers-reduced-motion` is a media query that surfaces an OS-level accessibility setting: some users get **motion sickness, migraines, or vertigo** from parallax, zoom, and big transitions. Honour it by **reducing** motion (cross-fade instead of fly-in), not deleting all of it — and treat it as one of a family of `prefers-*` queries that let the OS drive your UI.

**Say this in the interview**

> "`prefers-reduced-motion` exposes an OS setting for users who get motion sickness or vertigo from large on-screen movement — parallax, zoom, big slide transitions. I honour it, but the important nuance is that reduced isn't none: I strip the motion that *travels or scales*, which is what triggers symptoms, and keep motion that only conveys state, like a cross-fade or a spinner, because that helps everyone. My default is opt-in — I build the page static and add animation inside `@media (prefers-reduced-motion: no-preference)`, so anything I forget to wrap simply doesn't move. I also gate JavaScript-driven motion with `matchMedia`, since CSS can't touch a GSAP timeline or `scrollIntoView` smooth-scroll, and I listen for changes so toggling the OS setting takes effect live. It's part of a family — `prefers-color-scheme`, `prefers-contrast`, `prefers-reduced-data` — that lets the OS drive the UI."

### Accessible forms

**TL;DR**

Accessible forms are 90% **correct semantics**: a real `<label>` bound to every control, native inputs so state and keyboard come free, errors linked with `aria-describedby` and flagged with `aria-invalid`, related controls grouped in `<fieldset>`/`<legend>`, and errors **announced and focused** — not signalled by red colour alone.

**Say this in the interview**

> "I build forms semantics-first, because native HTML gives me most of accessibility for free. Every control gets a real `<label>` bound with `for`/`id` — not a placeholder, which disappears on input and isn't a reliable accessible name — and that also enlarges the tap target. I use typed inputs and `autocomplete` tokens so autofill and mobile keyboards adapt, which is itself an accessibility win, and I group radios and related checkboxes in a `<fieldset>` with a `<legend>` so the screen reader announces the actual question, not just each option. Errors are where teams slip: I link the message to the field with `aria-describedby`, set `aria-invalid`, and move focus to the first invalid field on submit — or announce a summary in a live region — so it's discovered, never signalled by red colour alone. If I disable native validation for styling, I re-implement all of that; I don't get it back for free."

### Accessible tabs

**TL;DR**

A tabs widget is a `tablist` of `tab`s controlling `tabpanel`s, wired together with `aria-controls`/`aria-selected`. The detail that separates a correct implementation from a broken one is **roving tabindex**: `Tab` moves you *into and out of* the tablist as a single stop, and the **arrow keys** move between tabs — not `Tab`.

**Say this in the interview**

> "Tabs are a `tablist` containing `tab`s that control `tabpanel`s, but the thing I lead with is the keyboard model, because that's where implementations fail. The whole tablist is a single tab stop — I use roving tabindex so exactly one tab has `tabindex=0` and the rest are `-1`. The user `Tab`s to the group once, then arrow keys move between tabs and `Tab` again jumps into the panel. Each tab has `aria-selected` and `aria-controls`, and each panel is `aria-labelledby` its tab. The design call I flag is activation mode: automatic activation selects on arrow, which is the default and feels great, but if selecting a tab triggers a data fetch I switch to manual activation so arrowing through tabs doesn't fire five loads. And I'm clear that tabs are for swapping panels in one view — if each tab is really a URL, that's navigation, not this pattern."

### Accessible tables

**TL;DR**

A real `<table>` with `<th scope>` gives screen readers the one thing they can't otherwise reconstruct: **which headers describe the cell I'm on**. So AT reads "Revenue, Q3, $1.2M" instead of a naked "$1.2M." The moment you rebuild a table out of `<div>`s, you throw that away — and no amount of ARIA fully buys it back.

**Say this in the interview**

> "For tabular data I always use a real `<table>`, because the thing a screen reader needs is header association — which `<th scope=\"col\">` and `<th scope=\"row\">` provide — so when the user lands on a cell, AT announces the column and row headers that give the number meaning. Rebuild that out of `<div>`s and the user just hears a stream of bare values. I add a `<caption>` for the accessible name and use `<thead>`/`<tbody>` structurally. For most tables `scope` is all you need; only irreducibly complex tables justify the `headers`/`id` pattern, and if I'm reaching for that I'd first ask whether the table should be split. One gotcha I watch for: restyling table parts with `display: flex` or `grid` can strip the table semantics in some browsers, so I verify the a11y tree survives my responsive CSS. And I never use tables for layout."
