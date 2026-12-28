import type { ProblemKind } from './explain';
import type { Together } from './local';
import type { TextSize } from './textSize';

export type Color = 'white' | 'black';
export type Experience = 'new' | 'rules' | 'casual' | 'club';

export interface Puzzle { id: string; fen: string; moves: string[]; rating: number; themes: string[] }

export interface ThemeStat { elo: number; n: number; ok: number }

export interface Settings {
  minutes: 10 | 20 | 30;
  board: 'wood' | 'moss' | 'walnut' | 'slate' | 'sand' | 'ocean' | 'plum' | 'graphite' | 'cherry';
  pieces: 'wood' | 'cburnett';
  /** Set once the wood look became the default, so a later choice of the old one sticks. */
  look?: 2;
  /** Chosen opponent id; empty for the plain Coach. */
  bot: string;
  sound: boolean;
  haptics: boolean;
  coords: boolean;
  theme: 'dark' | 'light' | 'system';
  coach: boolean | null; // null = automatic (on under 1200)
  /** Last chosen time control, "180+2" or "none". */
  time: string;
  /** What the big Play button starts, and the colour and free strength chosen. */
  lastPlay?: 'bot' | 'coach' | 'friend';
  playColour?: Color | 'random';
  strength?: number;
  /** Board help in bot games (off keeps them rated) and in review and analysis. */
  aids: Aids;
  studyAids: Aids;
  /** Board help in games with the coach; see `coachAidsOf` for what absent means. */
  coachAids?: Aids;
  /** The mode last chosen for bot games. Rated and With help hide `aids` without forgetting them. */
  botMode?: 'rated' | 'help' | 'custom';
  /** Whether a move may be taken back, for each kind of game. A missing one is allowed. */
  takebacks?: { bots?: boolean; coach?: boolean; friends?: boolean };
  /** In games: a promoting pawn becomes a queen without asking. */
  autoQueen?: boolean;
  /** In games: your move waits for Confirm before it is played. */
  confirmMove?: boolean;
  /** How often the coach speaks in a coach game; 'key' when unset. */
  coachTalk?: 'every' | 'key' | 'mistakes';
  /** Coach games are rated, with the coach only stepping in after big mistakes. */
  quietCoach?: boolean;
  /** How big the words are; 'phone' follows the phone's own text size. */
  textSize?: TextSize;
  /** Speak lesson and review text with the phone's voice. */
  readAloud?: boolean;
  /** Multiple-choice questions and the speed round in lessons. Absent is off. */
  quizzes?: boolean;
  /** Bursts, counting numbers and runs. On unless false. */
  celebrate?: boolean;
  /** Bots that swear; on unless switched off. */
  swear?: boolean;
  /** What opponents say during a game, and which kinds of rant; all on unless switched off. */
  botChat?: boolean;
  facts?: boolean;
  theories?: boolean;
}

/** A rating with its uncertainty: rd is Glicko's deviation, t the last rated game. */
export interface Rated { elo: number; n: number; rd?: number; t?: number }
export type ImportSource = 'chesscom' | 'lichess';
export interface Account { name: string; check: boolean; /** Last successful fetch. */ last: number; /** Newest game seen. */ seen: number }
/** Milliseconds. `from` is the ply the sitting began at; `used` is banked time on the turn at `ply`. */
export interface Clock { base: number; inc: number; white: number; black: number; from: number; used?: number; ply?: number }

export interface DayStat { sec: number; puzzles: number; reviews: number; lessons: number; lines: number; games: number }

/** 'test' and 'match' are a step's test and game, which fill the lesson's place in the plan. */
export type StepKind = 'review' | 'puzzles' | 'lesson' | 'endgame' | 'model' | 'opening' | 'unit' | 'game' | 'test' | 'match';

export interface EndgameStat { passed: boolean; /** Fewest moves in a pass, 0 before one. */ best: number; tries: number }
export interface ModelStat { done: boolean; found: number; asked: number }
export interface PlanStep { kind: StepKind; target: number; done: number; ref?: string; title: string; reason: string }
export interface Plan { date: string; minutes: number; steps: PlanStep[] }

