import type { CuriosityNote } from '../src/types/index.js';

export type CuratedNoteSeed = Omit<CuriosityNote, 'id'>;

/**
 * Hand-curated, atomic, transferable Go concepts for all 55 drills.
 * Each note attaches to a real Go construct in the drill's code and teaches
 * a rule or mental model that carries over to real-world Go codebases.
 */
export const CURATED_NOTES_BY_SLUG: Record<string, CuratedNoteSeed[]> = {
  // === 1. basics (Core Rhythm) ===
  'hello-world': [
    {
      match: 'package main',
      title: 'Executable Entry Package',
      explanation:
        'Only `package main` compiles into an executable binary; any other package name produces a library. Every `.go` file must declare its package on line 1.',
      contrast: 'Unlike Python or JS where any file can be run directly, Go requires `package main` plus `func main()`.',
    },
    {
      match: 'fmt.Println',
      title: 'Capitalized = Exported',
      explanation:
        'In Go, a leading uppercase letter (`Println`) makes an identifier exported (public) across packages. Lowercase identifiers are package-private—there are no `public` or `private` keywords.',
      contrast: 'Replaces `export` in JS/TS and `public`/`private` access modifiers in Java.',
    },
  ],
  values: [
    {
      match: '7.0/3.0',
      title: 'Strict Numeric Types',
      explanation:
        'Integer division truncates (`7/3 == 2`), while decimal literals (`7.0/3.0`) produce `float64`. Go never silently widens or mixes numeric types like `int` and `float64`.',
      contrast: 'Unlike JS where all numbers are floats, or Python 3 where `/` always returns a float.',
    },
    {
      match: 'true && false',
      title: 'Short-Circuit Booleans',
      explanation:
        'Go uses `&&`, `||`, and `!` on strict `bool` values and short-circuits evaluation from left to right. Non-boolean values like `0` or `""` are never truthy or falsy.',
      contrast: 'Unlike JS/Python truthiness, every `if` condition in Go must evaluate to an explicit `bool`.',
    },
  ],
  variables: [
    {
      match: 'var e int',
      title: 'Zero Values',
      explanation:
        'Every uninitialized variable in Go gets a deterministic zero value (`0`, `false`, `""`, or `nil`) rather than garbage or `undefined`. Designing structs so their zero value is immediately usable is a core Go idiom.',
      contrast: 'Eliminates JS `undefined` and uninitialized-variable bugs in C/C++.',
    },
    {
      match: 'f := "apple"',
      title: 'Short Declaration (:=)',
      explanation:
        '`:=` declares and initializes a variable with type inference in one step, and is only valid inside functions. At least one variable on the left side must be newly declared.',
      contrast: 'Similar to TypeScript `let`, except `:=` cannot be used at package level.',
    },
  ],
  constants: [
    {
      match: 'const d = 3e20 / n',
      title: 'Untyped Constants',
      explanation:
        'Untyped numeric constants in Go have arbitrary precision at compile time and adopt a concrete type only when context requires one. That lets `3e20 / n` compute cleanly without intermediate overflow.',
      contrast: 'Unlike `const` in JS (which only prevents reassignment), Go `const` values are resolved at compile time.',
    },
    {
      match: 'int64(d)',
      title: 'Explicit Conversions',
      explanation:
        'Go has no implicit type conversions—even between `int`, `int64`, and `float64` you must convert explicitly with `T(v)`. Passing untyped `n` to `math.Sin(n)` works only because `n` is an untyped constant.',
      contrast: 'Prevents silent precision loss common in C/Java/JS numeric coercion.',
    },
  ],
  for: [
    {
      match: 'for i <= 3',
      title: 'One Loop Keyword',
      explanation:
        'Go has no `while` or `do-while` keyword—`for` covers condition-only loops, 3-clause C-style loops, infinite loops (`for {}`), and `range` loops.',
      contrast: 'One construct replaces `for`, `while`, `for...of`, and `for...in` from JS/Java.',
    },
    {
      match: 'for i := range 3',
      title: 'Range Over Integer',
      explanation:
        'Since Go 1.22, `for i := range N` iterates `i` from `0` to `N-1`, and `for range N` repeats `N` times without a counter variable. It avoids off-by-one typos in counted loops.',
      contrast: 'Similar to Python `for i in range(3):`, built directly into the language.',
    },
  ],
  'if-else': [
    {
      match: 'if num := 9; num < 0',
      title: 'Scoped If-Init',
      explanation:
        'An `if` statement can start with a short setup statement before `;`, scoping that variable to the `if` and all its `else if`/`else` branches. This keeps helper and error variables from leaking into the outer function.',
      contrast: 'Go has no ternary operator (`a ? b : c`); explicit `if`/`else` is used instead.',
    },
    {
      match: 'if 7%2 == 0',
      title: 'No Parens, Mandatory Braces',
      explanation:
        'Conditions never need parentheses, but braces `{}` are always required even for single-line bodies. Opening `{` must stay on the same line due to Go automatic semicolon insertion.',
      contrast: 'Eliminates dangling-else and single-line indentation bugs from C/Java.',
    },
  ],
  switch: [
    {
      match: 'case time.Saturday, time.Sunday:',
      title: 'No Fallthrough & Multi-Case',
      explanation:
        'Go `switch` cases break automatically—you never write `break` to stop fallthrough. A single `case` can list multiple comma-separated values, and a tagless `switch {}` cleanly replaces `if`/`else if` chains.',
      contrast: 'Opposite of C/Java/JS where forgetting `break` silently falls into the next case.',
    },
    {
      match: 'switch t := i.(type)',
      title: 'Type Switch',
      explanation:
        'A type switch (`switch t := x.(type)`) inspects the concrete runtime type stored inside an interface (`any`) and binds `t` to that concrete type inside each `case`.',
      contrast: 'Cleaner and safer than chained `instanceof` checks in JS/Java or `isinstance` in Python.',
    },
  ],

  // === 2. collections (Slices & Maps) ===
  arrays: [
    {
      match: 'var a [5]int',
      title: 'Length Is Part of Type',
      explanation:
        'In Go, `[5]int` and `[4]int` are distinct, incompatible types, and arrays are copied by value when assigned or passed to functions. In practice, you reach for slices (`[]int`) unless you need a fixed-size value.',
      contrast: 'Unlike JS arrays or Python lists, Go arrays cannot grow and are not references.',
    },
    {
      match: '[...]int{100, 3: 400, 500}',
      title: 'Inferred & Indexed Literals',
      explanation:
        '`[...]` lets the compiler count the array length from the literal. Specifying `3: 400` jumps directly to index 3, filling skipped slots with zero values (`0`).',
    },
  ],
  slices: [
    {
      match: 'var s []string',
      title: 'Nil Slice Is Ready',
      explanation:
        'A slice header holds a pointer, length, and capacity over a backing array. A `nil` slice has `len == 0` and works seamlessly with `len`, `range`, and `append`—prefer `var s []T` over `[]T{}` when empty.',
      contrast: 'Unlike `null` arrays in JS/Java, appending to a `nil` slice in Go never throws.',
    },
    {
      match: 's = append(s, "d")',
      title: 'Always Reassign append',
      explanation:
        '`append` may allocate a new, larger backing array when capacity is exceeded, so you must assign its return value back to the slice variable. Slicing (`s[2:5]`) shares the same backing array—use `copy` for an independent duplicate.',
      contrast: 'Unlike JS `arr.push()`, `append` returns a new slice header rather than mutating in place.',
    },
  ],
  maps: [
    {
      match: 'make(map[string]int)',
      title: 'Initialize Before Writing',
      explanation:
        'Reading or deleting from a `nil` map is safe (returns the zero value), but writing to a `nil` map panics. Always initialize maps with `make(map[K]V)` or a literal before assigning keys.',
      contrast: 'Unlike JS objects/Maps, Go maps have no guaranteed iteration order.',
    },
    {
      match: '_, prs := m["k2"]',
      title: 'Comma-Ok Map Lookup',
      explanation:
        'A missing map key returns the value type zero value (`0` for `int`), so `m["k3"]` cannot distinguish "absent" from "stored 0". The two-value form `v, ok := m[k]` tells you whether the key actually exists.',
      contrast: 'Avoids Python `KeyError` exceptions or JS `undefined` ambiguity.',
    },
  ],
  'range-over-built-in-types': [
    {
      match: 'for _, num := range nums',
      title: 'Blank Identifier (_)',
      explanation:
        'Go treats unused local variables as compile errors to keep code clean. Use `_` to explicitly discard values you do not need, such as the index from `range` or an ignored return value.',
      contrast: 'Unlike Python where `_` is just a convention, `_` in Go binds nothing and cannot be read.',
    },
    {
      match: 'for i, c := range "go"',
      title: 'Range Over String = Runes',
      explanation:
        'Ranging over a string decodes UTF-8 code points (`rune`), yielding the starting byte offset `i` and rune `c`—not raw bytes. Ranging over a map visits keys in deliberately randomized order.',
      contrast: 'Indexing `s[i]` gives raw bytes, whereas `for i, r := range s` decodes full Unicode characters.',
    },
  ],

  // === 3. functions (Functions & Pointers) ===
  functions: [
    {
      match: 'func plusPlus(a, b, c int) int',
      title: 'Grouped Parameter Types',
      explanation:
        'When consecutive parameters share a type, you can omit the type on all but the last (`a, b, c int`). Go puts types after names so complex declarations read naturally left-to-right.',
      contrast: 'Reads like TypeScript (`a: number`) without colons, rather than C/Java (`int a, int b`).',
    },
    {
      match: 'return a + b',
      title: 'Explicit Returns Only',
      explanation:
        'Go always requires an explicit `return` statement—it never implicitly returns the last expression in a function body.',
      contrast: 'Unlike Rust or Ruby where the final expression is implicitly returned.',
    },
  ],
  'multiple-return-values': [
    {
      match: 'func vals() (int, int)',
      title: 'Multiple Return Values',
      explanation:
        'Functions can return multiple values directly without wrapping them in a struct or tuple object. This is the foundation for Go\'s `(result, error)` and `(value, ok)` idioms.',
      contrast: 'Replaces returning wrapper objects/arrays in JS or `Pair` classes in Java.',
    },
    {
      match: '_, c := vals()',
      title: 'Selective Unpacking',
      explanation:
        'Callers must receive all returned values or discard unwanted ones with `_`. You cannot silently ignore extra return values the way you can drop elements when destructuring.',
    },
  ],
  'variadic-functions': [
    {
      match: 'func sum(nums ...int)',
      title: 'Variadic Parameter (...T)',
      explanation:
        'A trailing `...T` parameter accepts zero or more arguments of type `T`. Inside the function body, `nums` is an ordinary `[]T` slice you can `len` and `range` over.',
      contrast: 'Equivalent to JS rest parameters (`...nums`) or Python `*args`.',
    },
    {
      match: 'sum(nums...)',
      title: 'Slice Unpacking (s...)',
      explanation:
        'To pass an existing slice into a variadic function, append `...` after the slice name. No copy is made—the function receives the same slice header.',
      contrast: 'Notice the `...` goes *after* the slice (`nums...`), unlike JS spread (`...nums`).',
    },
  ],
  closures: [
    {
      match: 'func intSeq() func() int',
      title: 'First-Class Functions',
      explanation:
        'Functions are ordinary values in Go—they can be returned from other functions, passed as callbacks, and stored in variables or struct fields.',
    },
    {
      match: 'return func() int',
      title: 'Lexical Closures',
      explanation:
        'An anonymous function captures variables from its enclosing scope by reference, keeping `i` alive on the heap as long as the returned closure exists. Each call to `intSeq()` creates independent state.',
      contrast: 'Works just like JS closures, without needing a class to encapsulate a tiny counter.',
    },
  ],
  recursion: [
    {
      match: 'var fib func(n int) int',
      title: 'Pre-Declare Recursive Closures',
      explanation:
        'An anonymous function cannot reference itself inside a `:=` declaration because the variable is not in scope until the right-hand side finishes. Declare `var fib func(...)` first, then assign the closure.',
      contrast: 'Unlike named `func fact(...)` declarations which are hoisted at package scope.',
    },
    {
      match: 'return n * fact(n-1)',
      title: 'Growable Goroutine Stacks',
      explanation:
        'Go does not guarantee tail-call optimization, so deep recursion consumes stack frames—though goroutine stacks start tiny (~2 KB) and grow dynamically up to a configurable limit.',
    },
  ],
  pointers: [
    {
      match: 'func zeroptr(iptr *int)',
      title: 'Pass-By-Value & Pointers',
      explanation:
        'Go is strictly pass-by-value: `zeroval(i)` receives a copy, so mutating it never affects the caller. Passing a pointer (`*int`) and dereferencing (`*iptr = 0`) lets a function mutate the caller\'s variable.',
      contrast: 'Go has no pointer arithmetic, making pointers safe compared to C/C++.',
    },
    {
      match: 'zeroptr(&i)',
      title: 'Address-Of (&) & Escape Analysis',
      explanation:
        '`&i` takes the memory address of `i`. Go\'s compiler uses escape analysis to decide automatically whether `i` stays on the stack or moves to the garbage-collected heap.',
    },
  ],

  // === 4. types (Structs & Interfaces) ===
  'strings-and-runes': [
    {
      match: 'len(s)',
      title: 'Strings Are UTF-8 Bytes',
      explanation:
        'A Go string is an immutable read-only slice of UTF-8 bytes, so `len(s)` counts **bytes**, not characters. Multi-byte characters like Thai or emoji take 2–4 bytes each.',
      contrast: 'Unlike Python `len(s)` (code points) or JS `s.length` (UTF-16 code units).',
    },
    {
      match: 'utf8.RuneCountInString(s)',
      title: 'Runes Are Unicode Code Points',
      explanation:
        'A `rune` is an alias for `int32` representing one Unicode code point (written with single quotes like `\'ส\'`). Use `utf8.RuneCountInString` or `for _, r := range s` to work with characters instead of bytes.',
    },
  ],
  structs: [
    {
      match: 'return &p',
      title: 'Safe to Return Local Address',
      explanation:
        'Returning `&p` from a function is completely safe in Go. Escape analysis detects that `p` outlives `newPerson` and automatically allocates it on the heap.',
      contrast: 'In C/C++ returning the address of a local variable is a dangling-pointer bug.',
    },
    {
      match: 'sp.age = 52',
      title: 'Automatic Pointer Dereference',
      explanation:
        'Dot access (`sp.age`) works identically on struct values and struct pointers—Go automatically dereferences `sp` so you never need a separate `->` operator.',
      contrast: 'Replaces `sp->age` in C/C++; unnamed struct literals (`struct { ... }{ ... }`) are great for one-off test tables.',
    },
  ],
  methods: [
    {
      match: 'func (r *rect) area()',
      title: 'Pointer Receiver (*T)',
      explanation:
        'Use a pointer receiver `(r *rect)` when a method needs to mutate the struct or avoid copying a large value. By convention, if any method on a type needs a pointer receiver, give all of them pointer receivers.',
      contrast: 'Go uses short 1–2 letter receiver names (`r`), never `this` or `self`.',
    },
    {
      match: 'func (r rect) perim()',
      title: 'Value Receiver & Auto-Convert',
      explanation:
        'A value receiver `(r rect)` gets a copy of the struct. Go automatically converts between `r` and `&r` on method calls (`r.area()` and `rp.perim()` both work seamlessly).',
    },
  ],
  interfaces: [
    {
      match: 'type geometry interface',
      title: 'Implicit Satisfaction',
      explanation:
        'Interfaces in Go are satisfied implicitly: any type that implements `area()` and `perim()` is a `geometry`, with no `implements` keyword. This lets you define small interfaces at the *consumer* site.',
      contrast: 'Similar to TypeScript structural typing, unlike nominal `implements` in Java.',
    },
    {
      match: 'if c, ok := g.(circle); ok',
      title: 'Safe Type Assertion',
      explanation:
        '`g.(circle)` extracts the concrete value from an interface. Always use the comma-ok form (`c, ok := g.(circle)`) unless you are certain of the type—the single-value form panics on mismatch.',
    },
  ],
  enums: [
    {
      match: 'StateIdle ServerState = iota',
      title: 'Typed Enums with iota',
      explanation:
        'Go models enums by pairing a custom underlying type (`type ServerState int`) with a `const` block using `iota` (0, 1, 2...). The named type prevents callers from accidentally passing raw `int` values.',
      contrast: 'Resets to `0` at each `const (` block and increments by 1 per constant spec.',
    },
    {
      match: 'func (ss ServerState) String() string',
      title: 'fmt.Stringer Interface',
      explanation:
        'Implementing `String() string` automatically satisfies `fmt.Stringer`, so `fmt.Println`, `fmt.Sprintf`, and logs print human-readable names (`"connected"`) instead of raw integers (`1`).',
      contrast: 'Equivalent to `toString()` in Java/JS or `__str__` in Python.',
    },
  ],
  'struct-embedding': [
    {
      match: 'base',
      occurrence: 2,
      title: 'Composition Over Inheritance',
      explanation:
        'Embedding `base` without a field name promotes its fields (`co.num`) and methods (`co.describe()`) directly onto `container`. `container` also automatically satisfies any interface that `base` implements.',
      contrast: 'Go has no classes or subclassing—embedding gives clean delegation without brittle inheritance hierarchies.',
    },
    {
      match: 'var d describer = co',
      title: 'Promoted Interface Satisfaction',
      explanation:
        'Because `base` defines `describe() string`, embedding `base` makes `container` satisfy `describer` automatically. You can still access the inner struct explicitly via `co.base`.',
    },
  ],
  generics: [
    {
      match: '[S ~[]E, E comparable]',
      title: 'Type Constraints & Tilde (~)',
      explanation:
        '`comparable` constrains `E` to types supporting `==` and `!=`. The tilde in `~[]E` matches both `[]E` and any user-defined named type whose underlying type is `[]E`.',
      contrast: 'Go generics use square brackets `[T any]` instead of angle brackets `<T>`.',
    },
    {
      match: 'SlicesIndex(s, "zoo")',
      title: 'Type Argument Inference',
      explanation:
        'When calling generic functions, Go usually infers type arguments from the value arguments (`SlicesIndex(s, "zoo")`), so explicit instantiation (`SlicesIndex[[]string, string]`) is rarely needed.',
    },
  ],

  // === 5. errors (Errors & Defer) ===
  errors: [
    {
      match: 'fmt.Errorf("making tea: %w", ErrPower)',
      title: 'Error Wrapping (%w)',
      explanation:
        'Using `%w` in `fmt.Errorf` adds human context while preserving the original error inside a wrap chain. Callers up the stack can still inspect the root cause without fragile string matching.',
      contrast: 'Never compare wrapped errors with `==`; always use `errors.Is` or `errors.As`.',
    },
    {
      match: 'errors.Is(err, ErrOutOfTea)',
      title: 'Unwrapping with errors.Is',
      explanation:
        '`errors.Is` walks the entire `%w` error chain to check whether any wrapped error matches a sentinel value like `ErrOutOfTea`. Define sentinel errors at package level with `var Err... = errors.New(...)`.',
      contrast: 'Replaces catching specific exception subclasses in Java/Python.',
    },
  ],
  'custom-errors': [
    {
      match: 'func (e *argError) Error() string',
      title: 'The Built-In error Interface',
      explanation:
        'Go\'s `error` type is a single-method interface: `type error interface { Error() string }`. Any struct implementing `Error() string` can carry structured context (codes, fields, timestamps) as an error.',
      contrast: 'Pointer receivers (`*argError`) are standard for custom errors so interface comparisons compare identity safely.',
    },
    {
      match: 'errors.AsType[*argError](err)',
      title: 'Typed Error Extraction',
      explanation:
        '`errors.AsType[T](err)` unwraps an error chain and returns `(val, true)` if any error matches concrete type `T`. Use `errors.Is` for sentinel values and `errors.AsType`/`errors.As` for structured error types.',
    },
  ],
  panic: [
    {
      match: 'panic("a problem")',
      title: 'Panic ≠ Exception',
      explanation:
        '`panic` aborts normal execution, unwinds deferred calls, and crashes the program. Reserve `panic` for truly unrecoverable programmer bugs or impossible invariants—return `error` for expected failures.',
      contrast: 'Unlike `throw`/`raise` in JS/Java/Python, panics are NOT idiomatic control flow in Go.',
    },
    {
      match: 'if err != nil',
      title: 'Explicit Error Handling',
      explanation:
        'Checking `if err != nil` right at the call site makes failure paths visible and keeps the happy path unindented (early return). Avoid hiding errors or ignoring them with `_`.',
      contrast: 'Go trades verbose `if err != nil` checks for zero hidden exception control flow.',
    },
  ],
  defer: [
    {
      match: 'defer closeFile(f)',
      title: 'Function-Scoped Cleanup',
      explanation:
        '`defer` schedules a call to run right before the enclosing function returns—even if a panic occurs. Arguments (`f`) are evaluated immediately when `defer` executes, and multiple defers run in LIFO (stack) order.',
      contrast: 'Replaces `try/finally` in Java/JS and `with` context managers in Python.',
    },
    {
      match: 'err := f.Close()',
      title: 'Check Close Errors on Writes',
      explanation:
        'Closing a file that was written to can surface buffered I/O flush errors, so production code checks `f.Close()` errors rather than blindly ignoring them.',
    },
  ],
  recover: [
    {
      match: 'defer func()',
      title: 'Recover Requires Defer',
      explanation:
        '`recover()` only catches a panic when called directly inside a deferred function. Calling `recover()` during normal execution (or outside a `defer`) simply returns `nil`.',
      contrast: 'Used mainly at boundaries like HTTP server handlers so one bad request cannot crash the whole server.',
    },
    {
      match: 'if r := recover(); r != nil',
      title: 'Contain, Don\'t Abuse Recover',
      explanation:
        'After a panic is recovered, execution resumes at the caller of the panicking function—lines after `mayPanic()` inside `main` still do not run. Prefer returning `error` over `panic`/`recover`.',
    },
  ],

  // === 6. concurrency (Goroutines & Channels) ===
  goroutines: [
    {
      match: 'go f("goroutine")',
      title: 'Lightweight Goroutines',
      explanation:
        'Prefixing any function call with `go` launches it concurrently on Go\'s M:N scheduler. Goroutines start with ~2 KB stacks, so spinning up thousands costs almost nothing.',
      contrast: 'Unlike OS threads in Java or viral `async`/`await` function coloring in JS/Python.',
    },
    {
      match: 'time.Sleep(time.Second)',
      title: 'Main Exit Kills Goroutines',
      explanation:
        'When `main()` returns, the entire process exits immediately without waiting for background goroutines. Real programs synchronize with `sync.WaitGroup` or channels instead of `time.Sleep`.',
    },
  ],
  channels: [
    {
      match: 'make(chan string)',
      title: 'Unbuffered Rendezvous',
      explanation:
        'An unbuffered channel (`make(chan T)`) has zero capacity: a send blocks until another goroutine is ready to receive, and vice versa. That handoff synchronizes both goroutines automatically.',
      contrast: 'Channels embody Go\'s proverb: "Share memory by communicating, not by sharing memory."',
    },
    {
      match: 'msg := <-messages',
      title: 'Arrow Shows Data Direction',
      explanation:
        'The `<-` arrow always points in the direction data flows: `ch <- v` sends into `ch`, while `v := <-ch` receives out of `ch`. Channels are strongly typed by their element type.',
    },
  ],
  'channel-buffering': [
    {
      match: 'make(chan string, 2)',
      title: 'Buffered Channel Capacity',
      explanation:
        'Passing a capacity (`make(chan T, 2)`) lets up to 2 sends proceed without a waiting receiver. Once the buffer is full, further sends block until a receiver drains space—giving built-in backpressure.',
      contrast: 'Unlike unbounded JS event queues, Go forces you to choose an explicit bound.',
    },
    {
      match: 'messages <- "buffered"',
      title: 'FIFO Ordering Guarantee',
      explanation:
        'Channels are strictly first-in, first-out (FIFO) queues. Sending `"buffered"` then `"channel"` guarantees receivers read `"buffered"` first and `"channel"` second.',
    },
  ],
  'channel-synchronization': [
    {
      match: 'done := make(chan bool, 1)',
      title: 'Completion Signaling',
      explanation:
        'A channel can act as a lightweight completion signal between goroutines. Buffering with size 1 ensures the worker never blocks forever if the receiver exits early.',
      contrast: 'In idiomatic Go, `chan struct{}` is often used instead of `chan bool` since `struct{}` takes 0 bytes.',
    },
    {
      match: '<-done',
      title: 'Blocking Receive Barrier',
      explanation:
        'A bare `<-done` blocks the current goroutine until a value arrives (or the channel is closed), discarding the value. For waiting on multiple goroutines, prefer `sync.WaitGroup`.',
    },
  ],
  'channel-directions': [
    {
      match: 'pings chan<- string',
      title: 'Send-Only Channel (chan<-)',
      explanation:
        'Restricting a parameter to `chan<- T` lets the function only send (and close)—attempting to receive is a compile-time error. Bidirectional channels convert to directional ones automatically at call sites.',
    },
    {
      match: 'pings <-chan string',
      title: 'Receive-Only Channel (<-chan)',
      explanation:
        'Restricting a parameter to `<-chan T` guarantees the function only reads from the channel and cannot accidentally send or close it. Directional types document ownership right in the signature.',
    },
  ],
  select: [
    {
      match: 'select {',
      title: 'Multiplexing Channels',
      explanation:
        '`select` blocks until one of its channel cases is ready, then runs that case. If multiple cases are ready at the same time, Go picks one uniformly at random to prevent starvation.',
      contrast: 'Looks like `switch`, but waits on concurrent channel readiness rather than values.',
    },
    {
      match: 'case msg1 := <-c1:',
      title: 'First-Ready Wins',
      explanation:
        'Wrapping `select` in a loop lets a goroutine coordinate multiple independent event sources (results, cancellations, ticks) in a single thread-safe place.',
    },
  ],
  timeouts: [
    {
      match: 'case <-time.After(1 * time.Second):',
      title: 'Select Timeout Pattern',
      explanation:
        '`time.After(d)` returns a channel that receives after duration `d`, letting `select` race an operation against a deadline. Inside tight loops, prefer `time.NewTimer` (or `context.WithTimeout`) to avoid timer allocation overhead.',
      contrast: 'Replaces `Promise.race([op, timeout])` in JS with built-in language syntax.',
    },
    {
      match: 'c1 := make(chan string, 1)',
      title: 'Buffer Prevents Goroutine Leak',
      explanation:
        'Buffering `c1` with capacity 1 is critical here: if the timeout fires first and nobody reads `c1`, the background goroutine can still send its result and exit instead of leaking forever.',
    },
  ],
  'non-blocking-channel-operations': [
    {
      match: 'default:',
      title: 'Non-Blocking Select',
      explanation:
        'Adding a `default` branch makes `select` immediately non-blocking: if no channel case is ready right now, `default` runs instead of waiting. This works for both non-blocking receives and sends.',
    },
    {
      match: 'case messages <- msg:',
      title: 'Try-Send Without Blocking',
      explanation:
        'Putting a send (`messages <- msg`) in a `select` with `default` attempts to deliver the value only if a receiver (or buffer slot) is immediately available—useful for dropping overflow metrics or heartbeats.',
    },
  ],
  'closing-channels': [
    {
      match: 'j, more := <-jobs',
      title: 'Comma-Ok Channel Receive',
      explanation:
        'Receiving with two values (`v, ok := <-ch`) reports whether `ch` is still open: `ok` becomes `false` (and `v` is the zero value) only after the channel is closed AND all buffered values are drained.',
    },
    {
      match: 'close(jobs)',
      title: 'Sender Closes, Never Receiver',
      explanation:
        'Closing a channel broadcasts completion to all receivers. Only the sender should close a channel—sending on or double-closing a closed channel panics, whereas receiving from a closed channel never blocks.',
    },
  ],
  'range-over-channels': [
    {
      match: 'for elem := range queue',
      title: 'Drain Until Closed',
      explanation:
        '`for v := range ch` receives values in a loop until `ch` is closed and drained, then exits cleanly. Forgetting to `close(ch)` on the sender side will cause this loop to block forever (deadlock).',
    },
    {
      match: 'close(queue)',
      title: 'Closing Preserves Buffered Items',
      explanation:
        'Closing a buffered channel does not discard items already inside it. Receivers continue reading `"one"` and `"two"` in order before the `range` loop terminates.',
    },
  ],

  // === 7. workers (Workers & Sync) ===
  timers: [
    {
      match: 'time.NewTimer(2 * time.Second)',
      title: 'Cancelable One-Shot Timer',
      explanation:
        'Unlike `time.Sleep`, a `time.Timer` fires on a channel (`timer.C`) so you can `select` on it or cancel it early with `Stop()`.',
    },
    {
      match: 'timer2.Stop()',
      title: 'Stop Returns Whether Canceled',
      explanation:
        '`timer.Stop()` prevents the timer from firing and returns `true` if it stopped the timer before expiry, or `false` if it had already fired or been stopped.',
    },
  ],
  tickers: [
    {
      match: 'time.NewTicker(500 * time.Millisecond)',
      title: 'Repeating Periodic Ticker',
      explanation:
        '`time.NewTicker` sends the current time on `ticker.C` at fixed intervals, dropping ticks if the receiver falls behind so work does not pile up.',
      contrast: 'Similar to JS `setInterval`, but synchronized cleanly through a channel.',
    },
    {
      match: 'ticker.Stop()',
      title: 'Always Stop Tickers',
      explanation:
        'Always `defer ticker.Stop()` when you create a ticker—and note that `Stop()` does not close `ticker.C`, so pair it with a `done` channel or `context.Context` to exit the loop.',
    },
  ],
  'worker-pools': [
    {
      match: 'for w := 1; w <= 3; w++',
      title: 'Bounded Concurrency Pool',
      explanation:
        'Spawning a fixed number of workers reading from one shared `jobs` channel caps concurrency cleanly. Go automatically distributes each job to whichever worker is free next (fan-out).',
    },
    {
      match: 'close(jobs)',
      title: 'Close to Shut Down Workers',
      explanation:
        'Because every worker loops with `for j := range jobs`, closing `jobs` after enqueuing all work cleanly terminates all 3 worker goroutines once the queue empties.',
    },
  ],
  waitgroups: [
    {
      match: 'var wg sync.WaitGroup',
      title: 'Zero-Value WaitGroup',
      explanation:
        '`sync.WaitGroup` tracks a group of goroutines until all finish. Its zero value is ready to use immediately—never copy a `WaitGroup` by value after first use (pass `*sync.WaitGroup` if needed).',
    },
    {
      match: 'wg.Go(func()',
      title: 'Modern wg.Go (Go 1.25+)',
      explanation:
        '`wg.Go(fn)` increments the counter, launches `fn` in a goroutine, and calls `wg.Done()` automatically when `fn` returns—eliminating classic `Add`/`defer Done` placement bugs.',
      contrast: 'Also pairs with Go 1.22+ per-iteration loop variables, so capturing `i` in the closure is race-free.',
    },
  ],
  'rate-limiting': [
    {
      match: 'time.Tick(200 * time.Millisecond)',
      title: 'Channel-Based Rate Limiter',
      explanation:
        'Blocking on `<-limiter` before each request throttles throughput to one event per tick. For long-lived services where the limiter must be shut down, use `time.NewTicker` (or `x/time/rate`) so it can be stopped.',
    },
    {
      match: 'make(chan time.Time, 3)',
      title: 'Token-Bucket Bursts',
      explanation:
        'Pre-filling a buffered channel of size 3 creates a simple token bucket: up to 3 requests pass immediately, and subsequent requests are paced by the background refill goroutine.',
    },
  ],
  'atomic-counters': [
    {
      match: 'var ops atomic.Uint64',
      title: 'Lock-Free Atomic Types',
      explanation:
        '`atomic.Uint64` provides hardware-level thread-safe increments (`Add`) and reads (`Load`) without a mutex. Plain `ops++` across goroutines is a data race.',
      contrast: 'Prefer `sync/atomic` for single counters or flags; use `sync.Mutex` for multi-field invariants.',
    },
    {
      match: 'ops.Load()',
      title: 'Race-Free Reads with Load()',
      explanation:
        'Always read atomic values through `.Load()` rather than direct field access. Run `go test -race` to automatically catch unprotected concurrent reads and writes.',
    },
  ],
  mutexes: [
    {
      match: 'c.mu.Lock()',
      title: 'Protect Shared Maps with Mutex',
      explanation:
        'Go maps are NOT safe for concurrent writes—concurrent map writes crash the runtime. Embedding or pairing a `sync.Mutex` beside the data it guards is the standard Go pattern.',
      contrast: 'Never copy a struct containing a `sync.Mutex` by value—always use pointer receivers (`*Container`).',
    },
    {
      match: 'defer c.mu.Unlock()',
      title: 'Lock + Defer Unlock Idiom',
      explanation:
        'Pairing `c.mu.Lock()` with `defer c.mu.Unlock()` on the very next line guarantees the lock is released on every return path and even on panic, preventing deadlocks.',
    },
  ],
  'stateful-goroutines': [
    {
      match: 'var state = make(map[int]int)',
      title: 'Single-Owner Confinement',
      explanation:
        'Keeping `state` local to one goroutine guarantees zero data races without any mutex: other goroutines send request structs (`readOp`/`writeOp`) over channels to interact with it.',
      contrast: 'Compare with `sync.Mutex`: mutexes are simpler for pure shared-memory maps, while actor goroutines shine for stateful I/O pipelines.',
    },
    {
      match: 'resp chan int',
      title: 'Reply-Channel Pattern',
      explanation:
        'Embedding a per-request response channel (`resp chan int`) inside the request struct lets the owning goroutine send the answer directly back to the exact caller that asked.',
    },
  ],

  // === 8. stdlib (Stdlib & I/O) ===
  json: [
    {
      match: '`json:"page"`',
      title: 'Exported Fields & Struct Tags',
      explanation:
        '`encoding/json` only marshals/unmarshals exported (capitalized) struct fields. Backtick struct tags like `` `json:"page"` `` customize JSON key names without renaming Go fields.',
      contrast: 'Unexported lowercase fields are silently skipped during JSON serialization.',
    },
    {
      match: 'json.Unmarshal(byt, &dat)',
      title: 'Pass a Pointer to Unmarshal',
      explanation:
        '`json.Unmarshal` requires a pointer (`&dat` or `&res`) so it can populate your variable. When decoding into `map[string]any`, JSON numbers always become `float64`—prefer typed structs whenever the schema is known.',
    },
  ],
  time: [
    {
      match: 'time.Date(',
      title: 'Explicit Time Zones & Locations',
      explanation:
        'Every `time.Time` value carries a `Location` (such as `time.UTC` or `time.Local`). Store and compare timestamps in UTC internally, converting to local time only at display boundaries.',
    },
    {
      match: 'now.Sub(then)',
      title: 'Time vs Duration Arithmetic',
      explanation:
        'Subtracting two `time.Time` values with `Sub` returns a `time.Duration` (nanoseconds under the hood). Shift a timestamp forward or backward using `t.Add(d)` or `t.Add(-d)`.',
    },
  ],
  'reading-files': [
    {
      match: 'os.ReadFile(path)',
      title: 'Slurp vs Streaming Reads',
      explanation:
        '`os.ReadFile` loads an entire file into a `[]byte` in one call—ideal for small config files. For large files, open with `os.Open` and stream chunks via `io.Reader` or `bufio.NewReader`.',
    },
    {
      match: 'bufio.NewReader(f)',
      title: 'Buffered I/O Reduces Syscalls',
      explanation:
        'Wrapping an `*os.File` in `bufio.NewReader` batches small reads in memory to cut down OS syscalls and adds helpers like `Peek`, `ReadString`, and `ReadBytes`.',
    },
  ],
  'writing-files': [
    {
      match: 'defer f.Close()',
      title: 'Defer Close Right After Open',
      explanation:
        'Immediately deferring `f.Close()` right after checking `os.Create` errors keeps open and close paired visually and guarantees file descriptors are never leaked.',
    },
    {
      match: 'w.Flush()',
      title: 'Flush Buffered Writers',
      explanation:
        '`bufio.NewWriter` holds writes in an in-memory buffer for speed—if you forget `w.Flush()` before closing the file, buffered bytes are silently lost.',
    },
  ],
  'http-client': [
    {
      match: 'defer resp.Body.Close()',
      title: 'Always Close resp.Body',
      explanation:
        'Always `defer resp.Body.Close()` after verifying `err == nil`. Leaving HTTP response bodies unclosed leaks TCP connections and breaks HTTP keep-alive connection pooling.',
      contrast: 'In production, create an `&http.Client{Timeout: ...}` instead of `http.Get`, which has no timeout by default.',
    },
    {
      match: 'if err := scanner.Err(); err != nil',
      title: 'Check scanner.Err() After Loop',
      explanation:
        '`bufio.Scanner.Scan()` returns `false` on both normal EOF and I/O errors. Always check `scanner.Err()` after the loop finishes so network read failures are not silently ignored.',
    },
  ],
  'http-server': [
    {
      match: 'w http.ResponseWriter, req *http.Request',
      title: 'Standard HTTP Handler Signature',
      explanation:
        'Every `net/http` handler takes `(w http.ResponseWriter, req *http.Request)`. Because `w` implements `io.Writer`, standard tools like `fmt.Fprintf` and `json.NewEncoder(w)` write directly to the HTTP response.',
      contrast: 'Each incoming request runs in its own goroutine automatically—no async event loop needed.',
    },
    {
      match: 'http.ListenAndServe(":8090", nil)',
      title: 'DefaultServeMux & Blocking Serve',
      explanation:
        'Passing `nil` as the handler uses `http.DefaultServeMux`, where `http.HandleFunc` registered your routes. `ListenAndServe` blocks until the server fails, so production code checks its returned error.',
    },
  ],
  context: [
    {
      match: 'ctx := req.Context()',
      title: 'Request-Scoped Context',
      explanation:
        'Every `http.Request` carries a `context.Context` that cancels automatically if the client disconnects or the request times out. Pass `ctx` as the first parameter down into DB and RPC calls.',
      contrast: 'Replaces JS `AbortController` / `AbortSignal` as a universal, stdlib-wide cancellation contract.',
    },
    {
      match: 'case <-ctx.Done():',
      title: 'Cooperative Cancellation',
      explanation:
        'Selecting on `<-ctx.Done()` lets long-running work abort cleanly the moment a caller cancels. Read `ctx.Err()` to distinguish `context.Canceled` from `context.DeadlineExceeded`.',
    },
  ],
  'testing-and-benchmarking': [
    {
      match: 't.Run(testname, func(t *testing.T)',
      title: 'Table-Driven Subtests',
      explanation:
        'Defining a slice of anonymous test structs and running each case via `t.Run` is Go\'s signature testing idiom. Each subtest gets its own name, failure isolation, and can be filtered with `go test -run`.',
      contrast: 'Replaces `@ParameterizedTest` in JUnit or `test.each` in Jest with plain Go syntax.',
    },
    {
      match: 'for b.Loop()',
      title: 'Modern Benchmark Loop (Go 1.24+)',
      explanation:
        '`for b.Loop()` runs the code under test as many times as needed for a stable timing measurement while automatically excluding setup and preventing compiler dead-code elimination.',
    },
  ],
};
