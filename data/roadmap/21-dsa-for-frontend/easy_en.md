# DSA for Frontend — Easy

### Big-O notation (time & space)

**TL;DR**

Big-O describes how the work **grows as the input grows**, ignoring constants and small terms. It answers one question — "if `n` doubles, what happens?" — and it's the language interviewers use to reject an O(n²) solution before you finish typing it.

**Say this in the interview**

> "Big-O is about how the work scales as the input grows — I drop constants and lower-order terms and name the growth class. So my first instinct is to classify: is this a single pass, O(n)? A nested loop over the same data, O(n²)? A halving search, O(log n)? Then I ask whether I can trade space for time — the classic move is a Set or Map to turn an O(n²) nested scan into O(n) time with O(n) space. I'm careful about two things: hidden costs like `includes` or `indexOf` inside a loop, which quietly make it quadratic, and keeping separate variables for separate inputs — `O(n·m)`, not `O(n²)`. And I'll always state the space cost alongside the time cost, including recursion's stack depth, because that's a real constraint at scale."

### Arrays & string manipulation

**TL;DR**

Most array/string interview problems are a **two-pointer** or **sliding-window** problem in disguise: instead of a nested loop that rescans (O(n²)), you keep one or two indices moving through the data in a single pass (O(n)). Recognising which pattern applies is 80% of the solve.

**Say this in the interview**

> "My first move on an array or string problem is to avoid the nested-loop rescan. If the data's sorted or symmetric, two pointers walking inward or a slow/fast pair gets me O(n) with O(1) space. If it's about a contiguous substring or subarray with a constraint — longest, at most k, no repeats — that's a sliding window: I grow the right edge, and shrink the left when the window breaks its rule, so each index is touched at most twice and it's O(n). And if it's about counts or membership, a Map or Set. Two things I'm careful about in JS specifically: strings are immutable, so I spread to an array, mutate, and join — and I spread rather than `split('')` so emoji and astral characters survive. And `sort` is string-based and mutating by default, so I always pass a numeric comparator."

### Hash maps & sets

**TL;DR**

A hash map trades **O(n) space for O(1)-average lookup**, and that single trade is the most common way to turn an O(n²) interview solution into O(n). When you see "have I seen this before?", "count of", or "find the pair" — reach for `Map` or `Set`.

**Say this in the interview**

> "The moment my brute force is 'for each element, scan the rest', I reach for a Map or Set — it trades O(n) space for O(1)-average lookup and collapses the O(n²) to O(n). Two Sum is the archetype: I walk once, and for each element ask the map whether I've already seen its complement. I use `Map`/`Set` rather than a plain object deliberately — they take any key type without string coercion, they don't have prototype-key traps, they give me `.size` in O(1), and they preserve insertion order. The gotcha I watch for is that object keys compare by reference, so if I need value equality I serialise to a string key. And lookup is O(1) *average* — worst case O(n) if everything collides — which I'll state honestly. For metadata tied to DOM nodes I use a WeakMap so it doesn't leak."

### Stacks & queues

**TL;DR**

A **stack** is LIFO (last in, first out); a **queue** is FIFO (first in, first out). The signal: reach for a stack when you need to remember "the most recent unresolved thing" (matching brackets, undo, DFS), and a queue when you must process "in arrival order" (BFS, task scheduling, rate-limit buffers).

**Say this in the interview**

> "Stack is LIFO, queue is FIFO — the whole choice is which end you remove from. I reach for a stack when the problem is about the *most recent unresolved item*: bracket matching, undo, or depth-first traversal where I explicitly manage a stack instead of recursing. I reach for a queue when order of arrival matters — breadth-first traversal, scheduling, buffering. In JS the stack is trivial: an array with `push`/`pop`, both O(1). The queue is where people slip, because `shift` is O(n) — it re-indexes everything — so a `shift` loop is secretly O(n²). I implement a real queue with either a head pointer or two stacks for O(1) amortised. And I'd point out these aren't abstractions in frontend — the call stack, the browser history, and the event loop's task queues are literally these structures."