export interface RoundResult { t: number; score: number; total: number; level: number }
export interface TrainerStat { level: number; best?: RoundResult; /** Newest first. */ recent: RoundResult[] }

/** Where a lesson unit's queue of questions stands. */
export interface LessonPlace {
  /** Ids of the missed bites waiting at the end, as they were added. */
  again: string[];
  index: number;
  cleared: number;
  tally: { asked: number; right: number; run: number; combo: number; ms: number; moves: number };
  /** The bite already scored, so that answering it once more does not count. */
  counted: string;
  /** Wrong tries in the bite now on the board. */
  slips: number;
  /** In a line: the answer to one of its moves has been shown, so it comes back. */
  shown?: boolean;
  /** Misses in the speed round or the setup now on the board. */
  misses: number;
  /** Speed round positions already answered. */
  sub: number;
}

/** A game or line left part way. See core/paused. */
export interface Paused {
  t: number;
  /** Where it began, so that one for a position since changed is not used. */
  fen: string;
  moves: string[];
  /** Opening trainer: no move missed so far, and whether the one on the board has been. */
  flawless?: boolean;
  missed?: boolean;
  /** An endgame whose method was opened after the first move. */
  helped?: boolean;
  /** A set of pattern puzzles asked for at a harder level. */
  harder?: boolean;
  /** Where the place is a count: steps done, how many of them were right, and how many were asked. */
  n?: number;
  found?: number;
  asked?: number;
}

/** A unit begun and not finished. See core/begun. */
export interface BegunUnit {
  t: number;
  mode: 'learn' | 'practise' | 'check';
  /** Rebuilds the same queue. */
  seed: number;
  /** Tells whether it did. */
  print: number;
  /** How many questions the unit has. */
  of: number;
  /** Keys of the questions answered, and of those missed that come back: kept across changes of content. */
  done: string[];
  missed: string[];
  at: LessonPlace;
}

