import fs from 'node:fs';
import path from 'node:path';
import type { CuriosityNote, Groove, GrooveId, Snippet } from '../src/types/index.js';
import { CURATED_NOTES_BY_SLUG } from './curated-notes.js';

const GBE_DIR = path.resolve(process.cwd(), '.gobyexample/examples');
const OUT_FILE = path.resolve(process.cwd(), 'src/data/grooves.json');

interface GrooveConfig {
  id: GrooveId;
  title: string;
  subtitle: string;
  slugs: string[];
}

const GROOVE_CONFIGS: GrooveConfig[] = [
  {
    id: 'basics',
    title: 'Core Rhythm',
    subtitle: 'Variables, loops, and control flow foundations',
    slugs: ['hello-world', 'values', 'variables', 'constants', 'for', 'if-else', 'switch'],
  },
  {
    id: 'collections',
    title: 'Slices & Maps',
    subtitle: 'Arrays, dynamic slices, maps, and range loops',
    slugs: ['arrays', 'slices', 'maps', 'range-over-built-in-types'],
  },
  {
    id: 'functions',
    title: 'Functions & Pointers',
    subtitle: 'Multiple returns, variadics, closures, and pointers',
    slugs: ['functions', 'multiple-return-values', 'variadic-functions', 'closures', 'recursion', 'pointers'],
  },
  {
    id: 'types',
    title: 'Structs & Interfaces',
    subtitle: 'Runes, structs, methods, interfaces, embedding, and generics',
    slugs: ['strings-and-runes', 'structs', 'methods', 'interfaces', 'enums', 'struct-embedding', 'generics'],
  },
  {
    id: 'errors',
    title: 'Errors & Defer',
    subtitle: 'Explicit error values, panics, defer, and recovery',
    slugs: ['errors', 'custom-errors', 'panic', 'defer', 'recover'],
  },
  {
    id: 'concurrency',
    title: 'Goroutines & Channels',
    subtitle: 'Lightweight concurrency and message passing',
    slugs: [
      'goroutines',
      'channels',
      'channel-buffering',
      'channel-synchronization',
      'channel-directions',
      'select',
      'timeouts',
      'non-blocking-channel-operations',
      'closing-channels',
      'range-over-channels',
    ],
  },
  {
    id: 'workers',
    title: 'Workers & Sync',
    subtitle: 'Timers, worker pools, waitgroups, mutexes, and atomics',
    slugs: [
      'timers',
      'tickers',
      'worker-pools',
      'waitgroups',
      'rate-limiting',
      'atomic-counters',
      'mutexes',
      'stateful-goroutines',
    ],
  },
  {
    id: 'stdlib',
    title: 'Stdlib & I/O',
    subtitle: 'JSON, time, files, HTTP, context, and testing',
    slugs: [
      'json',
      'time',
      'reading-files',
      'writing-files',
      'http-client',
      'http-server',
      'context',
      'testing-and-benchmarking',
    ],
  },
];

