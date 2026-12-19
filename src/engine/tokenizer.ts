import type {
  CharToken,
  CuriosityRange,
  FadeRange,
  Snippet,
  TokenizedSnippet,
} from '../types';

const GO_KEYWORDS = new Set([
  'break',
  'case',
  'chan',
  'const',
  'continue',
  'default',
  'defer',
  'else',
  'fallthrough',
  'for',
  'func',
  'go',
  'goto',
  'if',
  'import',
  'interface',
  'map',
  'package',
  'range',
  'return',
  'select',
  'struct',
  'switch',
  'type',
  'var',
]);

const GO_TYPES = new Set([
  'any',
  'bool',
  'byte',
  'comparable',
  'complex64',
  'complex128',
  'error',
  'float32',
  'float64',
  'int',
  'int8',
  'int16',
  'int32',
  'int64',
  'rune',
  'string',
  'uint',
  'uint8',
  'uint16',
  'uint32',
  'uint64',
  'uintptr',
]);

const GO_LITERALS = new Set(['true', 'false', 'nil', 'iota']);

const GO_BUILTINS = new Set([
  'append',
  'cap',
  'clear',
  'close',
  'complex',
  'copy',
  'delete',
  'imag',
  'len',
  'make',
  'max',
  'min',
  'new',
  'panic',
  'print',
  'println',
  'real',
  'recover',
]);