export interface Profile {
  onboarded: boolean;
  created: number;
  experience: Experience;
  elo: { puzzle: number; play: number };
  count: { puzzle: number; play: number };
  themes: Record<string, ThemeStat>;
  /** Points on the puzzle path. They only go up. */
  pathPoints?: number;
  settings: Settings;
  days: Record<string, DayStat>;
  /** `again` is the step reached in going through a finished lesson once more. */
  lessons: Record<string, { step: number; done: boolean; sub?: number; again?: number }>;
  /** Lesson units under way, by the key their crowns are kept under. */
  begun?: Record<string, BegunUnit>;
  paused?: Record<string, Paused>;
  /** The steps of the ladder, by rating. */
  steps?: Record<string, import('./stepState').StepState>;
  /** The first go through a new custom set, until it is done. */
  setRun?: { set: PuzzleSet; next: number; ok: number; ms: number; spent: number; missed: string[] };
  lines: Record<string, { learned: boolean; streak: number; last?: number }>;
  repertoire: string[];
  endgames: Record<string, EndgameStat>;
  models: Record<string, ModelStat>;
  rushBest: number;
  /** The name a friend sees. */
  friendName?: string;
  /** Two players on one phone: what the setup remembers, and their scores. */
  together?: Together;
  /** Best scores of the other practice modes, keyed "rush5", "streak", "coords-white". */
  best?: Record<string, number>;
  /** Opening path units: crowns 1 to 3 and when last played. */
  units?: Record<string, { c: number; t: number }>;
  /** What the unhinged bots have said: see core/banter.ts. */
  banter?: import('./banter').Memory;
  /** Results against each named opponent. */
  botRecord?: Record<string, { w: number; d: number; l: number }>;
  /** Daily puzzles tried, by date, so that a date keeps its puzzle. */
  dailies?: Record<string, DailyRecord>;
  /** How opening practice runs. */
  openingDrill?: { weak: boolean; timed: boolean };
  /** Time of the daily calendar reminder last made, "18:00". */
  reminder?: string;
  /** Today's puzzle, fixed once shown. */
  daily?: { date: string; puzzle: Puzzle; done?: boolean };
  plan: Plan | null;
  pending: Puzzle | null;
  /** Clean solves in a row on the puzzle path, and puzzles already paid for. */
  pathRun?: number;
  pathAwarded?: string[];
  /** Tabs whose first-visit sentence has been closed. */
  tips?: string[];
  /** Themes whose lesson has been shown. */
  seenThemes?: string[];
  /** Saved custom puzzle sets. */
  sets?: PuzzleSet[];
  /** Puzzle difficulty (rating offset) and which side to play. */
  puzzlePrefs?: { difficulty: -300 | 0 | 200; side: 'any' | 'white' | 'black' };
  lastBackup: number;
  /** When progress was last written to the phone. */
  savedAt?: number;
  installDismissed: boolean;
  /** Roadmap stage placement put the user in (1-5). Set once. */
  roadmapStart?: number;
  /** Practice trainers, keyed by trainer id. */
  trainers?: Record<string, TrainerStat>;
  /** How far the coach's strength has drifted from your rating, in steps of 100, and the run of results. */
  coachRun?: { step: number; run: number };
  /** Deviation and last rated game of elo.play. */
  rd?: number;
  ratedAt?: number;
  /** Deviation and last rated puzzle of elo.puzzle. */
  puzzleRd?: number;
  puzzleAt?: number;
  /** Set once the one-time changes to older ratings have been made. */
  ratingsVersion?: number;
  /** Public ratings from chess.com or Lichess, fetched by username. */
  real?: RealRating;
  /** True until you have read that the bots were made as strong as their numbers. */
  botsNote?: boolean;
  /** True until the one offer to start every rating again has been answered. */
  offerReset?: boolean;
  /** Each time you set your ratings yourself, with what they were before. */
  resets?: Reset[];
  /** Monday of the last weekly report that was read. */
  reportSeen?: string;
  tc?: Record<'bullet' | 'blitz' | 'rapid', Rated>;
  /** "Review all my games": on until paused or finished; done of total since it was started. */
  reviewAll?: { on: boolean; done: number; total: number };
  /** Your mistakes you have tried again, by card id: when, and whether you found a better move. */
  mistakeTries?: Record<string, { t: number; ok: boolean }>;
  /** Saved usernames for checking for new games. */
  accounts?: Partial<Record<ImportSource, Account>>;
  /** Ratings read from imported games, keyed "chesscom:rapid". */
  external?: Partial<Record<`${ImportSource}:${'bullet' | 'blitz' | 'rapid'}`, { elo: number; t: number }>>;
}

export type Speed = 'bullet' | 'blitz' | 'rapid';
export interface RealRating { source: ImportSource; name: string; at: number; ratings: Partial<Record<Speed, number>> }
export interface Reset {
  t: number; to: number; puzzle: number; play: number;
  tc?: Record<'bullet' | 'blitz' | 'rapid', Rated>;
  themes: Record<string, { elo: number; n: number }>;
}
export interface DailyRecord { id: string; rating: number; solved: boolean }

export interface SetPass { t: number; ms: number; ok: number }
/** A custom set, with its puzzles kept so that it repeats exactly. `theme` is '' for mixed. */
export interface PuzzleSet { id: string; theme: string; puzzles: Puzzle[]; passes: SetPass[];
  /** A timed pass left part way. `spent` is the time already on the puzzle it stopped at. */
  going?: { next: number; ok: number; ms: number; spent: number; missed: string[] };
}

export type PuzzleMode = 'train' | 'theme' | 'rush' | 'review' | 'drill' | 'placement' | 'streak' | 'daily' | 'set' | 'test';

export type LogEntry =
  | { id: string; t: number; k: 'puzzle'; pid: string; rating: number; themes: string[]; ok: boolean; ms: number; mode: PuzzleMode; elo: number }
  | { id: string; t: number; k: 'play'; elo: number; opp: number; score: number; tc?: 'bullet' | 'blitz' | 'rapid' };

export interface FsrsState {
  due: number; stability: number; difficulty: number; elapsed_days: number; scheduled_days: number;
  learning_steps: number; reps: number; lapses: number; state: number; last_review?: number;
}

