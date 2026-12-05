# Testing — Medium

### What to test (and what not to)

**TL;DR**

Test **behaviour the user can observe**, through the public interface, and mock only the true system boundary. Don't test implementation details — state variable names, private methods, whether a function was *called* — because those tests break on refactors that changed nothing the user sees.

**Say this in the interview**

> "My rule is: test behaviour the user or caller can observe, and mock only the real system boundary. Concretely, I ask 'would someone notice if this changed?' — if yes it's behaviour worth a test, if no it's an implementation detail like a state variable name, and testing it just creates false failures on refactor. The anti-pattern I actively avoid is asserting a mock was called, because that's green even when the real integration is broken; I assert the visible effect instead. I mock at the architecture boundary — network via MSW, the clock, randomness — never my own modules. And I prioritise by risk: the reused formatter and the checkout reducer get tests, the trivial pass-through doesn't, and I always cover the loading, empty, and error states because that's where real bugs live, not the happy path I already looked at."

### Test-driven development

**TL;DR**

TDD is **red → green → refactor**: write a failing test that describes the behaviour you want, make it pass with the least code, then clean up under a green safety net. It's not a testing technique — it's a **design technique** whose test suite is a by-product, and that reframing is the entire interview answer.

**Say this in the interview**

> "TDD is red-green-refactor, but I'd frame it as a design technique rather than a testing one — writing the test first makes me the first consumer of my own API, so bad design shows up as awkward setup while it's still cheap to change. Watching the test actually fail matters, because that's my only evidence the test works at all; a test that never went red might be asserting nothing. Then the simplest code that passes, then refactor under a green bar — and the refactor step is the payoff, not an optional extra. Where I get the most value is bug fixes: I reproduce the bug as a failing test first, so the fix is verified and I've got a permanent regression guard. Where I don't use it is exploratory or visual work — I'll spike first, then test-drive the real implementation."

### Flaky tests & determinism

**TL;DR**

A flaky test is one that passes and fails on the *same* code, and it's almost never random: it's a **hidden input** — time, order, network, animation, or a race between your assertion and the app's async work. Retries hide flake; they don't fix it. The cure is to remove the nondeterminism or wait on the right signal.

**Say this in the interview**

> "I treat a flaky test as a real bug report, not noise — it means the test has a hidden input, and there are only a handful of candidates: time, test order, an async race, the network, or animation. So I go looking for which one rather than re-running. The most common by far is asserting before the app's async work finished — the fix is waiting on a signal, like RTL's `findBy` or a Playwright locator that auto-waits, never a fixed sleep, because a sleep is a bet on machine speed that's both too slow and too short. For time I freeze the clock; for order I reset shared state and actually run the suite shuffled, because if random order breaks me I already have coupling. I'll use retries on CI, but only with traces on first retry and the flake reported — retries are a way to *see* flake, not to hide it."

### React Testing Library (RTL)

**TL;DR**

RTL tests your component the way a user experiences it — by rendering to a DOM and querying by accessible role and text, never by reaching for internal state, props, or instances — so your tests survive refactors and only break when the *behaviour* breaks.

**Say this in the interview**

> "RTL's whole philosophy is that the more a test resembles how the app is actually used, the more confidence it gives. So it deliberately gives you no way to read state or props — you render to a DOM and query by accessible role, label, and text, the way a user or screen reader would. That makes tests survive refactors: they only break when behaviour breaks. I follow the query priority — role and label first, `getByTestId` only as an escape hatch — and I use `userEvent` over `fireEvent` because it simulates the full interaction sequence. The verbs matter too: `getBy` to assert something exists, `queryBy` to assert it's absent because it returns null instead of throwing, and `findBy` for things that appear after an async update. A nice side effect: if I can't query it accessibly, that's usually a real a11y bug, not a testing problem."

### Query priorities & user-centric tests

**TL;DR**

Testing Library ranks its queries by how closely they mirror how a real user (and assistive tech) finds things: **role → label → text → alt/title → test-id**, and picking the highest one you can is simultaneously a test-quality and an accessibility check.

**Say this in the interview**

> "Testing Library ranks queries by how closely they mirror how real users and assistive tech find things: role and accessible name first, then label, then visible text, and `getByTestId` dead last because a test id is invisible to users. I treat that ladder as an accessibility check, not just a style rule — if I can't select a button by its role and name, a screen reader can't announce it either, so the test failing is telling me about a real bug. So I default to `getByRole('button', { name: /save/i })`, use `getByLabelText` for form fields, and only drop to a test id for third-party markup I don't control. When I'm unsure what's queryable I use `logRoles` or the Testing Playground to see the computed roles. The mindset is: make the UI accessible, and the resilient query falls out for free."

### Testing hooks

**TL;DR**

Hooks can't run outside a component, so `renderHook` mounts a throwaway host component to call yours and hands back a `result.current` reference — but the *default* answer is usually "test the component that uses the hook", and `renderHook` earns its place only for reusable, standalone hooks.

**Say this in the interview**

