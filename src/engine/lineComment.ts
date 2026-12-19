type ParenKind = 'import' | 'const' | 'var' | 'other';

type BraceKind =
  | 'struct'
  | 'interface'
  | 'select'
  | 'switch'
  | 'for'
  | 'if'
  | 'func'
  | 'goroutine'
  | 'defer'
  | 'subtest'
  | 'literal'
  | 'other';

interface BraceEntry {
  kind: BraceKind;
  label: string;
}

interface ParseContext {
  inImport: boolean;
  inConst: boolean;
  inVar: boolean;
  structDepth: number;
  interfaceDepth: number;
  parenStack: ParenKind[];
  braceStack: BraceEntry[];
  prevTrimmed: string;
}

const IMPORT_NOTES: Record<string, string> = {
  fmt: 'import "fmt" for formatted I/O',
  errors: 'import "errors" for creating and matching errors',
  time: 'import "time" for durations, clocks, timers, and tickers',
  sync: 'import "sync" for WaitGroups and Mutexes',
  'sync/atomic': 'import "sync/atomic" for lock-free atomic operations',
  os: 'import "os" for files, temp dirs, and OS helpers',
  io: 'import "io" for streaming I/O interfaces and seek constants',
  bufio: 'import "bufio" for buffered readers, writers, and scanners',
  'net/http': 'import "net/http" for HTTP clients and servers',
  'encoding/json': 'import "encoding/json" for JSON encoding and decoding',
  'path/filepath': 'import "path/filepath" for OS-safe path joining',
  slices: 'import "slices" for generic slice helpers like Equal',
  maps: 'import "maps" for generic map helpers like Equal',
  math: 'import "math" for math functions and constants',
  'math/rand': 'import "math/rand" for pseudo-random numbers',
  strings: 'import "strings" for string utilities and readers',
  bytes: 'import "bytes" for in-memory byte buffers',
  'unicode/utf8': 'import "unicode/utf8" for UTF-8 rune counting and decoding',
  testing: 'import "testing" for unit tests and benchmarks',
};

function createContext(): ParseContext {
  return {
    inImport: false,
    inConst: false,
    inVar: false,
    structDepth: 0,
    interfaceDepth: 0,
    parenStack: [],
    braceStack: [],
    prevTrimmed: '',
  };
}

function topBrace(ctx: ParseContext): BraceEntry | undefined {
  return ctx.braceStack[ctx.braceStack.length - 1];
}

function pushBrace(ctx: ParseContext, kind: BraceKind, label: string) {
  if (kind === 'struct') ctx.structDepth++;
  if (kind === 'interface') ctx.interfaceDepth++;
  ctx.braceStack.push({ kind, label });
}

function popBrace(ctx: ParseContext): BraceEntry | undefined {
  const popped = ctx.braceStack.pop();
  if (popped?.kind === 'struct') ctx.structDepth = Math.max(0, ctx.structDepth - 1);
  if (popped?.kind === 'interface') ctx.interfaceDepth = Math.max(0, ctx.interfaceDepth - 1);
  return popped;
}

function describeImport(pkg: string): string {
  return IMPORT_NOTES[pkg] ?? `import the "${pkg}" package`;
}

function describeGoType(typeStr: string): string {
  const t = typeStr.trim();
  const arr2d = t.match(/^\[(\d+)\]\[(\d+)\](.+)$/);
  if (arr2d) return `2D array (${arr2d[1]}×${arr2d[2]} ${arr2d[3]}s)`;
  const arr1d = t.match(/^\[(\d+)\](.+)$/);
  if (arr1d) return `fixed-size array of ${arr1d[1]} ${arr1d[2]}s`;
  const arrEll = t.match(/^\[\.\.\.\](.+)$/);
  if (arrEll) return `array of ${arrEll[1]}s (length inferred)`;
  const slice = t.match(/^\[\](.+)$/);
  if (slice) return `slice of ${slice[1]}s`;
  const mapMatch = t.match(/^map\[([^\]]+)\](.+)$/);
  if (mapMatch) return `map from ${mapMatch[1]} to ${mapMatch[2]}`;
  return t;
}

function describeFormatVerbs(fmtStr: string): string {
  const hints: string[] = [];
  if (fmtStr.includes('%T')) hints.push('%T = type');
  if (fmtStr.includes('%#U')) hints.push('%#U = Unicode rune');
  if (fmtStr.includes('%x')) hints.push('%x = hex byte');
  if (fmtStr.includes('%v')) hints.push('%v = value');
  if (fmtStr.includes('%d')) hints.push('%d = int');
  if (fmtStr.includes('%s')) hints.push('%s = string');
  return hints.length > 0 ? ` (${hints.slice(0, 2).join(', ')})` : '';
}

function describeCondition(cond: string): string {
  const c = cond.trim();
  const isMatch = c.match(/^errors\.Is\(([^,]+),\s*([^)]+)\)$/);
  if (isMatch) {
    return `match sentinel ${isMatch[2].trim()} across wrapped error chain (${c})`;
  }
  const slicesEq = c.match(/^slices\.Equal\(([^,]+),\s*([^)]+)\)$/);
  if (slicesEq) {
    return `compare slices ${slicesEq[1].trim()} and ${slicesEq[2].trim()} by value (slices aren't == comparable)`;
  }
  const mapsEq = c.match(/^maps\.Equal\(([^,]+),\s*([^)]+)\)$/);
  if (mapsEq) {
    return `compare maps ${mapsEq[1].trim()} and ${mapsEq[2].trim()} by value (maps aren't == comparable)`;
  }
  if (/^(?:err|e)\s*!=\s*nil$/.test(c)) {
    return `fail fast if error ${c.split('!=')[0].trim()} is non-nil`;
  }
  return `if ${c}`;
}

