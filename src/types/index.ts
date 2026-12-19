export type GrooveId =
  | 'basics'
  | 'collections'
  | 'functions'
  | 'types'
  | 'errors'
  | 'concurrency'
  | 'workers'
  | 'stdlib';

export type ThemeId = 'tokyo-night' | 'catppuccin' | 'gruvbox';

export interface CuriosityNote {
  id: string;
  /** Exact substring in `code` to attach the dotted underline to */
  match: string;
  /** Which occurrence of `match` if it appears multiple times (0-indexed, default 0) */
  occurrence?: number;
  title: string;
  /** Strictly <= 2 sentences */
  explanation: string;
  /** Optional 1-line contrast against Java/JS/Python habits */
  contrast?: string;
}

export interface Snippet {
  id: string;
  grooveId: GrooveId;
  /** Original Go by Example slug, e.g. "channel-buffering" */
  sourceSlug: string;
  /** Short 2-6 word label, e.g. "Channel Buffering" or "Select · Part 1/2" */
  label: string;
  /** Clean, gofmt-formatted Go code, 4-12 lines, max 80 chars/line, \n newlines */
  code: string;
  /** Exact substrings eligible for Ghost-Fade in this snippet */
  fadeTargets: string[];
  /** 1-2 pull-based curiosity explanations */
  curiosityNotes: CuriosityNote[];
}

export interface Groove {
  id: GrooveId;
  title: string;
  subtitle: string;
  snippets: Snippet[];
}

/** Pre-tokenized character cell for Paint-the-Code rendering */
export interface CharToken {
  index: number;
  char: string;
  line: number;
  col: number;
  /** Hex color from syntax highlighter when typed */
  color: string;
  /** True if this char is leading indentation skipped automatically on Enter */
  isAutoIndent: boolean;
  /** If part of a fadeTarget, the normalized idiom key (e.g., "defer", "make-chan") */
  fadeKey?: string;
  /** Contiguous range key for a fadeTarget occurrence so hesitation reveal acts on the whole token */
  fadeRangeId?: string;
  /** If part of a CuriosityNote, its note ID */
  curiosityNoteId?: string;
}

export interface UserPreferences {
  soundEnabled: boolean;
  ghostFadeEnabled: boolean;
  strictMode: boolean;
  theme: ThemeId;
}

export interface IdiomExposure {
  /** Number of times the user has successfully typed this fadeKey */
  reps: number;
  /** Timestamp of last exposure */
  lastSeenAt: number;
}

export interface PersistedState {
  preferences: UserPreferences;
  completedSnippetIds: string[];
  /** Map of fadeKey -> exposure stats for Ghost-Fade persistence */
  idiomExposure: Record<string, IdiomExposure>;
  lastGrooveId: GrooveId;
  onboardingCompleted: boolean;
}

export interface FadeRange {
  rangeId: string;
  fadeKey: string;
  startIndex: number;
  endIndex: number;
}

export interface CuriosityRange {
  noteId: string;
  startIndex: number;
  endIndex: number;
}

export interface TokenizedSnippet {
  tokens: CharToken[];
  lines: CharToken[][];
  fadeRanges: FadeRange[];
  curiosityRanges: CuriosityRange[];
}