> "Hooks only work inside a render, so `renderHook` mounts a tiny host component that calls the hook and exposes its return value as `result.current`. Two things I'm careful about: `result.current` is re-assigned each render, so I always read through it at assertion time rather than destructuring early, and any state update I trigger myself gets wrapped in `act` so React flushes before I assert. I use `rerender` to exercise dependency arrays and `unmount` to prove the hook cleans up its listeners — that cleanup test catches the most common real bug and most people skip it. But my default is to test the component that uses the hook. A hook used by one component is an implementation detail; I only test it directly when it's a genuinely reusable API with many call shapes."

### Snapshot testing (and its traps)

**TL;DR**

A snapshot asserts "the output is byte-identical to last time", which is not a specification — it's a **change detector**, and because the fix for a failure is pressing `u`, large snapshots reliably decay into rubber-stamped noise that catches nothing.

**Say this in the interview**

> "A snapshot isn't a specification — it's a change detector. It asserts the output is identical to whatever was recorded last time, and nobody ever decided that recording was correct. The failure mode is social: when a snapshot fails, the fix is one keystroke, `-u`, so on a 300-line component dump that nobody reviews, real regressions get rubber-stamped in as the new baseline. So I use them where output is small, stable, and serialisable — formatted strings, error messages, generated CSS, a reducer's state shape — and I prefer inline snapshots so the expectation shows up in the PR diff. For components I write explicit RTL assertions about behaviour instead, and if I genuinely want to catch visual change I use screenshot-based visual regression, because a DOM snapshot catches neither behaviour nor appearance. I'd also make sure CI runs with `--ci` so new snapshots can't be auto-written by the run that's supposed to verify them."

### Mocking (modules, timers, functions)

**TL;DR**

A mock is a test double you *control*: a stand-in that records how it was called and returns whatever you tell it. The senior skill isn't the API — it's knowing **what** to replace (nondeterministic seams: network, clock, randomness, the module boundary) and what to leave real, because every mock you add is a coupling to implementation you'll pay for on the next refactor.

**Say this in the interview**

> "I think in terms of test doubles — stub, spy, mock, fake — and `jest.fn` is the primitive under all of them. My rule is to mock at the seams: the network, the clock, randomness, third-party SDKs — the stuff that's nondeterministic or that I don't own — and to leave my own logic real, so I'm testing behaviour, not my own mocks. For modules I lean on partial mocks with `requireActual` so I only fake the one export I need. The details I stay sharp on: `jest.mock` is hoisted above imports, and I keep `mockClear`, `mockReset`, and `mockRestore` straight — the last one only applies to `spyOn` and it's the usual cause of state bleeding between tests. And I know ESM breaks naive mocking because bindings are live, so on modern stacks I reach for Vitest's `vi.mock` or Jest's `unstable_mockModule`."

### Mocking network with MSW

**TL;DR**

Mock Service Worker intercepts requests at the **network layer** (a Service Worker in the browser, a request interceptor in Node) instead of stubbing `fetch`. Your code runs its *real* data-fetching path — same client, same URL, same headers — and MSW answers with a canned response, so one set of handlers serves unit tests, Storybook, and the dev server without a single line of app code knowing it's faked.

**Say this in the interview**

> "MSW intercepts at the network boundary — a Service Worker in the browser, a request interceptor in Node — so my component runs its real fetch path and MSW answers on the wire. The big win over stubbing `fetch` is decoupling: the handlers describe the HTTP contract, so they survive swapping the client or refactoring the data layer, and I reuse the exact same handlers in unit tests, Storybook, and local dev. In tests I set `onUnhandledRequest: 'error'` so a forgotten URL fails loudly, and I lean on `server.use()` to override a single endpoint per test — 500s, slow responses, empty states — then `resetHandlers()` in `afterEach` to keep tests isolated. The one thing I watch is that Node has no origin, so URL matching sometimes needs an absolute base that the browser doesn't."

### Fake timers & async testing

**TL;DR**

Fake timers replace `setTimeout`/`Date`/`requestAnimationFrame` with a **manually-advanced clock**, turning "wait 5 real seconds" into "advance 5 virtual milliseconds" — but they only move *timers*, not *microtasks*, which is why the classic bug is a test that advances the clock and then asserts before the promise chain has flushed.

**Say this in the interview**

> "Fake timers swap the global scheduler for an in-memory clock I advance by hand, so a 300ms debounce test runs in microseconds and deterministically. The key thing I'd flag is that they only control the *macrotask* queue — `setTimeout`, `setInterval`, `rAF`. They do nothing for promises. So if the timer callback `await`s something, advancing the clock fires the callback but my assertion still runs before the promise settles. The fix is `await jest.advanceTimersByTimeAsync()`, which flushes microtasks between timers, or just `waitFor` after advancing. The other thing I always do is pass `advanceTimers` to `userEvent.setup()` — user-event awaits a real timeout between keystrokes, so with a frozen clock the test deadlocks. And I restore real timers in `afterEach`, because a leaked fake clock fails tests in completely unrelated files."

### Integration testing

**TL;DR**

An integration test renders a **real component tree** and drives it like a user, mocking **only the network boundary** — it's the highest confidence-per-millisecond test you can write, because frontend bugs live in the wiring between units, and that wiring is precisely what unit tests mock away.

