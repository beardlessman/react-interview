# CSS — Medium

### The cascade & specificity

**TL;DR**

The cascade is a **sorting algorithm** that picks one declaration per property, and specificity is only the *fourth* tiebreaker — origin & importance, then cascade layers, then specificity, then source order. Most "specificity bugs" are actually people reaching for specificity when they should have reached for a layer or a different origin.

**Say this in the interview**

> "I think of the cascade as a sort, not a lookup. For each property, the browser gathers every matching declaration and sorts by origin and importance first, then cascade layer, then inline style, then specificity, and only finally source order. Specificity itself is a three-part tuple — IDs, then classes/attributes/pseudo-classes, then types — compared left to right with no carrying, so eleven classes still lose to one ID. Most specificity 'bugs' are really architecture bugs: someone needed a lower-priority stylesheet and reached for `!important` instead. So my go-to tools are `@layer` to make ordering explicit, and `:where()` to write selectors with deliberately zero specificity so consumers can override them without an arms race. I keep `!important` for utilities and true invariants, where 'this is not negotiable' is the actual intent."

### Cascade layers (`@layer`)

**TL;DR**

`@layer` lets you declare **ordered buckets of styles** whose priority is fixed by layer order, *above* specificity. A rule in a later layer beats any rule in an earlier layer no matter how specific — so you can stop fighting specificity wars and stop reaching for `!important`.

**Say this in the interview**

> "Cascade layers add a priority step *above* specificity: I declare an ordered set of layers — say `reset, base, components, utilities` — and a rule in a later layer beats any rule in an earlier layer regardless of how specific it is. Specificity only breaks ties *within* a layer. The payoff is I stop writing `!important` and stop escalating selectors just to win. The two things I'm careful about: first, *unlayered* styles beat everything in layers, so layers are opt-in and I migrate deliberately rather than half-way. Second, `!important` inverts the layer order — important rules in the *earliest* layer win — which is actually useful for locking down non-negotiable resets. The killer use case is wrapping a third-party library with `@import ... layer(vendor)` so all my own CSS automatically overrides it without a specificity fight."

### `:has()`, `:is()`, `:where()`

**TL;DR**

`:is()` and `:where()` are **grouping** selectors that flatten repetitive lists; they differ only in specificity — `:is()` takes the *highest* specificity of its arguments, `:where()` is *always zero*. `:has()` is the long-awaited **relational / parent selector**: it styles an element based on what it *contains* or is *followed by*.

**Say this in the interview**

> "`:is()` and `:where()` both flatten selector lists — `:is(h1,h2,h3) a` instead of writing three rules — and the *only* difference between them is specificity: `:where()` is always zero, which makes it ideal for defaults and resets that a single class can override, while `:is()` takes the specificity of its heaviest argument, so it still wins like a normal selector. `:has()` is the big one — it's the relational or parent selector. It styles an element based on what it contains or what follows it, so I can do `form:has(:invalid) button { opacity: .5 }` or `h2:has(+ p)` to reach the previous-sibling relationship CSS never had. The subtlety to call out: `:has()` styles the *subject*, not the argument, and unlike `:is()`/`:where()` it's *not* forgiving — one invalid selector inside it drops the whole rule. Performance-wise it's well-optimised now, but I'd still avoid very broad `:has()` on trees that mutate constantly."

### Grid

**TL;DR**

Grid is **two-dimensional**: you define rows *and* columns as **tracks** on the container, then place items into the cells. The `fr` unit splits leftover space, `minmax()` sets flexible bounds, and `repeat(auto-fit, minmax(...))` builds responsive layouts with **zero media queries**.

**Say this in the interview**

> "Grid is two-dimensional — I define column and row *tracks* on the container and place items into the resulting cells, versus flex which distributes along a single axis. The `fr` unit is the key primitive: it divides *leftover* space after fixed and content tracks, so unlike percentages it doesn't overflow when you add gaps. The gotcha I always mention is that `1fr` is really `minmax(auto, 1fr)`, and that `auto` floor is the track's min-content size — so a long word or a `<pre>` overflows the column, exactly like flex's `min-width: auto` problem. The fix is `minmax(0, 1fr)`. For responsive layouts I use `repeat(auto-fit, minmax(220px, 1fr))` to get media-query-free wrapping, and I'm precise about `auto-fit` versus `auto-fill`: they're identical when the row fills, but with few items `auto-fit` collapses the empty tracks so cards stretch, while `auto-fill` keeps phantom tracks so cards hold their width. And for centering, `place-items: center` is the single cleanest way to do it."

### Positioning (relative/absolute/sticky)

