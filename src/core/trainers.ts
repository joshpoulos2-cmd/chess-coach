import type { Store } from './store';
import type { TrainerStat } from './types';

export type TrainerId =
  | 'safe' | 'checks' | 'count' | 'convert' | 'defend' | 'visualise' | 'evaluate' | 'quick' | 'clock'
  | 'memory' | 'knight' | 'squares' | 'naming' | 'read';

export interface TrainerDef { id: TrainerId; group: string; title: string; sub: string; max: number; /** What a level changes, shown before a round. */ levels: string[] }

/** In order of value to an improving player; the hub lists them like this. */
export const TRAINERS: TrainerDef[] = [
  { id: 'safe', group: 'At the board', title: 'Is it safe?', sub: 'Spot the blunder before you make it', max: 4,
    levels: ['One move: direct captures and mates', 'One move, with forks and other tricks', 'Pick the safe move of two', 'Pick the safe move of three'] },
  { id: 'checks', group: 'At the board', title: 'Checks, captures, threats', sub: 'Find every forcing move', max: 4,
    levels: ['Checks only', 'Checks and captures', 'Checks, captures and threats', 'Your opponent\'s checks, captures and threats'] },
  { id: 'count', group: 'At the board', title: 'Count the attackers', sub: 'Who wins the fight for a square', max: 3,
    levels: ['Quiet squares', 'Busier squares', 'Count, then say whether the capture wins'] },
  { id: 'convert', group: 'Play it out', title: 'Finish a won game', sub: 'Turn an advantage into a win', max: 5,
    levels: ['Big lead, gentle opponent', 'Big lead, stronger opponent', 'Clear lead', 'Smaller lead, strong opponent', 'Smaller lead, full strength'] },
  { id: 'defend', group: 'Play it out', title: 'Defend a worse game', sub: 'Stop it getting worse', max: 5,
    levels: ['Slightly worse, gentle opponent', 'Worse, gentle opponent', 'Worse, stronger opponent', 'Much worse, strong opponent', 'Much worse, full strength'] },
  { id: 'visualise', group: 'Calculation', title: 'See the line', sub: 'Follow moves without moving the pieces', max: 4,
    levels: ['1 move ahead', '3 moves ahead', '5 moves ahead', '7 moves ahead'] },
  { id: 'evaluate', group: 'Judgement', title: 'Who is better?', sub: 'Guess the evaluation of real positions', max: 3,
    levels: ['Three answers', 'Five answers', 'Seven answers'] },
  { id: 'quick', group: 'Judgement', title: 'Best move on the clock', sub: 'One position, a few seconds', max: 5,
    levels: ['30 seconds each', '20 seconds each', '15 seconds each', '10 seconds each', '7 seconds each'] },
  { id: 'clock', group: 'Judgement', title: 'Use your clock', sub: 'Spend time where it matters', max: 5,
    levels: ['6 positions in 5 minutes', '6 positions in 4 minutes', '6 positions in 3 and a half minutes', '6 positions in 3 minutes', '6 positions in 2 and a half minutes'] },
  { id: 'memory', group: 'Board vision', title: 'Hidden pieces', sub: 'Look, then set the position up again', max: 8,
    levels: ['3 pieces', '4 pieces', '5 pieces', '6 pieces', '7 pieces', '8 pieces', '10 pieces', '12 pieces'] },
  { id: 'knight', group: 'Board vision', title: 'Knight routes', sub: 'The shortest way there', max: 4,
    levels: ['Up to 2 jumps', '3 jumps', '3 or 4 jumps, avoiding guarded squares', '4 jumps or more, avoiding guarded squares'] },
  { id: 'squares', group: 'Board vision', title: 'Square colours', sub: 'Know the board without looking', max: 4,
    levels: ['Light or dark', 'Light or dark, against the clock', 'Same colour or not', 'Same diagonal or not'] },
  { id: 'naming', group: 'Notation', title: 'Name the square', sub: 'See a square, say its name', max: 4,
    levels: ['White side, pick from four', 'Black side, pick from four', 'White side, file and rank', 'Black side, file and rank'] },
  { id: 'read', group: 'Notation', title: 'Read the move', sub: 'From writing to the board and back', max: 4,
    levels: ['Play the written move', 'Name the move you see', 'Both, with captures, checks and castling', 'Both, harder, from either side'] },
];

export const trainerDef = (id: string) => TRAINERS.find((t) => t.id === id);

/**
 * -3 to 3: winning for Black, clearly better, slightly better, about equal, and the same for White.
 * The position file (scripts/build-evals.mjs) leaves gaps around each boundary.
 */
export function evalBand(cp: number): number {
  const a = Math.abs(cp);
  return Math.sign(cp) * (a <= 60 ? 0 : a <= 195 ? 1 : a <= 440 ? 2 : 3) || 0;
}

export type HoldoutMode = 'convert' | 'defend';
/** Your moves in one play-out round. */
export const HOLDOUT_MOVES = 10;

/**
 * Where a play-out stands after your move. Values are centipawns from your side.
 * Finishing: the lead must not fall below half (or +3), and must still be there at the end.
 * Defending: you may not slip more than two pawns at once, nor end more than one pawn worse.
 */
export function holdoutVerdict(mode: HoldoutMode, start: number, now: number, moves: number): 'on' | 'won' | 'lost' {
  const floor = mode === 'convert' ? Math.max(100, Math.min(start / 2, 300)) : start - 200;
  if (now < floor) return 'lost';
  if (moves < HOLDOUT_MOVES) return 'on';
  return now >= (mode === 'convert' ? Math.min(start, 700) - 100 : start - 100) ? 'won' : 'lost';
}

export const RECENT = 10;
export const statOf = (s: TrainerStat | undefined): TrainerStat => s ?? { level: 1, recent: [] };

/** A round passed well moves up a level, a poor one moves down. */
export const nextLevel = (level: number, share: number, max: number) =>
  Math.min(max, Math.max(1, level + (share >= 0.8 ? 1 : share < 0.5 ? -1 : 0)));

/** Higher levels count for more; a round under half right is never a best over a passed one. */
const rank = (r: { score: number; total: number; level: number }) => {
  const share = r.total ? r.score / r.total : 0;
  return (share >= 0.5 ? r.level * 10 : 0) + share;
};

export function addRound(old: TrainerStat | undefined, max: number, score: number, total: number, t = Date.now()): TrainerStat {
  const s = statOf(old);
  const round = { t, score, total, level: Math.min(s.level, max) };
  const best = !s.best || rank(round) > rank(s.best) ? round : s.best;
  return { level: nextLevel(round.level, total ? score / total : 0, max), best, recent: [round, ...s.recent].slice(0, RECENT) };
}

export function recordRound(store: Store, id: TrainerId, score: number, total: number) {
  return store.commit((tx) => {
    const p = tx.profile;
    p.trainers = { ...p.trainers, [id]: addRound(p.trainers?.[id], trainerDef(id)!.max, score, total) };
  });
}

/** Lets you choose your own level; the next round adapts from there. */
export function setLevel(store: Store, id: TrainerId, level: number) {
  return store.commit((tx) => {
    const p = tx.profile;
    p.trainers = { ...p.trainers, [id]: { ...statOf(p.trainers?.[id]), level } };
  });
}