**Say this in the interview**

> "An integration test renders the real component tree — state, router, context, my whole data layer — and drives it through the DOM like a user. The only thing I fake is the network, with MSW, because HTTP is the one true boundary I don't own. I specifically avoid `jest.mock` on my own modules: that deletes my fetch wrapper and error handling from the test, which is exactly where the bugs are. I query by role rather than test ID, partly because it's how users identify things and partly because if `getByRole` can't find my button, a screen reader can't either — so it's a free accessibility check. The reason I put most of my budget here is that frontend bugs are almost always wiring bugs, and wiring is what unit tests mock away. The honest limitation is that mocked handlers can drift from the real API, so I still keep a few E2E on the critical paths to prove the contract."

### E2E with Cypress

**TL;DR**

Cypress runs **inside the browser alongside your app** (not driving it remotely), which gives it a killer DX — time-travel debugging, automatic retry-ability — at the cost of one architectural constraint: **no `async/await`**. Commands are queued and chained, and `cy.get(...)` retries until it passes.

**Say this in the interview**

> "The thing to understand about Cypress is that it runs inside the browser next to your app, and its commands are a queued chain, not promises — so `await` doesn't apply, and you chain with `.should()` for assertions or `.then()` when you genuinely need the value. Its anti-flake mechanism is retry-ability: `cy.get(...).should(...)` re-runs the query until the assertion passes or it times out, so I never write fixed `cy.wait(3000)` sleeps — I intercept the request, alias it, and `cy.wait('@alias')` for a deterministic wait. I select with `data-cy` attributes so tests don't break on styling or copy changes. Its superpower is interactive debugging — time-travel snapshots for every command. Where I'd pick Playwright instead is when I need real parallelism, multiple tabs or origins, or WebKit coverage."

### Visual regression testing

**TL;DR**

Visual regression testing renders a component, screenshots it, and **diffs the pixels against an approved baseline** — catching the entire class of "it looks broken" bugs that assertions can't express. The whole game is **taming false positives**: fonts, animations, and antialiasing will wreck you if you don't control them.

**Say this in the interview**

> "Visual regression testing screenshots a rendered component and diffs it pixel-by-pixel against an approved baseline — it catches the whole class of appearance bugs that assertions can't express, like a broken font fallback or a 4px layout shift. The real work isn't the diffing, it's determinism: the render has to be identical run-to-run except for the actual change. So I disable animations, wait on `document.fonts.ready`, mask dynamic content like timestamps, and — critically — generate baselines in the same containerized environment CI runs in, because font antialiasing differs across OSes and that's the number-one cause of false positives. I prefer component-level shots over full-page because the surface is smaller and failures are pinpointed, which is why the Storybook-plus-Chromatic stack is so common. And I never auto-update baselines on failure — a human reviews the diff first, otherwise you approve the bug."

### Accessibility testing

**TL;DR**

Automated a11y checks (axe) catch roughly **30–40%** of WCAG issues — the machine-detectable ones like missing labels and low contrast. They are a cheap regression net, not a certificate of accessibility. The other 60% (focus order, screen-reader coherence, "is this actually operable?") only falls out of tests written the way an assistive-tech user *reaches* the UI.

**Say this in the interview**

> "I run accessibility testing in two layers. First, automated scanning with axe on the rendered output — jest-axe in unit tests, axe-core in Playwright — as a cheap regression floor. But I'm explicit that axe only catches the machine-detectable ~30–40% of WCAG: missing labels, bad contrast, structural issues. It says nothing about whether the thing is *operable*. So the second layer is behavioural tests that query the DOM by role and accessible name — the same path a screen reader takes — and drive the keyboard: is focus moved into the modal and trapped, does the toggle expose `aria-pressed`, does the error land in a live region. If a test can't find an element by role and name, neither can a screen-reader user, so the test doubles as an a11y assertion. And none of that replaces one manual pass with VoiceOver and keyboard-only, which I'd always budget for on critical flows."

### Component testing (Storybook)

**TL;DR**

A Storybook **story is a test fixture you can also see.** Modern Storybook runs those stories in a *real browser* (via Vitest + Playwright), so the same `play` function that documents an interaction also asserts it — closing the gap where jsdom lies about layout, focus, and visibility, without the cost of a full E2E stack.

**Say this in the interview**

> "I treat a Storybook story as a fixture that's simultaneously documentation and a test. Each named export is the component in one state, defined with args, and that single definition feeds the test runner, the visual-regression tool, and the a11y addon — so I write the state once and test it three ways. For behaviour I attach a `play` function that queries by role, drives real clicks and typing with userEvent, and asserts — and modern Storybook runs that in real Chromium via Vitest and Playwright, which matters because jsdom has no layout engine and lies about visibility and focus. That puts component testing right between unit and E2E: isolated like a unit test, mocking the network, but rendered in a real browser like E2E. The one thing I'm clear on is that it doesn't replace true end-to-end coverage through the router and backend, and that a passing interaction test still needs a visual snapshot alongside it to catch CSS regressions."
