# CSS — Easy

### Box model & `box-sizing`

**TL;DR**

Every element is four nested rectangles (content → padding → border → margin), and `width` sizes the **content box** by default; `box-sizing: border-box` re-points `width` at the **border box** so padding and border eat *into* your number instead of adding to it.

**Say this in the interview**

> "Every element is four boxes: content, padding, border, margin. The default `content-box` means `width` sizes only the content, so padding and border are added on top — a 300px box with 20px padding is really 342px on screen. `border-box` re-points `width` at the border box, so the element is exactly the width I asked for and the content shrinks to fit. That makes percentage layouts with padding actually work, which is why nearly every codebase resets to `border-box` globally. The detail I'd flag: `border-box` never includes the margin — margin always sits outside the box and it collapses vertically. And when I measure a box in JS I pick deliberately: `getBoundingClientRect()` gives me the transformed border box as a float, `clientWidth` gives me the padding box minus scrollbar."

### Inheritance & `initial/inherit/unset`

**TL;DR**

A handful of properties (mostly text: `color`, `font-*`, `line-height`, `visibility`) inherit their **computed value** to descendants; the rest don't. The four global keywords let you steer that per property: `inherit` forces it, `initial` resets to the *spec* default, `unset` = "inherit if inheritable, else initial", and `revert` rolls back to the browser's stylesheet.

**Say this in the interview**

> "Inheritance is the fallback the cascade uses when there's no matching rule: inheritable properties — basically the text ones like `color`, `font-*`, `line-height`, `visibility` — take the parent's computed value, and everything box-related doesn't inherit. The four global keywords let me override that per property. The one I'd flag is `initial` versus `revert`: `initial` resets to the property's *spec* default, so `display: initial` is `inline`, not `block` — people expect it to restore the element's natural display, and it doesn't. `revert` is the origin-aware one that rolls back to the browser stylesheet, so it's usually what you want for resets. And `unset` is my default 'pretend I never set this' — it inherits if the property is inheritable, otherwise it uses initial. One real gotcha: use *unitless* `line-height` so children inherit the ratio, not a frozen pixel value."

### Selectors & combinators

**TL;DR**

Selectors target elements; **combinators** describe the *relationship* between them: descendant (space), child (`>`), next-sibling (`+`), and subsequent-sibling (`~`). The mental unlock is that the browser reads selectors **right-to-left**, starting from the rightmost "key" selector — which is why selector shape matters for both correctness and performance.

**Say this in the interview**

> "The key thing about selectors is that the browser reads them right-to-left, from the rightmost 'key' selector — so `.menu > li a` starts from every anchor and walks up checking the conditions, not top-down from `.menu`. That's why a broad key selector is the real performance cost. For combinators: space is any descendant, `>` is a direct child, `+` is the immediately-following sibling, and `~` is any following sibling. Sibling combinators only look *forward* — there's no previous-sibling combinator historically, which is why the checkbox-hack pattern requires the target to come after the input in the DOM. And a detail people miss: combinators add zero specificity, so `.a > .b` and `.a .b` tie — the combinator changes what matches, never who wins. In practice I prefer flat, class-based selectors over deep chains because deep chains couple CSS to DOM structure and break when someone adds a wrapper."

### Pseudo-classes & pseudo-elements

**TL;DR**

A **pseudo-class** (`:hover`, `:nth-child`, `:focus-visible`) selects a *real* element that is in some **state** or **position**; a **pseudo-element** (`::before`, `::marker`, `::selection`) targets or *creates* a **sub-part** of an element that isn't a node in the DOM. One colon vs two is the tell.

**Say this in the interview**

> "A pseudo-class selects a real element in a particular *state* or *position* — `:hover`, `:focus-visible`, `:nth-child` — while a pseudo-element targets or creates a *sub-part* that isn't a DOM node, like `::before`, `::first-line`, or `::selection`. The single-vs-double colon encodes exactly that difference. Two things I'm deliberate about: I use `:focus-visible` rather than `:focus` so keyboard users get a ring but mouse-clickers don't, which stops people from deleting focus outlines entirely and breaking accessibility. And I never put meaningful text in `::before`/`::after` — screen-reader support for generated content is shaky and it's not selectable, so it's strictly decoration. The classic gotcha is `:nth-child(2)` versus `:nth-of-type(2)`: `nth-child` also requires the element to *be* that type at that position, whereas `nth-of-type` counts only elements of that type."