**TL;DR**

`position` changes two things: **what the offset properties (`top/left/…`) are measured from** (the *containing block*) and **whether the element stays in normal flow**. `relative` offsets from its own spot (keeps its space); `absolute`/`fixed` leave flow and position against an ancestor/the viewport; `sticky` is relative until it hits a scroll threshold, then pins.

**Say this in the interview**

> "`position` controls two things: what the offsets are measured against — the containing block — and whether the element stays in flow. `relative` keeps its space and offsets from its own position; its real purpose is usually to become the positioning context for an `absolute` child. `absolute` leaves flow and anchors to the nearest *positioned* ancestor's padding box, falling back to the viewport if there isn't one. The gotcha I'd highlight is `fixed`: it's normally viewport-relative, but if any ancestor has a `transform`, `filter`, `will-change`, or `contain`, that ancestor becomes the containing block for fixed descendants — so your fixed modal suddenly scrolls with and gets clipped by that ancestor. That's because those properties establish a new containing block for positioned elements. In transform-heavy UIs I portal fixed elements to the body to avoid it. And `sticky` is relative-until-threshold: it needs a `top` or `bottom` value, a parent taller than itself, and no clipping-overflow ancestor, or it silently just won't stick."

### Multi-column & aspect-ratio

**TL;DR**

Multi-column is the one CSS layout mode that flows content *vertically then across* (newspaper-style fragmentation), and `aspect-ratio` finally lets a box compute one dimension from the other — but only when that dimension is left `auto`.

**Say this in the interview**

> "Multi-column is a fragmentation layout — I give it `columns: 18rem` and the browser flows content top-to-bottom then across, balancing heights, with `break-inside: avoid` to stop cards tearing across the gap. It's for prose and galleries, not component grids, because you can't address individual columns and tab order zig-zags. `aspect-ratio` I reach for whenever a box should derive one dimension from the other — `16/9` on a video wrapper, or on an `<img>` with `height: auto` to reserve space and kill layout shift. The gotcha I always flag: `aspect-ratio` only works when the other axis is `auto`, and content overflow can still stretch the box past its ratio unless I add `min-height: 0` and let it scroll. It's a preferred size, not a hard clamp."

### Fluid type & `clamp()`

**TL;DR**

`clamp(MIN, PREFERRED, MAX)` lets type scale *smoothly* with the viewport between two bounds instead of jumping at breakpoints — but the middle term must mix a `rem` with a `vw` unit, otherwise you silently break the user's ability to zoom, which is an accessibility failure, not a style choice.

**Say this in the interview**

> "Fluid type swaps breakpoint jumps for a smooth ramp using `clamp(min, preferred, max)`, which is just `max(min, min(preferred, max))`. The preferred term is a line I solve for — slope is the size delta over the viewport delta, expressed in `vw`, plus an intercept. The detail that separates a senior answer is *why the intercept has to be in `rem`*: a pure `vw` value ignores browser zoom and user font settings and can fail WCAG's resize-text requirement, because the text can't reach 200%. Keeping a `rem` term shifts the whole ramp when the user zooms, so it stays accessible. I also keep `line-height` unitless so leading tracks the fluid size, and cap the measure with `ch`. And I'd reach for `cqi` instead of `vw` when I want a component to be fluid relative to its container rather than the screen."

### Custom properties (variables)

**TL;DR**

CSS custom properties are **live, inherited values resolved by the cascade at runtime** — not Sass variables that vanish at build time. `--x` is a real value that lives on an element, inherits down the tree, and can be read or rewritten from JS while the page runs.

**Say this in the interview**

> "The key mental shift is that custom properties aren't Sass variables — they're live values that live on elements, inherit through the cascade, and resolve at runtime. That's why one declaration on `:root` themes the whole page and why I can flip a theme from JS with no rebuild. The detail I'm careful about is 'invalid at computed value time': if a `var()` resolves to something invalid for that property, it doesn't keep the old value, it resets to inherited or initial — and the `var()` fallback only fires when the variable is completely unset, not when it's invalid. If I need to *animate* a variable or *type-check* it, I register it with `@property`, because plain custom properties are untyped and only animate discretely."

### Logical properties

**TL;DR**

Logical properties describe layout in terms of the **writing mode's flow** — *inline* (the direction text runs) and *block* (the direction lines stack), with *start*/*end* instead of left/right/top/bottom — so one stylesheet mirrors correctly for RTL and vertical scripts with zero overrides.

**Say this in the interview**

