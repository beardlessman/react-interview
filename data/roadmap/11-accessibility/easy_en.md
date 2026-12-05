# Accessibility — Easy

### Semantic HTML first

**TL;DR**

The right HTML element already comes with a role, a name, keyboard behaviour, focus, and state — for free and for every assistive technology. Reaching for `<div>` + ARIA + JS to rebuild `<button>` is choosing to reimplement, badly, what the platform ships correctly.

**Say this in the interview**

> "My default is to reach for the element that already *is* the thing. The browser builds an accessibility tree from my markup, and native elements populate it correctly for free — a `<button>` comes with the button role, focus, tab order, Enter-and-Space activation, and a disabled state, whereas a `<div>` is a generic node I'd have to rebuild by hand with tabindex, keydown handlers, and ARIA, and I'd still miss forced-colors and voice control. So I treat semantic HTML as the accessibility layer, not markup I decorate afterward. I use landmarks and a real heading hierarchy so screen-reader users can jump around, and I only reach for ARIA when there's genuinely no native element — a combobox, say — and even then I start from the closest semantic base and add the minimum."

### Color contrast

**TL;DR**

Text must clear a **4.5:1** contrast ratio against its background (3:1 for large text); UI parts and graphics must clear **3:1**. The ratio is computed from *relative luminance*, not the colours you'd eyeball — which is why "it looks fine on my monitor" is not evidence.

**Say this in the interview**

> "Contrast is a measured luminance ratio, not a vibe — WCAG computes it from relative luminance, which is heavily green-weighted, so you genuinely can't judge it by how bold a colour looks. The AA bar is 4.5:1 for normal text, and it drops to 3:1 for large text, which is precisely defined as 24 pixels regular or about 18.7 bold. The criterion people forget is 1.4.11, non-text contrast: icon buttons, input borders, focus rings, and chart segments all need 3:1, so you can pass on your body text and still fail on the UI chrome. When a brand colour won't clear the bar, I don't lower the bar — I add a darker accessible text token and reserve the bright colour for large or non-text use. And contrast never covers colour-blindness on its own, so I encode state with an icon or text too, not colour alone. I verify with a tool at the token level, because eyeballing is unreliable."

### Text alternatives (alt, labels)

**TL;DR**

Every non-text thing that carries meaning needs a text equivalent, and every control needs an accessible name. `alt` conveys an image's *purpose in context* (and is deliberately **empty** for decoration); a `<label>` gives an input a name. Missing or wrong text alternatives are the single most common — and most consequential — a11y bug.

**Say this in the interview**

> "A text alternative supplies the *name* in the accessibility tree, and the rule that keeps me right is: describe the function, not the appearance. A logo that links home is `alt=\"Acme, home\"`, an informative chart's alt is its takeaway, and a purely decorative image gets an explicitly empty `alt`, because empty alt means 'skip me' whereas a *missing* alt makes readers announce the filename. For controls, the name comes from the accname algorithm — `aria-labelledby`, then `aria-label`, then a native `<label>` or alt, then title — and higher sources override, which is exactly why `aria-label` silently replaces visible button text and can break voice control. So I prefer a real visible `<label>` or `aria-labelledby`, and I never use a placeholder as a label because it fails contrast and disappears. The icon-only button is where I'm most careful: hide the SVG with `aria-hidden` and give the button a name with visually-hidden text."

### Skip links & landmarks

**TL;DR**

**Landmarks** (`<header>`, `<nav>`, `<main>`, `<aside>`, `<footer>`) carve the page into regions a screen reader can jump between, so users don't wade through everything linearly. A **skip link** is a landmark's poorer cousin for keyboard-only users: the first focusable element on the page, hidden until focused, that jumps past the repeated nav straight to `<main>`.

**Say this in the interview**

> "The goal is to spare screen-reader and keyboard users from traversing the whole page linearly. Landmarks handle the screen-reader side — I use semantic elements, `<header>`, `<nav>`, `<main>`, `<aside>`, `<footer>`, which map to landmark roles for free, and assistive tech lets users jump straight to any of them. The two things I get right are exactly one `<main>` and labelling repeated landmarks, because a list that reads 'navigation, navigation' is no help — I give each `<nav>` an `aria-label`. For keyboard-only users who aren't running a screen reader, I add a skip link: the first focusable element on the page, positioned off-screen so it's still in the tab order, that reveals on focus and jumps to `<main>`. I give the `<main>` target `tabindex='-1'` so focus actually moves into it rather than just scrolling the page."