const FADE_KEY_MAP: Array<{ pattern: RegExp; key: string }> = [
  { pattern: /^:=$/, key: 'short-decl' },
  { pattern: /^if err != nil$/, key: 'err-check' },
  { pattern: /^defer$/, key: 'defer' },
  { pattern: /^go\s+\w+$/, key: 'goroutine' },
  { pattern: /^<-$/, key: 'chan-send-recv' },
  { pattern: /^make\(chan$/, key: 'make-chan' },
  { pattern: /^make\(\[\]$/, key: 'make-slice' },
  { pattern: /^make\(map\[$/, key: 'make-map' },
  { pattern: /^append\($/, key: 'append-slice' },
  { pattern: /^range$/, key: 'range-loop' },
  { pattern: /^,\s*(?:ok|more|prs)\s*:=$/, key: 'comma-ok' },
  { pattern: /^struct\{\}\{\}$/, key: 'struct-empty' },
  { pattern: /^select\s*\{$/, key: 'select' },
  { pattern: /^%w$/, key: 'fmt-errorf-w' },
  { pattern: /^errors\.Is\($/, key: 'errors-is' },
  { pattern: /^wg\.Go\($/, key: 'wg-go' },
  { pattern: /^wg\.Wait\(\)$/, key: 'wg-wait' },
  { pattern: /^ctx\.Done\(\)$/, key: 'ctx-done' },
  { pattern: /^close\($/, key: 'close-chan' },
  { pattern: /^iota$/, key: 'iota' },
];

export function normalizeFadeKey(target: string): string {
  for (const entry of FADE_KEY_MAP) {
    if (entry.pattern.test(target)) return entry.key;
  }
  return target
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '') || 'idiom';
}

function escapeRegExp(str: string): string {
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function lexGoColors(code: string): string[] {
  const colors = new Array<string>(code.length).fill('var(--syn-ident)');
  let i = 0;
  const n = code.length;

  const paint = (start: number, end: number, color: string) => {
    for (let k = start; k < end; k++) colors[k] = color;
  };

  while (i < n) {
    const ch = code[i];
    const next = code[i + 1];

    // Line comment
    if (ch === '/' && next === '/') {
      let end = i;
      while (end < n && code[end] !== '\n') end++;
      paint(i, end, 'var(--syn-comment)');
      i = end;
      continue;
    }

    // Raw string literal
    if (ch === '`') {
      let end = i + 1;
      while (end < n && code[end] !== '`') end++;
      if (end < n) end++;
      paint(i, end, 'var(--syn-string)');
      i = end;
      continue;
    }

    // Double-quoted string or rune literal
    if (ch === '"' || ch === "'") {
      const quote = ch;
      let end = i + 1;
      while (end < n && code[end] !== quote) {
        if (code[end] === '\\' && end + 1 < n) end += 2;
        else end++;
      }
      if (end < n) end++;
      paint(i, end, 'var(--syn-string)');
      i = end;
      continue;
    }

    // Numbers
    if (/[0-9]/.test(ch)) {
      let end = i + 1;
      while (end < n && /[0-9a-fA-FxXoObB._]/.test(code[end])) end++;
      paint(i, end, 'var(--syn-number)');
      i = end;
      continue;
    }

    // Identifiers / keywords / types / functions
    if (/[A-Za-z_]/.test(ch)) {
      let end = i + 1;
      while (end < n && /[A-Za-z0-9_]/.test(code[end])) end++;
      const word = code.slice(i, end);

      let color = 'var(--syn-ident)';
      if (GO_KEYWORDS.has(word)) {
        color = 'var(--syn-keyword)';
      } else if (GO_TYPES.has(word)) {
        color = 'var(--syn-type)';
      } else if (GO_LITERALS.has(word)) {
        color = 'var(--syn-number)';
      } else if (GO_BUILTINS.has(word)) {
        color = 'var(--syn-func)';
      } else {
        // Peek ahead for function call or declaration
        let p = end;
        while (p < n && code[p] === ' ') p++;
        if (code[p] === '(') {
          color = 'var(--syn-func)';
        } else {
          // Check if preceded by '.' and capitalized or followed by '{'
          const prev = i > 0 ? code[i - 1] : '';
          if (prev === '.') {
            color = 'var(--syn-func)';
          }
        }
      }

      paint(i, end, color);
      i = end;
      continue;
    }

    // Multi-char Go operators
    const two = code.slice(i, i + 2);
    const three = code.slice(i, i + 3);
    if (three === '...') {
      paint(i, i + 3, 'var(--syn-operator)');
      i += 3;
      continue;
    }
    if (
      two === ':=' ||
      two === '<-' ||
      two === '==' ||
      two === '!=' ||
      two === '<=' ||
      two === '>=' ||
      two === '&&' ||
      two === '||' ||
      two === '++' ||
      two === '--' ||
      two === '+=' ||
      two === '-=' ||
      two === '*=' ||
      two === '/='
    ) {
      paint(i, i + 2, 'var(--syn-operator)');
      i += 2;
      continue;
    }

    // Single-char operators & punctuation
    if ('+-*/%<>=!&|^~'.includes(ch)) {
      paint(i, i + 1, 'var(--syn-operator)');
    } else if ('(){}[],.;:'.includes(ch)) {
      paint(i, i + 1, 'var(--syn-punct)');
    }

    i++;
  }

  return colors;
}

function findFadeRanges(code: string, fadeTargets: string[]): FadeRange[] {
  const ranges: FadeRange[] = [];
  const claimed = new Uint8Array(code.length);

  // Sort longer targets first so `if err != nil` wins over `:=`, `make(chan` over shorter pieces
  const sorted = [...new Set(fadeTargets)].sort((a, b) => b.length - a.length);
  let seq = 0;

  for (const target of sorted) {
    if (!target) continue;
    const key = normalizeFadeKey(target);
    const isWordBoundary = /^[A-Za-z0-9_]+$/.test(target);
    const pattern = isWordBoundary ? `\\b${escapeRegExp(target)}\\b` : escapeRegExp(target);
    const regex = new RegExp(pattern, 'g');
    let match: RegExpExecArray | null;

    while ((match = regex.exec(code)) !== null) {
      const start = match.index;
      const end = start + match[0].length - 1;

      let overlaps = false;
      for (let k = start; k <= end; k++) {
        if (claimed[k]) {
          overlaps = true;
          break;
        }
      }
      if (overlaps) continue;

      for (let k = start; k <= end; k++) claimed[k] = 1;
      ranges.push({
        rangeId: `${key}-${++seq}`,
        fadeKey: key,
        startIndex: start,
        endIndex: end,
      });
    }
  }

  return ranges.sort((a, b) => a.startIndex - b.startIndex);
}

function findCuriosityRanges(snippet: Snippet): CuriosityRange[] {
  const ranges: CuriosityRange[] = [];
  for (const note of snippet.curiosityNotes) {
    if (!note.match) continue;
    const targetOccurrence = note.occurrence ?? 0;
    let searchFrom = 0;
    let foundIdx = -1;

    for (let occ = 0; occ <= targetOccurrence; occ++) {
      foundIdx = snippet.code.indexOf(note.match, searchFrom);
      if (foundIdx === -1) break;
      searchFrom = foundIdx + note.match.length;
    }

    if (foundIdx !== -1) {
      ranges.push({
        noteId: note.id,
        startIndex: foundIdx,
        endIndex: foundIdx + note.match.length - 1,
      });
    }
  }
  return ranges;
}

export function tokenizeSnippet(snippet: Snippet): TokenizedSnippet {
  const code = snippet.code.replace(/\r\n/g, '\n');
  const colors = lexGoColors(code);
  const fadeRanges = findFadeRanges(code, snippet.fadeTargets);
  const curiosityRanges = findCuriosityRanges(snippet);

  const fadeByIndex = new Map<number, FadeRange>();
  for (const r of fadeRanges) {
    for (let idx = r.startIndex; idx <= r.endIndex; idx++) {
      fadeByIndex.set(idx, r);
    }
  }

  const curiosityByIndex = new Map<number, string>();
  for (const r of curiosityRanges) {
    for (let idx = r.startIndex; idx <= r.endIndex; idx++) {
      curiosityByIndex.set(idx, r.noteId);
    }
  }

  const tokens: CharToken[] = [];
  const lines: CharToken[][] = [];
  let currentLine: CharToken[] = [];

  let line = 0;
  let col = 0;
  let atLineStartIndent = false; // Line 0 starts at col 0; subsequent lines skip leading whitespace

  for (let i = 0; i < code.length; i++) {
    const char = code[i];
    const isWhitespace = char === ' ' || char === '\t';
    const isAutoIndent = line > 0 && atLineStartIndent && isWhitespace;

    if (char !== '\n' && !isWhitespace) {
      atLineStartIndent = false;
    }

    const fade = fadeByIndex.get(i);
    const token: CharToken = {
      index: i,
      char,
      line,
      col,
      color: colors[i],
      isAutoIndent,
      fadeKey: fade?.fadeKey,
      fadeRangeId: fade?.rangeId,
      curiosityNoteId: curiosityByIndex.get(i),
    };

    tokens.push(token);
    currentLine.push(token);

    if (char === '\n') {
      lines.push(currentLine);
      currentLine = [];
      line++;
      col = 0;
      atLineStartIndent = true;
    } else {
      col++;
    }
  }

  if (currentLine.length > 0) {
    lines.push(currentLine);
  }

  return { tokens, lines, fadeRanges, curiosityRanges };
}
