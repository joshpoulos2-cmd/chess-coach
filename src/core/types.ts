export type Color = 'white' | 'black';
export type Experience = 'new' | 'rules' | 'casual' | 'club';

export interface Puzzle { id: string; fen: string; moves: string[]; rating: number; themes: string[] }

export interface ThemeStat { elo: number; n: number; ok: number }

export interface Settings {
  minutes: 10 | 20 | 30;
  board: 'moss' | 'walnut' | 'slate' | 'sand';
  sound: boolean;
  haptics: boolean;
  coords: boolean;
  theme: 'dark' | 'light' | 'system';
  coach: boolean | null; // null = automatic (on under 1200)
}

export interface DayStat { sec: number; puzzles: number; reviews: number; lessons: number; lines: number; games: number }

export type StepKind = 'review' | 'puzzles' | 'lesson' | 'endgame' | 'model' | 'opening' | 'game';

export interface EndgameStat { passed: boolean; /** Fewest moves in a pass, 0 before one. */ best: number; tries: number }
export interface ModelStat { done: boolean; found: number; asked: number }
export interface PlanStep { kind: StepKind; target: number; done: number; ref?: string; title: string; reason: string }
export interface Plan { date: string; minutes: number; steps: PlanStep[] }

export interface Profile {
  onboarded: boolean;
  created: number;
  experience: Experience;
  elo: { puzzle: number; play: number };
  count: { puzzle: number; play: number };
  themes: Record<string, ThemeStat>;
  settings: Settings;
  days: Record<string, DayStat>;
  lessons: Record<string, { step: number; done: boolean; sub?: number }>;
  lines: Record<string, { learned: boolean; streak: number; last?: number }>;
  repertoire: string[];
  endgames: Record<string, EndgameStat>;
  models: Record<string, ModelStat>;
  rushBest: number;
  plan: Plan | null;
  pending: Puzzle | null;
  lastBackup: number;
  installDismissed: boolean;
  /** Roadmap stage placement put the user in (1-5). Set once. */
  roadmapStart?: number;
}

export type PuzzleMode = 'train' | 'theme' | 'rush' | 'review' | 'drill' | 'placement';

export type LogEntry =
  | { id: string; t: number; k: 'puzzle'; pid: string; rating: number; themes: string[]; ok: boolean; ms: number; mode: PuzzleMode; elo: number }
  | { id: string; t: number; k: 'play'; elo: number; opp: number; score: number };

export interface FsrsState {
  due: number; stability: number; difficulty: number; elapsed_days: number; scheduled_days: number;
  learning_steps: number; reps: number; lapses: number; state: number; last_review?: number;
}

export type CardData =
  | { kind: 'puzzle'; puzzle: Puzzle }
  | { kind: 'mistake'; fen: string; accept: string[]; best: string; note: string; gameId: string; /** 'model' when gameId names a model game. */ source?: 'model' }
  | { kind: 'endgame'; endgameId: string }
  | { kind: 'opening'; openingId: string; fen: string; accept: string[]; comment: string; main: string };

export interface Card { id: string; created: number; fsrs: FsrsState; data: CardData }

export interface Evaluation { cp: number; mate: number | null }

export type MoveClass = 'book' | 'best' | 'good' | 'inaccuracy' | 'mistake' | 'blunder';

export interface ReviewedMove {
  san: string; uci: string; best: string; bestSan: string; cls: MoveClass;
  drop: number; accuracy: number; note: string;
}

export interface GameReview {
  evals: Evaluation[]; // one per position, white relative
  moves: ReviewedMove[];
  accuracy: { white: number; black: number };
}

export type Result = '1-0' | '0-1' | '1/2-1/2' | '*';

export interface Game {
  id: string;
  t: number;
  source: 'bot' | 'chesscom' | 'lichess' | 'pgn';
  white: string;
  black: string;
  result: Result;
  userColor: Color;
  startFen: string;
  moves: string[]; // UCI
  botElo?: number;
  rated?: boolean;
  opening?: string;
  review?: GameReview;
}

export interface CurrentGame {
  id: string;
  startedAt: number;
  userColor: Color;
  botElo: number;
  coach: boolean;
  rated: boolean;
  startFen: string;
  moves: string[];
}

export interface AppData {
  profile: Profile;
  log: LogEntry[];
  cards: Record<string, Card>;
  games: Record<string, Game>;
  current: CurrentGame | null;
}
