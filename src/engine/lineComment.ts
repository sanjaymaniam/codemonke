type BlockKind = 'import' | 'const' | 'var' | 'struct' | 'interface' | 'enum-slice' | 'other';

interface ParseContext {
  inImport: boolean;
  inConst: boolean;
  inVar: boolean;
  structDepth: number;
  interfaceDepth: number;
  parenStack: BlockKind[];
  braceStack: BlockKind[];
  prevTrimmed: string;
}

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

function describeGoType(typeStr: string): string {
  const t = typeStr.trim();
  // 2D fixed-size array e.g. [2][3]int
  const arr2d = t.match(/^\[(\d+)\]\[(\d+)\](.+)$/);
  if (arr2d) return `2D array (${arr2d[1]}×${arr2d[2]} ${arr2d[3]}s)`;
  // 1D fixed-size array e.g. [5]int
  const arr1d = t.match(/^\[(\d+)\](.+)$/);
  if (arr1d) return `fixed-size array of ${arr1d[1]} ${arr1d[2]}s`;
  // Ellipsis array literal e.g. [...]int
  const arrEll = t.match(/^\[\.\.\.\](.+)$/);
  if (arrEll) return `array of ${arrEll[1]}s (length inferred)`;
  // Slice e.g. []string
  const slice = t.match(/^\[\](.+)$/);
  if (slice) return `slice of ${slice[1]}s`;
  // Map e.g. map[string]int
  const mapMatch = t.match(/^map\[([^\]]+)\](.+)$/);
  if (mapMatch) return `map from ${mapMatch[1]} to ${mapMatch[2]}`;
  return t;
}

function parseVarDecl(line: string): string {
  // e.g. "var b, c int = 1, 2" | "var a = \"initial\"" | "var e int" | "var fib func(n int) int"
  const rest = line.slice(4).trim();
  const eqIdx = rest.indexOf('=');
  const lhsPart = (eqIdx === -1 ? rest : rest.slice(0, eqIdx)).trim();
  const rhsPart = eqIdx === -1 ? '' : rest.slice(eqIdx + 1).trim();

  // Extract variable name(s) and optional type token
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
    if (rhsPart.includes('errors.New(')) return `define sentinel error ${label} (${rhsPart})`;
    if (rhsPart.includes('make(map[')) return `create empty map ${label} using ${rhsPart}`;
    if (rhsPart.includes('make(chan')) return `create channel ${label} using ${rhsPart}`;
    if (rhsPart.includes('make([]')) return `allocate slice ${label} using ${rhsPart}`;
    if (rhsPart.startsWith('[]')) {
      const m = rhsPart.match(/^(\[\][^\{]+)\{([^}]*)\}$/);
      if (m) {
        const vals = m[2].trim();
        return vals && vals.length <= 36
          ? `declare and initialize a ${describeGoType(m[1])} named ${label} with values ${vals}`
          : `declare and initialize a ${describeGoType(m[1])} named ${label}`;
      }
      const sliceType = rhsPart.match(/^(\[\][^\{]+)/)?.[1] ?? '';
      return `declare and initialize a ${describeGoType(sliceType)} named ${label}`;
    }
    return isPlural
      ? `declare ${typePrefix}variables ${label} initialized to ${rhsPart}`
      : isCompositeType
        ? `declare a ${typeDesc} named ${label} initialized to ${rhsPart}`
        : `declare ${typePrefix}variable ${label} set to ${rhsPart}`;
  }

  if (isCompositeType) {
    if (typeName.startsWith('[]')) return `declare a nil ${typeDesc} named ${label}`;
    if (typeName.startsWith('map[')) return `declare a nil ${typeDesc} named ${label}`;
    return `declare a ${typeDesc} named ${label} (zero-valued)`;
  }

  return isPlural
    ? `declare ${typePrefix}variables ${label} (zero-valued)`
    : `declare ${typePrefix}variable ${label} (zero-valued)`;
}