### Units (rem/em/%/vw/ch)

**TL;DR**

`px` is absolute; the useful units are **relative**: `em` scales off the *element's own* font-size (so it compounds), `rem` off the *root* font-size (stable, and it respects the user's browser font setting), `%` resolves against different references per property, and viewport units (`vw/vh`, plus mobile-safe `dvh`) scale with the screen. Use `rem` for type and spacing so your UI honours user zoom.

**Say this in the interview**

> "I default to `rem` for typography and spacing because it's anchored to the root font-size, so it respects the user's browser font-size setting and their zoom — sizing type in `px` is actually a WCAG failure because it ignores that preference. I use `em` deliberately when I *want* something to scale with the local text, like padding inside a button, but I'm mindful that `em` compounds through nesting, which is the classic shrinking-nested-list bug. Percentages are the tricky one: they resolve against different references per property — width, margin, and even `padding-top` all resolve against the containing block's *width*, which is exactly why the old aspect-ratio hack uses `padding-top: 56.25%`. And on mobile I use `dvh` instead of `vh` for full-height sections, because `100vh` includes the area under the collapsing URL bar and overflows. For readable text columns I cap width in `ch` — around `65ch` — since that maps directly to characters per line."

### Display & normal flow

**TL;DR**

`display` actually sets **two things**: an element's **outer** role (how it behaves toward siblings: `block` vs `inline`) and its **inner** role (how it lays out its children: `flow`, `flex`, `grid`). "Normal flow" is the default inner mode — blocks stack vertically, inline boxes flow horizontally and wrap like text.

**Say this in the interview**

> "`display` actually controls two independent things: the *outer* display type — how the box behaves toward its siblings, block versus inline — and the *inner* type — how it lays out its own children, flow, flex, or grid. So `inline-block` is really 'inline on the outside, block formatting on the inside,' which is why it flows in a line but still honours width and height, unlike a plain inline element that ignores both. Normal flow is the default: blocks stack vertically and full-width, inline boxes flow horizontally and wrap like text. Two things I lean on: `display: flow-root` to establish a block formatting context — it contains floats and stops margin collapse with no clipping, unlike the old `overflow: hidden` trick — and I'm careful with `display: contents` because, while it's great for flattening wrapper divs into a flex parent, it historically drops semantic elements from the accessibility tree, so I only use it on generic wrappers."

### Flexbox

**TL;DR**

Flexbox lays items out along **one axis** and distributes the **free space** left over. `flex: grow shrink basis` tells each item how to absorb or give up that space. The single detail that separates seniors from juniors: a flex item's default `min-width` is **`auto`** (its content size), which is why long text and images **overflow** — `min-width: 0` is the fix.

**Say this in the interview**

> "Flexbox is one-dimensional: items lay out along a main axis and the algorithm distributes leftover space. Each item starts at its `flex-basis`, then `flex-grow` hands out extra space and `flex-shrink` claws it back when there isn't enough. The distinction I always make is `flex: 1`, which is `1 1 0` — basis zero, so items split space equally regardless of content — versus `flex: auto`, which is basis `auto`, so items keep their content size and only share the *extra*. The gotcha I'd lead with is overflow: a flex item's default `min-width` is `auto`, which resolves to its min-content size — the longest word or an image's intrinsic width — so it refuses to shrink below that and blows out the container. The fix is `min-width: 0` on the item, or `min-height: 0` in a column. That one rule explains ninety percent of 'why is my flex layout overflowing' bugs. For spacing I use `gap`, and `margin: auto` for push-apart since it absorbs free space on whichever side you put it."

### Overflow & scroll containers

**TL;DR**

`overflow` decides what happens when content exceeds its box: `visible` (spills, default), `hidden` (clips), `scroll` (always shows bars), `auto` (bars only when needed). Any value other than `visible` turns the element into a **scroll container** *and* establishes a **BFC** — which has ripple effects on floats, margins, and `position: sticky`.

**Say this in the interview**

> "`overflow` decides whether an overflowing box spills, clips, or scrolls, but the important part is the side effects: any value other than `visible` turns the element into a scroll container *and* establishes a block formatting context. Two consequences I always keep in mind. First, you can't mix axes — if you set `overflow-x: hidden` and leave `overflow-y: visible`, the browser silently computes the visible axis to `auto`, so you get an unexpected scrollbar. Second, `overflow: hidden` on a wrapper becomes the nearest scroll container for `position: sticky` descendants, and since it usually doesn't actually scroll, the sticky element just stops working — that's the number-one broken-sticky cause. When I only need to clip without those side effects, I use `overflow: clip`, which doesn't create a scroll container or a BFC. And for any modal or drawer I set `overscroll-behavior: contain` so scrolling doesn't chain to the page behind it."