> "Logical properties describe layout in terms of the writing mode instead of the screen. There are two axes — inline, the direction text flows, and block, the direction lines stack — plus start and end instead of left/right/top/bottom. So `margin-inline-start` is `margin-left` in English and `margin-right` in Arabic, resolved by the browser from one declaration. The practical win is that I delete entire `[dir=rtl]` override stylesheets — internationalisation becomes correct by construction rather than a bolt-on. The thing I keep straight is that `width` and `height` are still physical; if I want a dimension to follow the writing mode I use `inline-size` and `block-size`. And a few things like `box-shadow` and `transform` are intentionally still physical because they describe visual geometry, not reading flow."

### Dark mode & `color-scheme`

**TL;DR**

`color-scheme` doesn't theme *your* UI — it tells the browser which way to paint the surfaces **it** controls (form controls, scrollbars, spellcheck underlines, the default page background). Without it, a dark app ships with white scrollbars and blinding input fields no matter how carefully you set your own colours.

**Say this in the interview**

> "I treat dark mode as two problems. My own colours I handle with custom properties or `light-dark()`, but the browser-controlled surfaces — scrollbars, form controls, the default background — only respond to `color-scheme`, so declaring `color-scheme: light dark` on the root is non-negotiable; without it a dark page has a white scrollbar and unreadable inputs. For the theme itself I default to the OS via `prefers-color-scheme` but layer a `[data-theme]` attribute so users can force a choice. The bug I always guard against is the flash of the wrong theme: I set the attribute in a tiny blocking script in the head, before first paint, rather than after hydration. And I'll reach for `light-dark()` to avoid writing every rule twice, remembering it only works once `color-scheme` is set."

### `prefers-*` (color-scheme, reduced-motion)

**TL;DR**

The `prefers-*` media features expose **OS-level user preferences** — dark mode, reduced motion, higher contrast, less transparency — so CSS can honour people's accessibility settings. `prefers-reduced-motion` isn't polish: for users with vestibular disorders, large motion can cause literal nausea.

**Say this in the interview**

> "The `prefers-*` media features let CSS read OS-level user settings — dark mode, reduced motion, contrast — so the page adapts to the person, not just the viewport. For reduced motion the important nuance is that `reduce` doesn't mean 'no motion', it means cut the vestibular triggers — parallax, big slides, spins — while keeping small functional feedback, because stripping every transition actually makes an app feel broken. I usually ship a global guard as a backstop but handle key components individually. Two details I'm careful about: I set the guard's duration to `0.01ms` rather than `0`, because a true zero can stop `transitionend` from firing and hang JS that awaits it; and I re-check the preference in JavaScript for any WAAPI or rAF animation, since a CSS media query can't stop those."

### Keyframe animations

**TL;DR**

`@keyframes` describe an animation **independent of state** — multi-step, loopable, self-starting — trading a transition's simplicity for full control of a timeline. It runs the moment it's applied; it doesn't wait for anything to change.

**Say this in the interview**

> "Keyframes define their own timeline from 0 to 100 percent and run without a trigger, which is what makes them right for spinners, pulses, and staggered reveals — things with no 'from state' to react to. The sub-property people miss is `animation-fill-mode`: by default the element reverts to its base style the instant the animation ends, so reveal animations flash back unless I set `forwards`. I also lean on negative `animation-delay` to desync looping animations — a negative delay starts them already in progress rather than late. Performance-wise the rules are the same as transitions: I stick to `transform` and `opacity` so it can run on the compositor. And anything decorative I gate behind `prefers-reduced-motion`, because an infinite animation is exactly what some users need switched off."

### Transforms (2D/3D)

**TL;DR**

`transform` repaints an element's *visual* position without touching layout — the box still occupies its original space in flow — which is precisely why transforms are cheap to animate: the browser can skip layout and paint and hand the work to the compositor.

**Say this in the interview**

> "The core mental model is that `transform` is visual-only — the box keeps its place in layout, and the browser just warps how it's drawn at the composite stage. That's why animating `transform` is far cheaper than animating `top` or `width`: those force layout and paint every frame, while a transform skips straight to compositing. Functions multiply right-to-left, so order matters, and `transform-origin` sets the pivot. For 3D I put `perspective` on the parent for a shared scene versus the `perspective()` function for a per-element one, and use `preserve-3d` plus `backface-visibility` for things like card flips. The gotcha I always flag: any non-`none` transform makes the element the containing block for `position: fixed` descendants, so a 'fixed' header inside a transformed panel will scroll with the panel — and `will-change: transform` triggers the same behaviour."

### CSS architecture (BEM, ITCSS)

**TL;DR**