function parseVarDecl(line: string, ctx: ParseContext): string {
  const rest = line.slice(4).trim();
  const eqIdx = rest.indexOf('=');
  const lhsPart = (eqIdx === -1 ? rest : rest.slice(0, eqIdx)).trim();
  const rhsPart = eqIdx === -1 ? '' : rest.slice(eqIdx + 1).trim();

  const parts = lhsPart.split(',').map((p) => p.trim());
  let typeName = '';
  const names = parts
    .map((p, idx) => {
      if (idx === parts.length - 1) {
        const tokens = p.split(/\s+/);
        if (tokens.length >= 2) {
          typeName = tokens.slice(1).join(' ');
        }
        return tokens[0];
      }
      return p;
    })
    .filter(Boolean);

  const label = names.join(', ');
  const isPlural = names.length > 1;
  const isCompositeType = /^(?:\[|map\[)/.test(typeName);
  const typeDesc = typeName ? describeGoType(typeName) : '';
  const typePrefix = typeDesc ? `${typeDesc} ` : '';

  if (rhsPart) {
    if (rhsPart === '[]struct {') {
      pushBrace(ctx, 'struct', 'table struct');
      return `define table-driven test cases slice ${label} using an inline struct`;
    }
    if (rhsPart.endsWith('struct {')) {
      pushBrace(ctx, 'struct', `struct ${label}`);
      return `declare inline struct variable ${label}`;
    }
    if (rhsPart.endsWith('{')) {
      pushBrace(ctx, 'literal', `${label} literal`);
    }
    if (rhsPart.includes('errors.New(')) return `define sentinel error ${label} = ${rhsPart}`;
    if (rhsPart.includes('make(map[')) return `allocate empty map ${label} with ${rhsPart}`;
    if (rhsPart.includes('make(chan')) return `create channel ${label} with ${rhsPart}`;
    if (rhsPart.includes('make([]')) return `allocate slice ${label} with ${rhsPart}`;
    if (rhsPart.startsWith('map[')) {
      const m = rhsPart.match(/^(map\[[^\]]+\][^{]+)/);
      if (m) return `initialize ${describeGoType(m[1])} ${label}`;
    }
    if (rhsPart.startsWith('[]')) {
      const m = rhsPart.match(/^(\[\][^{]+)\{([^}]*)\}$/);
      if (m) {
        const vals = m[2].trim();
        return vals && vals.length <= 36
          ? `declare ${describeGoType(m[1])} ${label} = {${vals}}`
          : `declare and initialize ${describeGoType(m[1])} ${label}`;
      }
    }
    const cleanRhs = rhsPart.replace(/\s*\{$/, '').trim();
    return isPlural
      ? `declare ${typePrefix}variables ${label} = ${cleanRhs}`
      : isCompositeType
        ? `declare ${typeDesc} ${label} = ${cleanRhs}`
        : `declare ${typePrefix}variable ${label} = ${cleanRhs}`;
  }

  if (typeName === 'sync.WaitGroup') {
    return `declare zero-value WaitGroup ${label} (ready to use without make)`;
  }
  if (typeName === 'atomic.Uint64') {
    return `declare lock-free atomic counter ${label} (starts at 0)`;
  }
  if (typeName === 'bytes.Buffer') {
    return `declare zero-value bytes.Buffer ${label} (ready to write into)`;
  }
  if (typeName.startsWith('func(')) {
    return `pre-declare function variable ${label} (${typeName}) so the closure can call itself`;
  }
  if (isCompositeType) {
    if (typeName.startsWith('[]')) return `declare nil ${typeDesc} ${label} (len 0, safe to append)`;
    if (typeName.startsWith('map[')) return `declare nil ${typeDesc} ${label}`;
    return `declare ${typeDesc} ${label} (all elements zero-valued)`;
  }

  return isPlural
    ? `declare ${typePrefix}variables ${label} (zero-valued)`
    : `declare ${typePrefix}variable ${label} (zero-valued)`;
}

function parseShortDecl(line: string, ctx: ParseContext): string {
  const eqIdx = line.indexOf(':=');
  const lhs = line.slice(0, eqIdx).trim();
  const rhs = line.slice(eqIdx + 2).trim();

  // Handle opening braces for multi-line initializers
  if (rhs === 'struct {') {
    pushBrace(ctx, 'struct', `inline struct ${lhs}`);
    return `declare anonymous struct ${lhs}`;
  }
  if (rhs.startsWith('func(') && rhs.endsWith('{')) {
    pushBrace(ctx, 'func', `func ${lhs}`);
    return `assign anonymous function ${rhs.replace(/\s*\{$/, '')} to ${lhs}`;
  }
  if (rhs.endsWith('{') && !rhs.includes('}')) {
    const typeLabel = rhs.slice(0, -1).trim();
    pushBrace(ctx, 'literal', `${lhs} literal`);
    return `initialize ${typeLabel} literal into ${lhs}`;
  }

  // Channels
  if (rhs.includes('make(chan ')) {
    return rhs.includes(',')
      ? `create buffered channel ${lhs} (${rhs})`
      : `create unbuffered channel ${lhs} (${rhs})`;
  }
  // Slices & maps via make
  if (rhs.includes('make([]')) return `allocate slice ${lhs} with ${rhs}`;
  if (rhs.includes('make(map[')) return `allocate empty map ${lhs} with ${rhs}`;

  // []byte(...) conversion (must come BEFORE composite literal check!)
  const byteConv = rhs.match(/^\[\]byte\((.+)\)$/);
  if (byteConv) {
    return `convert string to []byte slice into ${lhs}`;
  }

  // Composite literals: [5]int{...}, []string{...}, map[string]int{...}
  const compositeLiteral = rhs.match(
    /^(\[\d+\][A-Za-z0-9_.*[\]]+|\[\.\.\.\][A-Za-z0-9_.*[\]]+|\[\][A-Za-z0-9_.*[\]]+|map\[[^\]]+\][A-Za-z0-9_.*[\]]+)\{([^}]*)\}$/
  );
  if (compositeLiteral) {
    const desc = describeGoType(compositeLiteral[1]);
    const vals = compositeLiteral[2].trim();
    return vals && vals.length <= 36
      ? `create ${desc} ${lhs} = {${vals}}`
      : `create and initialize ${desc} ${lhs}`;
  }

  // Type assertion: x.(T)
  const typeAssert = rhs.match(/^(.+)\.\(([^)]+)\)$/);
  if (typeAssert) {
    return `type-assert ${typeAssert[1]} to ${typeAssert[2]} into ${lhs}`;
  }

  // Comma-ok channel receive: j, more := <-jobs | _, ok := <-jobs
  const chanCommaOk = rhs.match(/^<-(.+)$/);
  if (chanCommaOk && lhs.includes(',')) {
    const [, okVar] = lhs.split(',').map((s) => s.trim());
    return `receive from ${chanCommaOk[1].trim()}; ${okVar} is false once closed and drained`;
  }
  if (chanCommaOk) {
    return `receive value from channel ${chanCommaOk[1].trim()} into ${lhs}`;
  }

  // Comma-ok map lookup: _, prs := m["k2"]
  const mapLookup = rhs.match(/^([A-Za-z_]\w*)\[([^\]]+)\]$/);
  if (mapLookup && lhs.includes(',')) {
    const [, okVar] = lhs.split(',').map((s) => s.trim());
    return `comma-ok lookup for key ${mapLookup[2]} in ${mapLookup[1]} (${okVar} = exists)`;
  }

  // Go 1.26 new(expr)
  const newExpr = rhs.match(/^new\((.+)\)$/);
  if (newExpr) {
    return `allocate pointer ${lhs} initialized to ${newExpr[1]} with new(${newExpr[1]})`;
  }

  // Timers / tickers / rate limiters
  if (rhs.includes('time.NewTimer(')) {
    const dur = rhs.match(/time\.NewTimer\((.+)\)/)?.[1];
    return `create one-shot timer ${lhs} (${dur ?? 'duration'})`;
  }
  if (rhs.includes('time.NewTicker(')) {
    const dur = rhs.match(/time\.NewTicker\((.+)\)/)?.[1];
    return `create repeating ticker ${lhs} firing every ${dur ?? 'interval'}`;
  }
  if (rhs.includes('time.Tick(')) {
    const dur = rhs.match(/time\.Tick\((.+)\)/)?.[1];
    return `create rate-limiter tick channel ${lhs} every ${dur ?? 'interval'}`;
  }

  // Stdlib I/O / JSON / HTTP / Context
  if (rhs.includes('json.Marshal')) return `encode value to JSON bytes into ${lhs}`;
  if (rhs.includes('json.Unmarshal')) return `decode JSON bytes into ${lhs}`;
  if (rhs.includes('http.Get(')) return `send HTTP GET request; store response & error in ${lhs}`;
  if (rhs.includes('os.ReadFile(')) return `read entire file into bytes (${lhs})`;
  if (rhs.includes('os.Open(')) return `open file for reading (${lhs})`;
  if (rhs.includes('os.Create(')) return `create/truncate file for writing (${lhs})`;
  if (rhs.includes('os.WriteFile(')) return `write bytes to file with permissions (${lhs})`;
  if (rhs.includes('filepath.Join(')) return `join OS-safe file path into ${lhs}`;
  if (rhs.includes('bufio.NewReader(')) return `wrap file in buffered reader ${lhs}`;
  if (rhs.includes('bufio.NewWriter(')) return `wrap file in buffered writer ${lhs}`;
  if (rhs.includes('bufio.NewScanner(')) return `create line scanner ${lhs} over response body`;
  if (rhs.includes('req.Context()')) return `get request-scoped context ${lhs} (cancels if client disconnects)`;
  if (rhs.includes('ctx.Err()')) return `read cancellation reason from ctx into ${lhs}`;
  if (rhs.includes('time.Date(')) return `build specific UTC timestamp ${lhs} with time.Date`;
  if (rhs.includes('.Sub(')) return `compute duration ${lhs} between timestamps (${rhs})`;
  if (rhs === 'fmt.Println') return `alias fmt.Println to short helper ${lhs}`;

  if (lhs.includes(',')) {
    return `short-declare ${lhs} from ${rhs.length <= 34 ? rhs : rhs.split('(')[0] + '(...)'}`;
  }
  if (rhs.length <= 36) return `short-declare ${lhs} := ${rhs}`;
  return `short-declare ${lhs} := ${rhs.slice(0, 32)}…`;
}