### Centering (all the ways)

**TL;DR**

"Centring a div" isn't one problem; it's a matrix of *inline vs block*, *horizontal vs vertical*, and *known vs unknown size* — and the reason the old tricks felt cursed is that `margin: auto` centres horizontally in flow but resolves to **zero** vertically. Flexbox and Grid make the whole matrix collapse to one line.

**Say this in the interview**

> "I don't think of centring as one trick — I think about which axis, whether the thing is inline or block, and whether I know its size. For nearly everything now I use `display: grid; place-items: center`, which centres on both axes for any size in one line. Flexbox with `justify-content`/`align-items` when I also need direction or wrapping — remembering those map to main and cross axis, so they swap when I go to `flex-direction: column`. For centring something *over* other content, like a spinner, I use absolute positioning with `top/left: 50%` and `transform: translate(-50%, -50%)`, which works without knowing the size because the translate percentage is relative to the element's own box while top/left is relative to the container. The old pain was that plain `margin: auto` only centres horizontally in flow, because block layout only hands out free space on the inline axis."

### Media queries

**TL;DR**

A media query is a boolean gate on a block of CSS, evaluated against the *viewport* and *device capabilities*; the senior moves are going mobile-first with `min-width`, sizing breakpoints in `em` so they respect user zoom, and querying *capabilities* (`hover`, `pointer`, `prefers-*`) rather than guessing at device widths.

**Say this in the interview**

> "A media query is just a conditional gate on CSS, evaluated against the viewport or device capabilities — it adds no specificity, so overrides still resolve by normal cascade rules. I go mobile-first with `min-width` so the base case is the small screen and each query *adds* rather than fights specificity downward. I size breakpoints in `em` rather than `px` because in a media query `em` tracks the browser's default font-size and zoom, so users who bump their font get an earlier, proportional breakpoint — a quiet accessibility win. And I lean on capability queries — `hover: hover`, `pointer: coarse`, `prefers-reduced-motion` — instead of guessing device widths, because that's what actually differs. The two things I never forget: the viewport meta tag, or mobile lies about its width, and that a card adapting to its own container needs container queries, not `@media`."

### Transitions

**TL;DR**

A transition interpolates a property between its **old and new computed values** whenever that value changes. It's the cheapest, most declarative way to animate — but it needs *two states and a trigger*, and it only works on properties the browser knows how to interpolate.

**Say this in the interview**

> "A transition is a reactive rule — when a property's value changes, interpolate instead of snapping. So it always needs two states and a trigger, which is what distinguishes it from keyframes that run on their own timeline. I keep transitions to `transform` and `opacity` where I can, because those can run on the compositor and stay smooth, whereas transitioning `width` or `top` forces layout every frame. Two things I flag: you can't transition to `height: auto` the traditional way — I'll use a `grid-template-rows` `0fr` to `1fr` trick or the newer `interpolate-size`; and to animate something appearing from `display: none` I combine `transition-behavior: allow-discrete` with `@starting-style` so there's a 'before' state to move from. And I never use `transition: all` — it animates things I didn't mean to."

### CSS Modules & scoping

**TL;DR**

A CSS Module is a plain `.css` file where every class name is **rewritten to a unique string at build time** and handed back to your JS as an object. Scoping is achieved by *renaming*, not by any runtime or shadow boundary — so you keep 100% real CSS with zero global collisions and zero runtime cost.

**Say this in the interview**

> "CSS Modules solve the global-namespace problem by renaming. At build time every class in a `.module.css` file gets rewritten to a unique hashed name and exported as a JS object, so I write plain CSS and reference `styles.title` instead of a string — collisions become mechanically impossible with zero runtime. It's important that it's *not* Shadow DOM: there's no encapsulation boundary, just renaming, so it stays ordinary cascade-driven CSS. The feature I lean on is `composes`, which shares declarations by applying multiple class names rather than copying rules, so specificity stays flat. The limitation is dynamic styling — I can't interpolate a prop into a value — so when I need that I set a CSS custom property inline in JS and read it with `var()` inside the module. That combination gives me scoping, zero runtime, and dynamic values without reaching for a runtime CSS-in-JS library."