function parseShortDecl(line: string): string {
  const eqIdx = line.indexOf(':=');
  const lhs = line.slice(0, eqIdx).trim();
  const rhs = line.slice(eqIdx + 2).trim();

  if (rhs.includes('make(chan ')) {
    return rhs.includes(',')
      ? `create buffered channel ${lhs} (${rhs})`
      : `create unbuffered channel ${lhs} (${rhs})`;
  }
  if (rhs.includes('make([]')) return `allocate slice ${lhs} with ${rhs}`;
  if (rhs.includes('make(map[')) return `create empty map ${lhs} with ${rhs}`;
  const compositeLiteral = rhs.match(/^(\[\d+\][^\{]+|\[\.\.\.\][^\{]+|\[\][^\{]+|map\[[^\]]+\][^\{]+)\{([^}]*)\}$/);
  if (compositeLiteral) {
    const desc = describeGoType(compositeLiteral[1]);
    const article = /^[aeiou]/i.test(desc) ? 'an' : 'a';
    const vals = compositeLiteral[2].trim();
    return vals && vals.length <= 36
      ? `create and initialize ${article} ${desc} named ${lhs} with values ${vals}`
      : `create and initialize ${article} ${desc} named ${lhs}`;
  }
  const compositeLiteralOpen = rhs.match(/^(\[\d+\][^\{]+|\[\.\.\.\][^\{]+|\[\][^\{]+|map\[[^\]]+\][^\{]+)\{/);
  if (compositeLiteralOpen) {
    const desc = describeGoType(compositeLiteralOpen[1]);
    const article = /^[aeiou]/i.test(desc) ? 'an' : 'a';
    return `create and initialize ${article} ${desc} named ${lhs}`;
  }
  if (rhs.includes('json.Marshal')) return `encode value to JSON into ${lhs}`;
  if (rhs.includes('json.Unmarshal')) return `decode JSON bytes into ${lhs}`;
  if (rhs.includes('http.Get')) return `send HTTP GET request and store response in ${lhs}`;
  if (rhs.includes('os.Open') || rhs.includes('os.ReadFile')) return `open or read file into ${lhs}`;
  if (rhs.includes('os.Create') || rhs.includes('os.WriteFile')) return `create or write file into ${lhs}`;
  if (rhs.includes('func(')) return `assign an anonymous function to ${lhs}`;
  if (rhs.includes('errors.New') || rhs.includes('fmt.Errorf')) return `create error value ${lhs}`;
  if (rhs.startsWith('<-')) return `receive value from ${rhs.slice(2).trim()} into ${lhs}`;
  if (lhs.includes(',')) return `short-declare ${lhs} from ${rhs.length <= 28 ? rhs : 'call result'}`;
  if (rhs.length <= 28) return `short-declare ${lhs} set to ${rhs}`;
  return `short-declare and initialize ${lhs}`;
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
    return 'close parenthesized block';
  }

  if (line === '}()') {
    ctx.braceStack.pop();
    return 'immediately invoke this anonymous function';
  }
  if (/^\}\([^)]*\)$/.test(line)) {
    ctx.braceStack.pop();
    return 'immediately invoke this anonymous function with arguments';
  }
  if (line === '}{') {
    ctx.braceStack.pop();
    ctx.braceStack.push('other');
    return 'begin initializing the inline struct literal';
  }
  if (line === '}') {
    const popped = ctx.braceStack.pop();
    if (popped === 'struct') ctx.structDepth = Math.max(0, ctx.structDepth - 1);
    if (popped === 'interface') ctx.interfaceDepth = Math.max(0, ctx.interfaceDepth - 1);
    return 'close the current block';
  }
  if (line === '},') {
    ctx.braceStack.pop();
    return 'end this literal entry';
  }
  if (line.startsWith('} else if ')) return 'otherwise check this condition';
  if (line.startsWith('} else')) return 'otherwise run this fallback branch';

  // Package & imports
  if (line === 'package main') return 'declare the main package so this program can run';
  if (line.startsWith('package ')) return `declare package ${line.slice(8).trim()}`;
  if (line === 'import (') {
    ctx.inImport = true;
    ctx.parenStack.push('import');
    return 'start importing required packages';
  }
  if (line.startsWith('import ')) {
    const pkg = line.slice(7).trim().replace(/"/g, '');
    return `import the "${pkg}" package`;
  }
  if (ctx.inImport && /^"[a-z0-9_/.-]+"$/.test(line)) {
    const pkg = line.replace(/"/g, '');
    return `import the "${pkg}" package`;
  }

  // Const block
  if (line === 'const (') {
    ctx.inConst = true;
    ctx.parenStack.push('const');
    return 'declare constant group';
  }
  if (ctx.inConst) {
    if (line.includes('iota')) {
      const name = line.split(/\s+/)[0];
      return `start enum at ${name}`;
    }
    const name = line.split(/\s+/)[0];
    return line.includes('=') ? `define constant ${name}` : `next enum value ${name}`;
  }

  // Var block
  if (line === 'var (') {
    ctx.inVar = true;
    ctx.parenStack.push('var');
    return 'declare variable group';
  }

  // Struct & interface field bodies
  if (ctx.structDepth > 0 && ctx.braceStack[ctx.braceStack.length - 1] === 'struct') {
    if (/^[A-Za-z_]\w*$/.test(line)) {
      return `embed ${line} struct`;
    }
    if (line.includes('`json:')) {
      const field = line.split(/\s+/)[0];
      return `field ${field} with json tag`;
    }
    const match = line.match(/^([A-Za-z_]\w*(?:\s*,\s*[A-Za-z_]\w*)*)\s+(.+)$/);
    if (match) {
      return match[1].includes(',') ? `define fields ${match[1]}` : `define field ${match[1]}`;
    }
  }
  if (ctx.interfaceDepth > 0 && ctx.braceStack[ctx.braceStack.length - 1] === 'interface') {
    const methodName = line.match(/^([A-Za-z_]\w*)\(/)?.[1];
    if (methodName) return `require method ${methodName}`;
  }

  // Declarations: types & functions
  if (line === 'func main() {') {
    ctx.braceStack.push('other');
    return 'define the main() function where execution starts';
  }
  if (/^type\s+[A-Za-z_]\w*(?:\[[^\]]+\])?\s+struct\s*\{/.test(line)) {
    const name = line.match(/^type\s+([A-Za-z_]\w*)/)?.[1];
    if (line.endsWith('{')) {
      ctx.structDepth++;
      ctx.braceStack.push('struct');
    }
    return name ? `define struct ${name}` : 'define struct';
  }
  if (/^type\s+[A-Za-z_]\w*(?:\[[^\]]+\])?\s+interface\s*\{/.test(line)) {
    const name = line.match(/^type\s+([A-Za-z_]\w*)/)?.[1];
    if (line.endsWith('{')) {
      ctx.interfaceDepth++;
      ctx.braceStack.push('interface');
    }
    return name ? `define interface ${name}` : 'define interface';
  }
  if (/^type\s+([A-Za-z_]\w*)/.test(line)) {
    const name = line.match(/^type\s+([A-Za-z_]\w*)/)?.[1];
    return name ? `define type ${name}` : 'define type';
  }
  if (/^func\s+\([^)]+\)\s+([A-Za-z_]\w*)/.test(line)) {
    const name = line.match(/^func\s+\([^)]+\)\s+([A-Za-z_]\w*)/)?.[1];
    if (line.endsWith('{')) ctx.braceStack.push('other');
    return name ? `define method ${name}` : 'define method';
  }
  if (/^func\s+([A-Za-z_]\w*)/.test(line)) {
    const name = line.match(/^func\s+([A-Za-z_]\w*)/)?.[1];
    if (line.endsWith('{')) ctx.braceStack.push('other');
    return name ? `define function ${name}` : 'define function';
  }
  if (line.startsWith('const ')) {
    const name = line.match(/^const\s+([A-Za-z_]\w*)/)?.[1];
    return name ? `declare constant ${name}` : 'declare constant';
  }
  if (line.startsWith('var ')) {
    if (line.endsWith('struct {')) {
      ctx.structDepth++;
      ctx.braceStack.push('struct');
    } else if (line.endsWith('{')) {
      ctx.braceStack.push('other');
    }
    return parseVarDecl(line);
  }

  // Track opening braces for subsequent lines
  if (line.endsWith('{')) {
    if (line.includes('struct {')) {
      ctx.structDepth++;
      ctx.braceStack.push('struct');
    } else if (line.includes('interface {')) {
      ctx.interfaceDepth++;
      ctx.braceStack.push('interface');
    } else {
      ctx.braceStack.push('other');
    }
  }

  // Control flow & keywords
  if (line.startsWith('defer ')) return 'run when function returns';
  if (line.startsWith('return ')) return 'return value';
  if (line === 'return') return 'return from function';
  if (line === 'break') return 'exit loop';
  if (line === 'continue') return 'skip to next iteration';
  if (line.startsWith('default:')) return 'fallback branch';
  if (line.startsWith('case ')) {
    return line.includes('<-') ? 'wait for this channel' : 'match this case';
  }
  if (line.startsWith('select {')) return 'wait on multiple channels';
  if (line === 'switch {') return 'branch on conditions';
  if (line.startsWith('switch ')) return 'branch on value';

  // Errors & panic/recover
  if (/^if\s+err\s*!=\s*nil/.test(line)) return 'handle error if present';
  if (line.includes('panic(')) return 'stop with a panic';
  if (line.includes('recover(')) return 'catch a panic';

  // Concurrency
  if (/^go\s+func\b/.test(line)) return 'start inline goroutine';
  if (/^go\s+/.test(line)) return 'run in a goroutine';
  if (/^<-/.test(line)) return 'receive from channel';
  if (line.startsWith('close(')) return 'close the channel';
  if (/^[A-Za-z_][\w.]*\s*<-\s*/.test(line) && !line.includes(':=')) {
    const [target, val] = line.split('<-').map((s) => s.trim());
    return val ? `send ${val} into channel ${target}` : `send value into channel ${target}`;
  }

  // Loops
  const rangeIntMatch = line.match(/^for\s+([A-Za-z_]\w*)\s*:=\s*range\s+(\d+)\s*\{$/);
  if (rangeIntMatch) {
    const [, idxVar, limit] = rangeIntMatch;
    const upper = Math.max(0, Number(limit) - 1);
    return `loop ${idxVar} from 0 to ${upper} using range over integer ${limit}`;
  }
  const rangeVarMatch = line.match(/^for\s+([A-Za-z_]\w*(?:\s*,\s*[A-Za-z_]\w*)?)\s*:=\s*range\s+(.+?)\s*\{$/);
  if (rangeVarMatch) {
    const [, vars, collection] = rangeVarMatch;
    return `iterate over ${collection} with range, binding ${vars}`;
  }
  if (/^for\s+.*:=\s*range\b/.test(line)) return 'iterate over items using range';
  if (/^for\s+range\b/.test(line)) return 'repeat loop';
  if (/^for\s+.*;.*;/.test(line)) return 'run counted for loop';
  if (line === 'for {') return 'start an infinite loop';
  if (line.startsWith('for ')) return 'loop while condition holds';

  // Conditionals
  if (line.startsWith('if ')) {
    return line.includes(';') ? 'check condition with setup' : 'check condition';
  }

  // Printing
  if (/^fmt\.Print(?:ln|f)?\(/.test(line)) {
    if (line.includes('<-')) return 'receive and print value';
    const isPrintf = line.startsWith('fmt.Printf(');
    const inner = line.match(/^fmt\.Print(?:ln|f)?\((.+)\)$/)?.[1]?.trim() ?? '';
    if (!inner) return 'print output';
    if (isPrintf) return 'print formatted output';
    // Short single expression or boolean op -> show it clearly (especially helpful in Test mode)
    if (inner.includes('&&')) return `print boolean AND (${inner})`;
    if (inner.includes('||')) return `print boolean OR (${inner})`;
    if (/^![A-Za-z_]/.test(inner)) return `print boolean NOT (${inner})`;
    // Simple single string literal like fmt.Println("hello world")
    if (/^"[^"]{1,24}"$/.test(inner)) {
      return `print ${inner}`;
    }
    // String concatenation like fmt.Println("go" + "lang")
    if (inner.includes(' + ') && inner.includes('"')) {
      return `print ${inner.length <= 24 ? inner : 'concatenated string'}`;
    }
    // Label + value like fmt.Println("1+1 =", 1+1) or fmt.Println("emp:", a)
    const labelMatch = inner.match(/^("[^"]{1,20}"),\s*(.+)$/);
    if (labelMatch) {
      const rawLabel = labelMatch[1];
      const val = labelMatch[2].trim();
      return `print ${rawLabel}, followed by ${val}`;
    }
    if (inner.length <= 26) {
      return `print ${inner}`;
    }
    return 'print output';
  }

  // Time / sync helpers
  if (line.includes('time.Sleep(')) return 'pause execution briefly';
  if (line.includes('time.NewTimer(')) return 'create a one-shot timer';
  if (line.includes('time.NewTicker(')) return 'create a repeating ticker';
  if (line.includes('.Wait()')) return 'wait for tasks to finish';
  if (line.includes('.Done()')) return 'mark task as done';
  if (line.includes('.Add(')) return 'track another task';
  if (line.includes('.Lock()')) return 'acquire mutex lock';
  if (line.includes('.Unlock()')) return 'release mutex lock';

  // Short declarations
  if (line.includes(':=')) {
    return parseShortDecl(line);
  }

  // Compound & general assignments (including *ptr, m["k"], multi-LHS `_, err =`)
  if (/^[A-Za-z_*][\w.[\]",\s]*\s*\+=\s*/.test(line)) {
    const lhs = line.split('+=')[0].trim();
    return `add to ${lhs}`;
  }
  if (/^[A-Za-z_*][\w.[\]",\s]*\s*-=\s*/.test(line)) {
    const lhs = line.split('-=')[0].trim();
    return `subtract from ${lhs}`;
  }
  if (/^[A-Za-z_*][\w.[\]",\s]*\s*=\s*/.test(line)) {
    const eqIdx = line.indexOf('=');
    const lhs = line.slice(0, eqIdx).trim();
    const rhs = line.slice(eqIdx + 1).trim();
    if (lhs.startsWith('*')) return `dereference and update value at ${lhs} to ${rhs}`;
    if (lhs.includes(',')) return `assign ${lhs} from ${rhs.length <= 28 ? rhs : 'call result'}`;
    // Sparse/indexed array literal e.g. b = [...]int{100, 3: 400, 500}
    const sparseArr = rhs.match(/^(\[\.\.\.\][^\{]+)\{(.*\d+\s*:.*)\}$/);
    if (sparseArr) {
      return `assign an indexed ${describeGoType(sparseArr[1])} literal to ${lhs} with values ${sparseArr[2].trim()} (unspecified slots are 0)`;
    }
    // Composite array/slice/map literal assignment e.g. b = [...]int{1, 2, 3, 4, 5} or twoD = [2][3]int{
    const compAssign = rhs.match(/^(\[\d+\]\[\d+\][^\{]+|\[\d+\][^\{]+|\[\.\.\.\][^\{]+|\[\][^\{]+|map\[[^\]]+\][^\{]+)\{([^}]*)\}?$/);
    if (compAssign) {
      const desc = describeGoType(compAssign[1]);
      const article = /^[aeiou]/i.test(desc) ? 'an' : 'a';
      const vals = compAssign[2]?.trim();
      return vals && vals.length <= 36
        ? `assign ${article} ${desc} literal to ${lhs} with values ${vals}`
        : `assign ${article} ${desc} literal to ${lhs}`;
    }
    // 2D index assignment e.g. twoD[i][j] = i + j
    const idx2d = lhs.match(/^([A-Za-z_]\w*)\[([^\]]+)\]\[([^\]]+)\]$/);
    if (idx2d) {
      return `set row ${idx2d[2]}, col ${idx2d[3]} of ${idx2d[1]} to ${rhs}`;
    }
    // 1D index assignment e.g. a[4] = 100 or m["k1"] = 7
    const idx1d = lhs.match(/^([A-Za-z_]\w*)\[([^\]]+)\]$/);
    if (idx1d) {
      return `set element at index/key ${idx1d[2]} of ${idx1d[1]} to ${rhs}`;
    }
    return `assign ${rhs.length <= 28 ? rhs : 'new value'} to ${lhs}`;
  }
  if (/\+\+$/.test(line)) return `increment ${line.slice(0, -2).trim()}`;
  if (/--$/.test(line)) return `decrement ${line.slice(0, -2).trim()}`;
  if (line.includes('delete(')) return 'remove key from map';
  if (line.includes('append(')) return 'append to slice';

  // Struct / map field line (`key: val,`)
  if (/^[A-Za-z_]\w*\s*:/.test(line)) {
    const field = line.split(':')[0].trim();
    return `set field ${field}`;
  }

  // Composite literal items (e.g., `{1, 2, 3},`, `"Rex",`, `true,`)
  if (/^\{[^}]*\},?$/.test(line)) {
    const cleaned = line.replace(/,$/, '');
    return `row/entry literal ${cleaned}`;
  }
  if (/^(?:"[^"]*"|'[^']*'|true|false|-?\d+(?:\.\d+)?),$/.test(line)) {
    return 'pass field value';
  }
  // Multi-line function argument continuation ending in ')'
  if (ctx.prevTrimmed.endsWith('(') || line.endsWith(')')) {
    return 'pass argument values';
  }

  // Generic call
  const callMatch = line.match(/^([A-Za-z_][\w.]*)\(/);
  if (callMatch) return `call ${callMatch[1]}`;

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