const GO_IDIOM_PATTERNS: Record<string, RegExp> = {
  'short-decl': /:=/g,
  'err-check': /if err != nil/g,
  defer: /\bdefer\b/g,
  goroutine: /\bgo\s+\w+/g,
  'chan-send-recv': /<-/g,
  'make-chan': /make\(chan\b/g,
  'make-slice': /make\(\[\]/g,
  'make-map': /make\(map\[/g,
  'append-slice': /\bappend\(/g,
  'range-loop': /\brange\b/g,
  'comma-ok': /,\s*(?:ok|more|prs)\s*:=/g,
  'struct-empty': /struct\{\}\{\}/g,
  select: /\bselect\s*\{/g,
  'fmt-errorf-w': /%w/g,
  'errors-is': /\berrors\.Is\(/g,
  'wg-go': /\bwg\.Go\(/g,
  'wg-wait': /\bwg\.Wait\(\)/g,
  'ctx-done': /\bctx\.Done\(\)/g,
  'close-chan': /\bclose\(/g,
  iota: /\biota\b/g,
};

const CONTRAST_BY_MATCH: Array<{ test: RegExp; contrast: string }> = [
  { test: /make\(chan\b/, contrast: 'Unlike JS Promises or Python asyncio queues, buffered channels bound capacity explicitly in the type.' },
  { test: /\bdefer\b/, contrast: 'Replaces try/finally blocks in Java/JS or context managers in Python with function-scoped cleanup.' },
  { test: /\bgo\s+/, contrast: 'Unlike OS threads in Java or async/await coloring in JS, goroutines are multiplexed cheaply by the runtime.' },
  { test: /if err != nil/, contrast: 'Go returns errors as ordinary values instead of throwing hidden exceptions up the call stack.' },
  { test: /\bselect\s*\{/, contrast: 'Similar to a switch statement, but each case waits on a channel operation instead of a value.' },
  { test: /:=\s*/, contrast: 'Short variable declaration infers types like TypeScript `let`, but only works inside functions.' },
  { test: /\brange\b/, contrast: 'Yields (index, value) pairs by default—no separate `.enumerate()` wrapper needed like in Python.' },
  { test: /,\s*ok\s*:=/, contrast: 'The comma-ok idiom avoids catching exceptions or checking undefined when probing maps or channels.' },
  { test: /%w/, contrast: 'Wraps errors for `errors.Is`/`errors.As` inspection instead of string concatenation.' },
];

function slugToTitle(slug: string): string {
  const special: Record<string, string> = {
    json: 'JSON',
    'http-client': 'HTTP Client',
    'http-server': 'HTTP Server',
    'if-else': 'If & Else',
    waitgroups: 'WaitGroups',
  };
  if (special[slug]) return special[slug];
  return slug
    .split('-')
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join(' ');
}

function cleanCommentText(rawLines: string[]): string {
  const joined = rawLines
    .map((l) => l.replace(/^\s*\/\/\s?/, '').trim())
    .join(' ')
    .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')
    .replace(/`([^`]+)`/g, '$1')
    .replace(/_([^_]+)_/g, '$1')
    .replace(/\s+/g, ' ')
    .trim();

  const sentences = joined.match(/[^.!?]+[.!?]+(?:\s|$)/g);
  if (!sentences) return joined;
  const trimmed = sentences.slice(0, 2).join('').trim();
  return trimmed.length > 220 ? sentences[0].trim() : trimmed;
}

function extractFadeTargets(code: string): string[] {
  const targets = new Set<string>();
  for (const pattern of Object.values(GO_IDIOM_PATTERNS)) {
    const regex = new RegExp(pattern.source, pattern.flags);
    let m: RegExpExecArray | null;
    while ((m = regex.exec(code)) !== null) {
      targets.add(m[0]);
    }
  }
  return Array.from(targets).slice(0, 6);
}

function findNotableToken(codeLines: string[]): string | null {
  const joined = codeLines.join('\n');
  const priorityPatterns = [
    /make\(chan\s+[^)]+\)/,
    /make\(\[\][^)]+\)/,
    /if\s+err\s*!=\s*nil/,
    /\bdefer\s+[A-Za-z_][\w.]*\([^)]*\)/,
    /\bgo\s+[A-Za-z_][\w.]*\([^)]*\)/,
    /\bselect\s*\{/,
    /func\s+\([^)]+\)\s+\w+/,
    /type\s+\w+\s+(?:struct|interface)/,
    /[A-Za-z_]\w*\s*<-\s*[^\n]+/,
    /<-\s*[A-Za-z_]\w*/,
    /\bfor\s+[^\{]+\brange\b[^\{]*/,
    /\bdefer\b/,
    /:=/,
  ];

  for (const re of priorityPatterns) {
    const match = joined.match(re);
    if (match && match[0].trim().length >= 2 && match[0].trim().length <= 42) {
      return match[0].trim();
    }
  }

  const firstMeaningful = codeLines.find((l) => l.trim().length >= 4 && l.trim() !== '}');
  if (!firstMeaningful) return null;
  const trimmed = firstMeaningful.trim();
  return trimmed.length <= 40 ? trimmed : trimmed.slice(0, 36).trim();
}

function deriveNoteTitle(match: string, comment: string, fallback: string): string {
  if (/make\(chan\b/.test(match)) return match.includes(',') ? 'Buffered Channel' : 'Channel Creation';
  if (/make\(\[\]/.test(match)) return 'Slice Allocation';
  if (/if err != nil/.test(match)) return 'Error Check';
  if (/\bdefer\b/.test(match)) return 'Deferred Cleanup';
  if (/\bgo\s+/.test(match)) return 'Goroutine Launch';
  if (/\bselect\s*\{/.test(match)) return 'Channel Select';
  if (/type\s+\w+\s+interface/.test(match)) return 'Interface Definition';
  if (/type\s+\w+\s+struct/.test(match)) return 'Struct Type';
  if (/func\s+\(/.test(match)) return 'Method Receiver';
  if (/<-/.test(match)) return 'Channel Operation';
  if (/\brange\b/.test(match)) return 'Range Iteration';
  if (/:=/.test(match)) return 'Short Declaration';

  const words = comment.replace(/[^a-zA-Z0-9\s]/g, '').split(/\s+/).filter(Boolean).slice(0, 3);
  if (words.length >= 2) {
    return words.map((w) => w.charAt(0).toUpperCase() + w.slice(1)).join(' ');
  }
  return fallback;
}

/**
 * Strips standalone // comment lines while preserving full runnable Go source
 * (package main, imports, helper types/funcs, and func main).
 * Also collects comment -> following code line pairs for CuriosityNotes.
 */
function stripCommentsAndExtractNotes(
  source: string,
  slug: string,
  baseTitle: string
): { code: string; curiosityNotes: CuriosityNote[] } {
  const rawLines = source.replace(/\r\n/g, '\n').split('\n');
  const codeLines: string[] = [];
  const noteCandidates: Array<{ comment: string; followingLines: string[] }> = [];

  let pendingComments: string[] = [];
  let collectingAfterComment = false;
  let capturedLines: string[] = [];
  let seenPackage = false;

  const flushCandidate = () => {
    if (collectingAfterComment && capturedLines.length > 0 && pendingComments.length > 0) {
      const comment = cleanCommentText(pendingComments);
      if (comment.length >= 18) {
        noteCandidates.push({ comment, followingLines: [...capturedLines] });
      }
    }
    pendingComments = [];
    capturedLines = [];
    collectingAfterComment = false;
  };

  for (const rawLine of rawLines) {
    const trimmed = rawLine.trim();

    if (trimmed.startsWith('//')) {
      if (collectingAfterComment) {
        flushCandidate();
      }
      if (seenPackage) {
        pendingComments.push(trimmed);
      }
      continue;
    }

    if (trimmed.startsWith('package ')) {
      seenPackage = true;
    }

    const cleanedLine = rawLine.replace(/\s+$/, '');
    codeLines.push(cleanedLine);

    if (pendingComments.length > 0) {
      if (trimmed !== '') {
        collectingAfterComment = true;
        capturedLines.push(cleanedLine);
        if (capturedLines.length >= 3) {
          flushCandidate();
        }
      }
    }
  }
  flushCandidate();

  const code = codeLines
    .join('\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim();

  const curated = CURATED_NOTES_BY_SLUG[slug];
  if (curated && curated.length > 0) {
    const curatedNotes: CuriosityNote[] = [];
    curated.forEach((seed, idx) => {
      if (!code.includes(seed.match)) {
        throw new Error(`Curated note match not found in ${slug}: ${JSON.stringify(seed.match)}`);
      }
      curatedNotes.push({
        id: `gbe-${slug}-1-n${idx + 1}`,
        ...seed,
      });
    });
    return { code, curiosityNotes: curatedNotes };
  }

  const curiosityNotes: CuriosityNote[] = [];
  let noteSeq = 0;
  for (const cand of noteCandidates) {
    const match = findNotableToken(cand.followingLines);
    if (!match || !code.includes(match)) continue;
    if (curiosityNotes.some((n) => n.match === match)) continue;

    const contrastEntry = CONTRAST_BY_MATCH.find((c) => c.test.test(match));
    curiosityNotes.push({
      id: `gbe-${slug}-1-n${++noteSeq}`,
      match,
      title: deriveNoteTitle(match, cand.comment, baseTitle),
      explanation: cand.comment,
      ...(contrastEntry ? { contrast: contrastEntry.contrast } : {}),
    });
    if (curiosityNotes.length >= 2) break;
  }

  return { code, curiosityNotes };
}

function parseExampleFile(grooveId: GrooveId, slug: string): Snippet[] {
  let filePath = path.join(GBE_DIR, slug, `${slug}.go`);
  if (!fs.existsSync(filePath)) {
    const testFallback = path.join(GBE_DIR, slug, 'main_test.go');
    if (fs.existsSync(testFallback)) {
      filePath = testFallback;
    } else {
      console.warn(`Missing example: ${filePath}`);
      return [];
    }
  }

  let raw = fs.readFileSync(filePath, 'utf-8');
  if (slug === 'json') {
    raw = raw
      .replace('"encoding/json/v2"', '"encoding/json"')
      .replace('json.MarshalWrite(&buf, d)', 'json.NewEncoder(&buf).Encode(d)')
      .replace('json.UnmarshalRead(strings.NewReader(str), &res1)', 'json.NewDecoder(strings.NewReader(str)).Decode(&res1)');
  }
  const label = slugToTitle(slug);
  const { code, curiosityNotes } = stripCommentsAndExtractNotes(raw, slug, label);
  const fadeTargets = extractFadeTargets(code);

  return [
    {
      id: `gbe-${slug}-1`,
      grooveId,
      sourceSlug: slug,
      label,
      code,
      fadeTargets,
      curiosityNotes,
    },
  ];
}

function main() {
  if (!fs.existsSync(GBE_DIR)) {
    throw new Error(`Go by Example repo not found at ${GBE_DIR}. Clone mmcgrana/gobyexample first.`);
  }

  const grooves: Groove[] = GROOVE_CONFIGS.map((cfg) => {
    const snippets: Snippet[] = [];
    for (const slug of cfg.slugs) {
      snippets.push(...parseExampleFile(cfg.id, slug));
    }
    return {
      id: cfg.id,
      title: cfg.title,
      subtitle: cfg.subtitle,
      snippets,
    };
  });

  fs.mkdirSync(path.dirname(OUT_FILE), { recursive: true });
  fs.writeFileSync(OUT_FILE, JSON.stringify(grooves, null, 2) + '\n', 'utf-8');

  const totalSnippets = grooves.reduce((sum, g) => sum + g.snippets.length, 0);
  console.log(`Generated ${grooves.length} grooves with ${totalSnippets} complete runnable snippets -> ${OUT_FILE}`);
  for (const g of grooves) {
    console.log(`  - ${g.id} (${g.title}): ${g.snippets.length} snippets`);
  }
}

main();