function describeLineWithContext(rawLine: string, ctx: ParseContext): string {
  const line = rawLine.trim();
  if (!line) return '';

  // Block closing lines
  if (line === ')') {
    const kind = ctx.parenStack.pop();
    if (kind === 'import') {
      ctx.inImport = false;
      return 'end import block';
    }
    if (kind === 'const') {
      ctx.inConst = false;
      return 'end const group';
    }
    if (kind === 'var') {
      ctx.inVar = false;
      return 'end var group';
    }
    return 'end parenthesized group';
  }

  if (line === '}()') {
    const popped = popBrace(ctx);
    if (popped?.kind === 'defer') return 'invoke deferred anonymous function on exit';
    if (popped?.kind === 'goroutine') return 'launch this inline goroutine';
    return 'immediately invoke this anonymous function';
  }

  const iifeArgs = line.match(/^\}\(([^)]+)\)$/);
  if (iifeArgs) {
    const popped = popBrace(ctx);
    if (popped?.kind === 'goroutine') return `launch inline goroutine with argument ${iifeArgs[1]}`;
    return `invoke anonymous function with ${iifeArgs[1]}`;
  }

  if (line === '})') {
    const popped = popBrace(ctx);
    if (popped?.kind === 'goroutine') return 'end wg.Go goroutine';
    if (popped?.kind === 'subtest') return 'end subtest';
    return 'end callback';
  }

  if (line === '}{') {
    popBrace(ctx);
    pushBrace(ctx, 'literal', 'inline struct literal');
    return 'begin initializing the inline struct literal';
  }

  if (line === '}') {
    const popped = popBrace(ctx);
    return popped?.label ? `end ${popped.label}` : 'end block';
  }

  if (line === '},') {
    const popped = popBrace(ctx);
    return popped?.label ? `end ${popped.label}` : 'end literal entry';
  }

  const elseIfMatch = line.match(/^\}\s*else\s+if\s+(.+)\s*\{$/);
  if (elseIfMatch) {
    return `else ${describeCondition(elseIfMatch[1])}`;
  }
  if (/^\}\s*else\s*\{$/.test(line)) {
    return 'otherwise run the else branch';
  }

  // Package & imports
  if (line === 'package main') return 'declare main package (required for runnable Go programs)';
  if (line.startsWith('package ')) return `declare package ${line.slice(8).trim()}`;
  if (line === 'import (') {
    ctx.inImport = true;
    ctx.parenStack.push('import');
    return 'start grouped import block';
  }
  if (line.startsWith('import ')) {
    const pkg = line.slice(7).trim().replace(/"/g, '');
    return describeImport(pkg);
  }
  if (ctx.inImport && /^"[a-z0-9_/.-]+"$/.test(line)) {
    const pkg = line.replace(/"/g, '');
    return describeImport(pkg);
  }

  // Const block
  if (line === 'const (') {
    ctx.inConst = true;
    ctx.parenStack.push('const');
    return 'declare grouped constants';
  }
  if (ctx.inConst) {
    if (line.includes('iota')) {
      const name = line.split(/\s+/)[0];
      return `start iota enum: ${name} = 0`;
    }
    const name = line.split(/\s+/)[0];
    return line.includes('=') ? `define constant ${name}` : `next iota value: ${name}`;
  }

  // Var block
  if (line === 'var (') {
    ctx.inVar = true;
    ctx.parenStack.push('var');
    return 'declare grouped variables';
  }

  // Struct & interface field bodies
  if (ctx.structDepth > 0 && topBrace(ctx)?.kind === 'struct') {
    if (/^[A-Za-z_]\w*$/.test(line)) {
      return `embed ${line} (promotes its fields and methods onto this struct)`;
    }
    if (line.includes('`json:')) {
      const field = line.split(/\s+/)[0];
      const tag = line.match(/`json:"([^"]+)"`/)?.[1];
      return tag ? `exported field ${field}, serialized as JSON key "${tag}"` : `field ${field} with JSON struct tag`;
    }
    const match = line.match(/^([A-Za-z_]\w*(?:\s*,\s*[A-Za-z_]\w*)*)\s+(.+)$/);
    if (match) {
      return match[1].includes(',')
        ? `define fields ${match[1]} of type ${match[2]}`
        : `define field ${match[1]} (${match[2]})`;
    }
  }
  if (ctx.interfaceDepth > 0 && topBrace(ctx)?.kind === 'interface') {
    const methodMatch = line.match(/^([A-Za-z_]\w*)\(([^)]*)\)\s*(.*)$/);
    if (methodMatch) {
      const ret = methodMatch[3] ? ` -> ${methodMatch[3]}` : '';
      return `require method ${methodMatch[1]}(${methodMatch[2]})${ret}`;
    }
  }

  // Declarations: types & functions
  if (line === 'func main() {') {
    pushBrace(ctx, 'func', 'func main');
    return 'define main(), the entry point where execution starts';
  }

  const structDecl = line.match(/^type\s+([A-Za-z_]\w*)(\[[^\]]+\])?\s+struct\s*\{$/);
  if (structDecl) {
    const [, name, generic] = structDecl;
    pushBrace(ctx, 'struct', `struct ${name}`);
    return generic ? `define generic struct ${name}${generic}` : `define struct ${name}`;
  }

  const ifaceDecl = line.match(/^type\s+([A-Za-z_]\w*)(\[[^\]]+\])?\s+interface\s*\{$/);
  if (ifaceDecl) {
    const [, name] = ifaceDecl;
    pushBrace(ctx, 'interface', `interface ${name}`);
    return `define interface ${name} (types satisfy it implicitly)`;
  }

  const typeAlias = line.match(/^type\s+([A-Za-z_]\w*)\s+(.+)$/);
  if (typeAlias) {
    return `define named type ${typeAlias[1]} backed by ${typeAlias[2]}`;
  }

  const methodDecl = line.match(/^func\s+\(([^)]+)\)\s+([A-Za-z_]\w*)\(([^)]*)\)\s*(.*?)\s*\{$/);
  if (methodDecl) {
    const [, recv, name, , ret] = methodDecl;
    pushBrace(ctx, 'func', `method ${name}`);
    if (name === 'Error' && ret.trim() === 'string') {
      return `implement built-in error interface via (${recv}) Error() string`;
    }
    if (name === 'String' && ret.trim() === 'string') {
      return `implement fmt.Stringer via (${recv}) String() string for custom printing`;
    }
    const isPtr = recv.includes('*');
    return isPtr
      ? `define pointer-receiver method ${name} on (${recv})`
      : `define value-receiver method ${name} on (${recv})`;
  }

  const funcDecl = line.match(/^func\s+([A-Za-z_]\w*)(\[.+\])?\(([^)]*)\)\s*(.*?)\s*\{$/);
  if (funcDecl) {
    const [, name, generic, params, ret] = funcDecl;
    pushBrace(ctx, 'func', `func ${name}`);
    if (name.startsWith('Test') && params.includes('*testing.T')) {
      return `define unit test ${name} (go test discovers Test* functions)`;
    }
    if (name.startsWith('Benchmark') && params.includes('*testing.B')) {
      return `define benchmark ${name} (go test -bench runs Benchmark* functions)`;
    }
    if (generic) {
      return `define generic function ${name}${generic} with type constraints`;
    }
    if (params.includes('http.ResponseWriter')) {
      return `define HTTP handler ${name}(w, req)`;
    }
    if (params.includes('...')) {
      return `define variadic function ${name}(${params}) accepting 0+ args`;
    }
    if (params.includes('chan<-') || params.includes('<-chan')) {
      return `define function ${name} with compile-time directional channels`;
    }
    if (params.includes('*')) {
      return `define function ${name}(${params}) taking a pointer`;
    }
    if (ret.includes('error')) {
      return `define function ${name}(${params}) returning ${ret} (error last by convention)`;
    }
    if (ret.startsWith('(')) {
      return `define function ${name}(${params}) returning multiple values ${ret}`;
    }
    if (ret.startsWith('func(')) {
      return `define function ${name} returning a closure (${ret})`;
    }
    return ret ? `define function ${name}(${params}) returning ${ret}` : `define function ${name}(${params})`;
  }

  if (line.startsWith('const ')) {
    const m = line.match(/^const\s+([A-Za-z_]\w*)(?:\s+\S+)?\s*=\s*(.+)$/);
    if (m) return `declare compile-time constant ${m[1]} = ${m[2]}`;
    return 'declare constant';
  }

  if (line.startsWith('var ')) {
    return parseVarDecl(line, ctx);
  }

  // Modern Go concurrency / testing callbacks
  if (/^wg\.Go\(func\(\)\s*\{$/.test(line)) {
    pushBrace(ctx, 'goroutine', 'wg.Go goroutine');
    return 'spawn goroutine tracked by wg (auto Add/Done)';
  }
  const subtestMatch = line.match(/^t\.Run\(([^,]+),\s*func\(t \*testing\.T\)\s*\{$/);
  if (subtestMatch) {
    pushBrace(ctx, 'subtest', 'subtest');
    return `run isolated subtest ${subtestMatch[1]} with t.Run`;
  }

  // Inline single-line goroutine e.g. go func() { messages <- "ping" }()
  const oneLineGo = line.match(/^go\s+func\(\)\s*\{\s*(.+?)\s*\}\(\)$/);
  if (oneLineGo) {
    return `spawn inline goroutine to run: ${oneLineGo[1]}`;
  }
  if (/^go\s+func\b/.test(line) && line.endsWith('{')) {
    pushBrace(ctx, 'goroutine', 'goroutine');
    const params = line.match(/^go\s+func\(([^)]*)\)/)?.[1]?.trim();
    return params ? `start inline goroutine taking (${params})` : 'start inline goroutine';
  }
  if (/^go\s+/.test(line)) {
    return `run ${line.slice(3).trim()} concurrently in a new goroutine`;
  }

  // Defer
  if (/^defer\s+func\(\)\s*\{$/.test(line)) {
    pushBrace(ctx, 'defer', 'deferred func');
    return 'defer anonymous function (runs when enclosing function returns or panics)';
  }
  if (line.startsWith('defer ')) {
    const call = line.slice(6).trim();
    if (call.includes('.Unlock()')) return `defer ${call} so mutex always unlocks on function exit`;
    if (call.includes('.Close()')) return `defer ${call} to close resource when function returns`;
    return `defer ${call} to run when enclosing function returns`;
  }

  // Control flow: select, switch, case, default
  if (line === 'select {') {
    pushBrace(ctx, 'select', 'select');
    return 'select: wait until one of these channel operations is ready';
  }
  if (line === 'switch {') {
    pushBrace(ctx, 'switch', 'switch');
    return 'tagless switch: cleaner alternative to if/else-if chains';
  }
  const typeSwitch = line.match(/^switch\s+([A-Za-z_]\w*)\s*:=\s*([A-Za-z_]\w*)\.\(type\)\s*\{$/);
  if (typeSwitch) {
    pushBrace(ctx, 'switch', 'type switch');
    return `type switch: branch on the concrete dynamic type of ${typeSwitch[2]}`;
  }
  const switchMatch = line.match(/^switch\s+(.+)\s*\{$/);
  if (switchMatch) {
    pushBrace(ctx, 'switch', 'switch');
    return `switch on ${switchMatch[1]} (no break needed; Go doesn't fall through)`;
  }

  if (line === 'default:') {
    return topBrace(ctx)?.kind === 'select'
      ? 'default makes select non-blocking when no channel is ready'
      : 'default fallback if no case matched';
  }

  if (line.startsWith('case ')) {
    const expr = line.slice(5, -1).trim();
    if (topBrace(ctx)?.kind === 'select') {
      const afterMatch = expr.match(/^<-time\.After\((.+)\)$/);
      if (afterMatch) return `timeout case: fires after ${afterMatch[1]}`;
      if (expr === '<-ctx.Done()') return 'cancellation case: fires when request context is canceled';
      const recvAssign = expr.match(/^([A-Za-z_]\w*)\s*:=\s*<-(.+)$/);
      if (recvAssign) return `when ${recvAssign[2].trim()} receives, bind to ${recvAssign[1]}`;
      const recvOnly = expr.match(/^<-(.+)$/);
      if (recvOnly) return `when ${recvOnly[1].trim()} receives a signal`;
      const sendCase = expr.match(/^([A-Za-z_][\w.]*)\s*<-\s*(.+)$/);
      if (sendCase) return `send ${sendCase[2].trim()} to ${sendCase[1].trim()} if receiver is ready`;
      return `channel case: ${expr}`;
    }
    return expr.includes(',') ? `match any of: ${expr}` : `match case ${expr}`;
  }

  // Return, break, continue
  if (line === 'return') return 'return from function';
  if (line.startsWith('return ')) {
    const expr = line.slice(7).trim();
    if (expr.startsWith('func(') && expr.endsWith('{')) {
      pushBrace(ctx, 'func', 'closure');
      return `return closure (${expr.replace(/\s*\{$/, '')}) capturing outer state`;
    }
    if (expr.includes('%w')) {
      return `wrap error with %w so callers can inspect it with errors.Is/As`;
    }
    if (expr.includes('errors.New(')) {
      return `return error value: ${expr}`;
    }
    if (expr.endsWith(', nil')) {
      return `return ${expr.slice(0, -5)} and nil error (success)`;
    }
    return `return ${expr}`;
  }
  if (line === 'break') return 'exit loop immediately';
  if (line === 'continue') return 'skip to next loop iteration';

  // Panic / recover
  if (line.includes('recover()')) {
    if (line.endsWith('{')) pushBrace(ctx, 'if', 'if recover');
    return 'catch panic with recover() inside defer (returns nil if no panic)';
  }
  const panicMatch = line.match(/^panic\((.+)\)$/);
  if (panicMatch) return `abort execution with panic(${panicMatch[1]})`;

  // Loops
  if (line === 'for b.Loop() {') {
    pushBrace(ctx, 'for', 'benchmark loop');
    return 'benchmark loop: Go auto-scales iterations and excludes setup time';
  }
  if (line === 'for {') {
    pushBrace(ctx, 'for', 'infinite loop');
    return 'start infinite loop (exit via break or return)';
  }
  const rangeIntCount = line.match(/^for\s+range\s+(\S+)\s*\{$/);
  if (rangeIntCount) {
    pushBrace(ctx, 'for', 'for range');
    return `repeat loop ${rangeIntCount[1]} times (range over int)`;
  }
  const rangeIntMatch = line.match(/^for\s+([A-Za-z_]\w*)\s*:=\s*range\s+(\d+)\s*\{$/);
  if (rangeIntMatch) {
    pushBrace(ctx, 'for', 'for range');
    const [, idxVar, limit] = rangeIntMatch;
    const upper = Math.max(0, Number(limit) - 1);
    return `loop ${idxVar} from 0 to ${upper} (range over int ${limit})`;
  }
  const rangeVarMatch = line.match(
    /^for\s+([A-Za-z_]\w*(?:\s*,\s*[A-Za-z_]\w*)?)\s*:=\s*range\s+(.+?)\s*\{$/
  );
  if (rangeVarMatch) {
    pushBrace(ctx, 'for', 'for range');
    const [, vars, collection] = rangeVarMatch;
    if (vars.startsWith('_, ')) {
      return `range over ${collection}, ignoring index with _ and binding ${vars.slice(3)}`;
    }
    if (collection === '"go"' || collection === 's') {
      return `range over UTF-8 string ${collection}, decoding each rune (${vars})`;
    }
    return `range over ${collection}, binding ${vars}`;
  }
  const cStyleFor = line.match(/^for\s+([^;]+);\s*([^;]+);\s*([^;]+)\s*\{$/);
  if (cStyleFor) {
    pushBrace(ctx, 'for', 'for loop');
    return `for loop: ${cStyleFor[1].trim()}; while ${cStyleFor[2].trim()}; ${cStyleFor[3].trim()}`;
  }
  const whileFor = line.match(/^for\s+(.+)\s*\{$/);
  if (whileFor) {
    pushBrace(ctx, 'for', 'for loop');
    return `while-style loop: repeat while ${whileFor[1].trim()}`;
  }

  // Conditionals (if)
  const ifInitMatch = line.match(/^if\s+([^;]+);\s*(.+)\s*\{$/);
  if (ifInitMatch) {
    pushBrace(ctx, 'if', 'if');
    const init = ifInitMatch[1].trim();
    const cond = ifInitMatch[2].trim();
    if (init.includes('errors.AsType[')) {
      return `unwrap error chain with generic errors.AsType and check ${cond}`;
    }
    if (/\.\([^)]+\)$/.test(init)) {
      return `comma-ok type assertion (${init}) scoped to this if block`;
    }
    if (/^(?:err|e)\s*!=\s*nil$/.test(cond)) {
      return `run ${init} and fail if ${cond} (scoped to if block)`;
    }
    return `scoped if-init: ${init}; then check ${cond}`;
  }
  const ifMatch = line.match(/^if\s+(.+)\s*\{$/);
  if (ifMatch) {
    pushBrace(ctx, 'if', 'if');
    return describeCondition(ifMatch[1]);
  }

  // Channels: receive, close, send
  const bareRecv = line.match(/^<-(.+)$/);
  if (bareRecv) {
    const ch = bareRecv[1].trim();
    if (ch.endsWith('.C')) return `block until timer ${ch.slice(0, -2)} fires on channel ${ch}`;
    return `block until a value is received from ${ch}`;
  }
  const closeMatch = line.match(/^close\((.+)\)$/);
  if (closeMatch) return `close channel ${closeMatch[1]} to signal no more values will be sent`;
  if (/^[A-Za-z_][\w.]*\s*<-\s*/.test(line) && !line.includes(':=')) {
    const [target, val] = line.split('<-').map((s) => s.trim());
    return `send ${val} into channel ${target}`;
  }

  // Printing & formatting
  const fprintfMatch = line.match(/^fmt\.Fprintf\(([^,]+),\s*(.+)\)$/);
  if (fprintfMatch) {
    return `write formatted output to ${fprintfMatch[1].trim()}${describeFormatVerbs(fprintfMatch[2])}`;
  }
  if (/^fmt\.Print(?:ln|f)?\(/.test(line)) {
    const isPrintf = line.startsWith('fmt.Printf(');
    const inner = line.match(/^fmt\.Print(?:ln|f)?\((.*)\)$/)?.[1]?.trim() ?? '';
    if (!inner) return 'print blank line';
    if (inner.startsWith('<-')) return `receive from ${inner.slice(2).trim()} and print it`;
    if (isPrintf) {
      const fmtPart = inner.match(/^"([^"]+)"/)?.[1] ?? '';
      return `print formatted "${fmtPart}"${describeFormatVerbs(fmtPart)}`;
    }
    if (inner.includes('&&')) return `print boolean AND (${inner})`;
    if (inner.includes('||')) return `print boolean OR (${inner})`;
    if (/^![A-Za-z_]/.test(inner)) return `print boolean NOT (${inner})`;
    if (/^"[^"]{1,48}"$/.test(inner)) return `print ${inner}`;
    if (inner.includes(' + ') && inner.includes('"')) return `print concatenated string ${inner}`;
    const labelMatch = inner.match(/^("[^"]{1,24}"),\s*(.+)$/);
    if (labelMatch) return `print ${labelMatch[1]} followed by ${labelMatch[2].trim()}`;
    if (inner.length <= 42) return `print ${inner}`;
    return `print ${inner.slice(0, 38)}…`;
  }

  // Time / sync / atomic helpers
  const sleepMatch = line.match(/^time\.Sleep\((.+)\)$/);
  if (sleepMatch) return `pause this goroutine for ${sleepMatch[1]}`;
  if (line.includes('.Wait()')) {
    const target = line.split('.Wait()')[0].trim();
    return `block until all goroutines tracked by ${target} finish`;
  }
  if (line.includes('.Done()')) return 'mark one WaitGroup task as done';
  if (line.includes('.Lock()')) return `acquire mutex lock (${line})`;
  if (line.includes('.Unlock()')) return `release mutex lock (${line})`;
  const atomicAdd = line.match(/^(\w*ops\w*)\.Add\((.+)\)$/i);
  if (atomicAdd) return `atomically add ${atomicAdd[2]} to ${atomicAdd[1]} (lock-free)`;
  const wgAdd = line.match(/^(wg)\.Add\((.+)\)$/);
  if (wgAdd) return `add ${wgAdd[2]} task(s) to WaitGroup ${wgAdd[1]}`;

  // Short declarations
  if (line.includes(':=')) {
    return parseShortDecl(line, ctx);
  }

  // Compound & general assignments
  if (/^[A-Za-z_*][\w.[\]",\s]*\s*\+=\s*/.test(line)) {
    const [lhs, rhs] = line.split('+=').map((s) => s.trim());
    return `add ${rhs} to ${lhs}`;
  }
  if (/^[A-Za-z_*][\w.[\]",\s]*\s*-=\s*/.test(line)) {
    const [lhs, rhs] = line.split('-=').map((s) => s.trim());
    return `subtract ${rhs} from ${lhs}`;
  }
  if (/^[A-Za-z_*][\w.[\]",\s]*\s*=\s*/.test(line)) {
    const eqIdx = line.indexOf('=');
    const lhs = line.slice(0, eqIdx).trim();
    const rhs = line.slice(eqIdx + 1).trim();
    if (rhs.startsWith('func(') && rhs.endsWith('{')) {
      pushBrace(ctx, 'func', `func ${lhs}`);
      return `define recursive closure ${lhs}`;
    }
    if (lhs === '_') {
      return `discard return value of ${rhs.length <= 36 ? rhs : rhs.split('(')[0] + '(...)'}`;
    }
    if (lhs.startsWith('*')) return `dereference ${lhs} and write ${rhs} to that address`;
    if (lhs.includes(',')) return `assign ${lhs} from ${rhs.length <= 32 ? rhs : rhs.split('(')[0] + '(...)'}`;
    if (rhs.startsWith('append(')) {
      return `append to slice and reassign ${lhs} = ${rhs}`;
    }
    if (rhs.startsWith('make(')) {
      return `allocate and assign ${lhs} = ${rhs}`;
    }
    const sparseArr = rhs.match(/^(\[\.\.\.\][^{]+)\{(.*\d+\s*:.*)\}$/);
    if (sparseArr) {
      return `assign indexed ${describeGoType(sparseArr[1])} to ${lhs}: {${sparseArr[2].trim()}} (gaps are 0)`;
    }
    const compAssign = rhs.match(
      /^(\[\d+\]\[\d+\][^{]+|\[\d+\][^{]+|\[\.\.\.\][^{]+|\[\][^{]+|map\[[^\]]+\][^{]+)\{([^}]*)\}?$/
    );
    if (compAssign) {
      const desc = describeGoType(compAssign[1]);
      const vals = compAssign[2]?.trim();
      if (rhs.endsWith('{') && !rhs.includes('}')) {
        pushBrace(ctx, 'literal', `${lhs} literal`);
      }
      return vals && vals.length <= 36
        ? `assign ${desc} to ${lhs} = {${vals}}`
        : `assign ${desc} literal to ${lhs}`;
    }
    const idx2d = lhs.match(/^([A-Za-z_]\w*)\[([^\]]+)\]\[([^\]]+)\]$/);
    if (idx2d) return `set ${idx2d[1]}[${idx2d[2]}][${idx2d[3]}] = ${rhs}`;
    const idx1d = lhs.match(/^([A-Za-z_]\w*)\[([^\]]+)\]$/);
    if (idx1d) return `set ${idx1d[1]}[${idx1d[2]}] = ${rhs}`;
    return `assign ${lhs} = ${rhs.length <= 34 ? rhs : rhs.slice(0, 30) + '…'}`;
  }

  if (/\+\+$/.test(line)) return `increment ${line.slice(0, -2).trim()}`;
  if (/--$/.test(line)) return `decrement ${line.slice(0, -2).trim()}`;

  // Builtin & stdlib standalone calls
  const copyCall = line.match(/^copy\(([^,]+),\s*([^)]+)\)$/);
  if (copyCall) return `copy elements from slice ${copyCall[2]} into ${copyCall[1]}`;
  const clearCall = line.match(/^clear\(([^)]+)\)$/);
  if (clearCall) return `remove all entries from ${clearCall[1]} (built-in clear)`;
  const deleteCall = line.match(/^delete\(([^,]+),\s*([^)]+)\)$/);
  if (deleteCall) return `delete key ${deleteCall[2]} from map ${deleteCall[1]} (no-op if absent)`;
  if (/^check\(err\)$/.test(line)) return 'panic if err is non-nil via check helper';
  if (/\.Stop\(\)$/.test(line)) return `stop ${line.slice(0, -7)} to free background resources`;
  if (/\.Sync\(\)$/.test(line)) return `flush OS buffers for ${line.slice(0, -7)} to disk`;
  if (/\.Flush\(\)$/.test(line)) return `flush buffered writes in ${line.slice(0, -8)} to file`;
  if (/\.Close\(\)$/.test(line)) return `close ${line.slice(0, -8)}`;
  const handleFunc = line.match(/^http\.HandleFunc\(([^,]+),\s*([^)]+)\)$/);
  if (handleFunc) return `register handler ${handleFunc[2]} for route ${handleFunc[1]}`;
  const listenServe = line.match(/^http\.ListenAndServe\(([^,]+),\s*([^)]+)\)$/);
  if (listenServe) return `start HTTP server on ${listenServe[1]} (nil = default ServeMux)`;
  if (line.startsWith('http.Error(')) return 'send HTTP error response with status code';
  if (line.startsWith('t.Errorf(')) return 'mark test failed with message and continue';
  const aliasPrint = line.match(/^p\((.+)\)$/);
  if (aliasPrint) return `print ${aliasPrint[1]} via p (fmt.Println)`;

  // Struct / map field entry (`key: val,`)
  const fieldAssign = line.match(/^([A-Za-z_]\w*)\s*:\s*(.+)$/);
  if (fieldAssign) {
    const openBraces = (line.match(/\{/g) ?? []).length;
    const closeBraces = (line.match(/\}/g) ?? []).length;
    if (line.endsWith('{') && openBraces > closeBraces) {
      pushBrace(ctx, 'literal', `${fieldAssign[1]} literal`);
    } else if (closeBraces > openBraces) {
      for (let k = 0; k < closeBraces - openBraces; k++) popBrace(ctx);
    }
    const val = fieldAssign[2].replace(/,\s*$/, '').replace(/\}$/, '').trim();
    if (val === '' || val.endsWith('{')) return `set field ${fieldAssign[1]}`;
    return val.length <= 28
      ? `set ${fieldAssign[1]}: ${val}`
      : `set field ${fieldAssign[1]}`;
  }

  // Composite literal items
  if (/^\{[^}]*\},?$/.test(line)) {
    return `entry literal ${line.replace(/,$/, '')}`;
  }
  if (/^(?:"[^"]*"|'[^']*'|true|false|-?\d+(?:\.\d+)?),$/.test(line)) {
    return `positional field value ${line.slice(0, -1)}`;
  }

  // Generic standalone function/method call (MUST come before multi-line arg continuation!)
  const callMatch = line.match(/^([A-Za-z_][\w.]*)\((.*)\)$/);
  if (callMatch) {
    const [, fn, args] = callMatch;
    if (args.endsWith('...')) {
      return `call ${fn}, unpacking slice ${args.slice(0, -3)} into variadic args with ...`;
    }
    if (args.startsWith('&')) {
      return `call ${fn} passing address ${args} so it can mutate the caller's value`;
    }
    return args && args.length <= 30 ? `call ${fn}(${args})` : `call ${fn}(...)`;
  }

  // Multi-line function argument continuation (only if previous line opened '(')
  if (ctx.prevTrimmed.endsWith('(')) {
    return `pass arguments: ${line.replace(/\)$/, '').trim()}`;
  }

  if (line.endsWith('{')) {
    pushBrace(ctx, 'other', 'block');
  }

  return 'execute statement';
}

/**
 * Generates context-aware, concise comments (without leading `// `)
 * for every line of a Go program.
 */
export function describeGoLines(lines: string[]): string[] {
  const ctx = createContext();
  return lines.map((raw) => {
    const comment = describeLineWithContext(raw, ctx);
    if (raw.trim()) {
      ctx.prevTrimmed = raw.trim();
    }
    return comment;
  });
}

/**
 * Single-line helper for quick lookups (uses fresh context).
 */
export function describeGoLine(rawLine: string): string {
  return describeLineWithContext(rawLine, createContext());
}