export type CardData =
  | { kind: 'puzzle'; puzzle: Puzzle }
  | { kind: 'mistake'; fen: string; accept: string[]; best: string; note: string; gameId: string; /** 'model' when gameId names a model game. */ source?: 'model' }
  | { kind: 'endgame'; endgameId: string }
  | { kind: 'pattern'; patternId: string }
  | { kind: 'opening'; openingId: string; fen: string; accept: string[]; comment: string; main: string; /** The question, for positions from a track. */ ask?: string };

export interface Card { id: string; created: number; fsrs: FsrsState; data: CardData }

export interface Evaluation { cp: number; mate: number | null }

export type MoveClass = 'book' | 'best' | 'good' | 'inaccuracy' | 'mistake' | 'blunder' | 'brilliant' | 'great' | 'excellent' | 'miss';
export interface Aids { bar: boolean; suggest: boolean; threats: boolean; feedback: boolean }

export interface ReviewedMove {
  san: string; uci: string; best: string; bestSan: string; cls: MoveClass;
  drop: number; accuracy: number; note: string;
  /** What went wrong, for mistakes. Older reviews only have the note. */
  kind?: ProblemKind;
}

export interface GameReview {
  evals: Evaluation[]; // one per position, white relative
  moves: ReviewedMove[];
  accuracy: { white: number; black: number };
  /** Made by the slower pass. */
  deep?: boolean;
  /** Moves of the game that were taken back, looked at too. */
  tries?: Tried[];
}

/** A move that was taken back: where it was played, how that stood for White, and what it gave away. */
export interface Tried { fen: string; uci: string; cp: number; drop: number }

export type Result = '1-0' | '0-1' | '1/2-1/2' | '*';

export interface Game {
  id: string;
  t: number;
  source: 'bot' | 'friend' | 'local' | 'chesscom' | 'lichess' | 'pgn';
  white: string;
  black: string;
  result: Result;
  userColor: Color;
  /** A game on one phone that you say you played in, as userColor. */
  mine?: boolean;
  startFen: string;
  moves: string[]; // UCI
  botElo?: number;
  bot?: string;
  /** Started from the opening path, against an opponent that keeps to it. */
  book?: string;
  rated?: boolean;
  opening?: string;
  /** Imported games: your rating there and the clock category. */
  userElo?: number;
  category?: 'bullet' | 'blitz' | 'rapid';
  /** "180+2", when the game had a clock. */
  control?: string;
  /** Arrived by itself and not reviewed yet. */
  fresh?: boolean;
  review?: GameReview;
  /** The mover's clock in seconds after each move, when known. */
  clocks?: number[];
  /** Imported games: the other player's rating there. */
  oppElo?: number;
  /** Your rating here when the game ended, and how unsure it was. */
  myElo?: number;
  myRd?: number;
  /** Moves you took back, in the order you played them. */
  tries?: { fen: string; uci: string }[];
  /** Positions in which the app showed you the move. */
  helped?: string[];
}

export interface CurrentGame {
  id: string;
  startedAt: number;
  userColor: Color;
  botElo: number;
  bot?: string;
  /** The opening the opponent keeps to (Play it on the path). */
  book?: string;
  coach: boolean;
  rated: boolean;
  startFen: string;
  moves: string[];
  clock?: Clock;
  /** The mover's clock in seconds after each move. */
  times?: number[];
  /** Pieces are hidden; you hold to peek. */
  blind?: boolean;
  /** Moves already on the board when the game began, from a repertoire line. */
  from?: number;
  /** A game with the coach: unrated, with everything on. */
  lesson?: boolean;
  /** Started as the game of this step of the ladder. */
  step?: number;
  /** What went wrong so far, for the one lesson at the end. */
  causes?: string[];
  /** As in a finished game. */
  tries?: Game['tries'];
  helped?: string[];
}

import type { Study } from './study';

export interface AppData {
  studies?: Record<string, Study>;
  profile: Profile;
  log: LogEntry[];
  cards: Record<string, Card>;
  games: Record<string, Game>;
  current: CurrentGame | null;
}