CSS at scale has two enemies: **specificity wars** and **unpredictable source order**. BEM defeats the first by keeping every selector at a flat `0,1,0`; ITCSS defeats the second by ordering your stylesheet from *generic and far-reaching* to *specific and narrow*, so the cascade flows one direction.

**Say this in the interview**

> "At scale, CSS breaks down for two reasons: specificity wars and unpredictable source order. BEM addresses the first — `block__element--modifier` keeps almost every selector at a flat `0,1,0`, so instead of escalating `#id .class .class` to win, everything has equal weight and the cascade is decided by order, which I control. ITCSS addresses the second by structuring the stylesheet from generic and wide-reaching at the top — resets, elements — down to specific and narrow at the bottom — components, then utilities — so specificity only ever climbs as you read down and a utility reliably wins without `!important`. The modern version of ITCSS is `@layer`, which enforces that ordering in the engine: layer order beats specificity, so a class in a later layer can beat an `#id` in an earlier one. I'd combine BEM for naming, layers for ordering, and reserve `!important` for the utilities layer only."

### CSS-in-JS vs utility CSS (Tailwind)

**TL;DR**

CSS-in-JS co-locates styles with components and computes them from props at the cost of a runtime; utility CSS (Tailwind) hands you a fixed vocabulary of atomic classes with **zero runtime** and a build step that ships only what you use. The real axis isn't "which is prettier" — it's *when* the styles are resolved: runtime vs build time.

**Say this in the interview**

> "The core distinction is *when* styles resolve. Tailwind resolves at build time — a PostCSS scan emits only the atomic utilities you actually used, so there's zero runtime and the stylesheet plateaus in size because `p-4` is emitted once and shared. Runtime CSS-in-JS resolves per render: it interpolates props, hashes to a class, and injects a `<style>` tag, which is powerful for state-driven styling but taxes every render and fights SSR and server components. That SSR friction is exactly why the ecosystem moved to zero-runtime CSS-in-JS like vanilla-extract, which keeps the co-location and type safety but extracts static CSS at build time. My default today is utility CSS for product work with a fixed design system, and zero-runtime CSS-in-JS for a themeable component library — I'd avoid runtime CSS-in-JS in anything streaming from the server."

### Design tokens

**TL;DR**

A design token is a **named, platform-agnostic design decision** (`color.brand.primary = #4f46e5`) stored as data, not a hardcoded value. Tokens turn "the blue we use for buttons" into a single source of truth that compiles to CSS variables, iOS, Android, and Figma — so a rebrand is a data edit, not a find-and-replace.

**Say this in the interview**

> "A design token is a named design decision stored as data, not a hardcoded value — it captures *intent*, like `color.action.primary`, instead of `#4f46e5`. I structure them in three tiers: primitives are the raw palette, semantic tokens are the decisions that reference primitives, and components bind only to the semantic layer. That indirection is the whole point — I re-theme for dark mode or a rebrand by repointing semantic tokens at different primitives, and no component ever touches a hex code. The W3C token format is JSON with `$value`, `$type`, and `{reference}` syntax, and a tool like Style Dictionary compiles it to CSS custom properties for web and native constants for iOS and Android. On the web those land as CSS variables, so theming is just redeclaring the semantic tier under `[data-theme=dark]` and everything updates live with no re-render. The nuance I'd flag: tokens aren't *just* CSS variables — variables are one compile target of a multi-platform contract."

### Accessibility in CSS (focus, contrast)

**TL;DR**

CSS can *break* accessibility as easily as it enables it. The two highest-leverage rules: **never remove a focus indicator without replacing it** (use `:focus-visible`, not `:focus`), and **hit WCAG contrast ratios** (4.5:1 for body text). Most a11y CSS failures are a designer removing a browser default the user needed.

**Say this in the interview**

> "My mental model is that CSS mostly *breaks* accessibility by overriding good browser defaults, so accessible CSS is largely a subtraction discipline. The two things I never get wrong: focus and contrast. For focus, I never write bare `outline: none` — I use `:focus-visible` so the ring shows for keyboard and programmatic focus but not mouse clicks, and I style it with `outline` plus `outline-offset` rather than `box-shadow`, because outline is outside the box model so it doesn't reflow and, critically, it survives Windows High Contrast / `forced-colors` mode where box-shadow gets stripped. For contrast, I hit 4.5:1 for body text and 3:1 for large text and UI boundaries, and I treat contrast as a property of a *pair* of colors — which is why my tokens encode text-on-surface pairs. Beyond that I honor the OS signals: `prefers-reduced-motion` to cut animation for vestibular safety, and I keep visually-hidden content in the accessibility tree with a clip technique instead of `display:none`."
