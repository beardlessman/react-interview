# DSA for Frontend — Medium

### Analyzing loops & recursion

**TL;DR**

To read a loop's complexity, ask *"how many times does the body run relative to `n`?"*; to read recursion, count **how many calls × how much work each does** — most often via the recurrence `T(n) = a·T(n/b) + work`, which the Master Theorem turns into an answer.

**Say this in the interview**

> "For loops I look at nesting: sequential loops add, nested loops multiply, and I read the inner bound carefully — a loop that doubles its counter is log n, and one bounded by the outer index is triangular, so O(n²). For recursion I picture the call tree — complexity is the number of calls times the work per call. A single recursive call on half the input is log depth; one call on n-1 is linear; two calls that decrement is exponential, which is the subsets-and-permutations family. When I see the same subproblem recomputed — like naive Fibonacci — I memoise to collapse the tree to O(n), or go bottom-up iterative to also drop the stack cost. And I always mention recursion depth as a space cost, because JS doesn't reliably optimise tail calls, so deep recursion can overflow."

### Amortized analysis (dynamic arrays)

**TL;DR**

Amortised analysis is the *average cost per operation across a long run*, not the worst single op. `array.push` is **O(1) amortised** even though one push in every batch secretly reallocates and copies the whole array — because doubling capacity spreads that O(n) copy thin over the n cheap pushes before it.

**Say this in the interview**

> "`array.push` is O(1) *amortised*, and the word amortised is the whole point. The backing store is fixed-size, so when it fills, the engine allocates a bigger block — roughly double — and copies everything over, which is O(n). But because it doubles, resizes get exponentially rarer: reaching n elements copies about 2n items total across all resizes, so spread over n pushes that's a constant per push. If it grew by a fixed amount instead of doubling, you'd resize constantly and it'd be O(n) per push. The catch is that amortised isn't latency-safe — one push occasionally stalls to copy the whole array — so in a hot loop where I know the size, I pre-allocate. And I never build a queue with `shift()`, because that re-indexes every element and turns the loop into O(n²)."

### Linked lists

**TL;DR**

A linked list is nodes chained by pointers, so **insert/delete at a known position is O(1)** (just rewire pointers) but **random access is O(n)** (you must walk from the head). Almost every linked-list interview problem is solved by **two pointers** — usually a slow/fast pair — and by carefully not losing the `next` you're about to overwrite.

**Say this in the interview**

> "A linked list trades random access for O(1) splicing — insert or delete is just rewiring pointers, but only if I already hold the node, and finding it is O(n), which is why real uses pair it with a hashmap. Almost every problem here is two pointers. Slow and fast — Floyd's — gives me cycle detection, the midpoint, and the nth-from-end all in O(n) time and O(1) space. Reversal is `prev`/`curr` flipping links, and the one discipline that matters is saving `next` before I overwrite it, or I orphan the tail. I reach for a dummy head node to kill the front-of-list edge cases. And I'd be honest that in production I'd usually just use an array — cache locality beats theoretical O(1) inserts — but the pattern is real in an LRU cache, which is a doubly linked list plus a map for O(1) get and eviction, and in things like React's Fiber tree."

### Trees & binary trees

**TL;DR**

A tree is nodes with children and no cycles; **the DOM is a tree**, so this is the most frontend-relevant structure in DSA. Master the four traversals (DFS: pre/in/post-order, plus BFS level-order) and recursion becomes your default tool — most tree problems are "visit every node and combine the children's answers."

**Say this in the interview**

> "A tree is a recursive structure, so recursion is my default — I solve a node by combining its children's answers, like height being one plus the max of the children. I pick DFS when I'm going deep and backtracking — path sums, height, root-to-leaf checks — and BFS with a queue when I need level-by-level work or the shortest path in edges. The trade-off people miss is space: DFS costs O(height), BFS costs O(width), so tree shape decides. For a BST, in-order traversal gives me sorted output, which is how I'd validate one or find the kth smallest — though I'd validate with min/max bounds, not just local comparisons. And I'd point out this is the most frontend-relevant structure there is: the DOM is a tree, event bubbling and `querySelectorAll` are traversals, and the Virtual DOM diff is literally walking two trees."
