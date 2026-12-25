// Every mistake and blunder of yours in reviewed games, as positions to solve again.
import { Chess } from 'chess.js';
import { captureGain, replay, START_FEN, tryMove } from './chess';
import { isError, phaseOf, type Phase } from './classify';
import type { Category } from './clock';
import { causeOf, openingFamily } from './facts';
import { clockOf } from './library';
import { newCard, Rating, review } from './srs';
import { dayKey } from './stats';
import type { Tx } from './store';
import type { Game, MoveClass } from './types';

/** Yours: not someone else's game pasted in to look at. */
export const isMine = (g: Game) => (g.source !== 'pgn' && g.source !== 'local') || !!g.mine;

export type Kind = 'hung' | 'tactic' | 'mate' | 'allowed' | 'trade' | 'other';
export const KIND_NAME: Record<Kind, string> = {
  hung: 'Hung a piece', tactic: 'Missed a tactic', mate: 'Missed mate', allowed: 'Allowed mate', trade: 'Bad trade', other: 'Something else',
};

export interface Mistake {
  /** Also the id of its review card. */
  id: string;
  gameId: string;
  t: number;
  ply: number;
  fen: string;
  color: Game['userColor'];
  played: string;
  playedSan: string;
  best: string;
  bestSan: string;
  cls: MoveClass;
  drop: number;
  note: string;
  phase: Phase;
  opening: string | null;
  speed: Category;
  kind: Kind;
  /** A puzzle theme, only where the board shows the pattern. */
  theme: string | null;
}

function mateTheme(note: string): string | null {
  const n = Number(/mate in (\d+)/.exec(note)?.[1] ?? 0);
  return n >= 1 && n <= 3 ? `mateIn${n}` : null;
}

export function sortKind(
  fen: string, move: { uci: string; san: string; best: string; note: string }, cause: ReturnType<typeof causeOf>,
): { kind: Kind; theme: string | null } {
  if (cause === 'missedMate') return { kind: 'mate', theme: mateTheme(move.note) };
  if (cause === 'allowedMate') return { kind: 'allowed', theme: mateTheme(move.note) };
  if (cause === 'fork' || cause === 'pin' || cause === 'skewer') return { kind: 'tactic', theme: cause };
  if (cause === 'capture') {
    // A loose piece only if nothing could take back on that square.
    const board = new Chess(fen);
    const best = tryMove(board, move.best);
    const loose = !!best?.captured && captureGain(new Chess(fen), best) >= 1 && board.attackers(best.to, board.turn()).length === 0;
    return { kind: 'tactic', theme: loose ? 'hangingPiece' : null };
  }
  if (cause === 'hung') {
    if (move.san.includes('x')) return { kind: 'trade', theme: null };
    const what = /Your (\w+) on [a-h][1-8]/.exec(move.note)?.[1];
    if (what && what !== 'pawn') return { kind: 'hung', theme: 'hangingPiece' };
  }
  return { kind: 'other', theme: null };
}

// A saved game is a new object whenever it changes, so the object is the key.
const cache = new WeakMap<Game, Mistake[]>();

export function mistakesIn(g: Game): Mistake[] {
  let found = cache.get(g);
  if (found) return found;
  found = [];
  const r = g.review;
  if (r && isMine(g)) {
    const me = g.userColor[0]!;
    const { fens } = replay(g.startFen, g.moves);
    const sign = me === 'w' ? 1 : -1;
    for (const [i, m] of r.moves.entries()) {
      const fen = fens[i];
      if (!fen || !isError(m.cls) || fen.split(' ')[1] !== me || !m.best || m.best === m.uci) continue;
      const phase = phaseOf(fen);
      const cause = causeOf(m, () => fen, { before: (r.evals[i]?.mate ?? 0) * sign, after: (r.evals[i + 1]?.mate ?? 0) * sign }, phase);
      found.push({
        id: `m:${g.id}:${i}`, gameId: g.id, t: g.t, ply: i, fen, color: g.userColor,
        played: m.uci, playedSan: m.san, best: m.best, bestSan: m.bestSan, cls: m.cls, drop: m.drop, note: m.note, phase,
        opening: g.opening && g.startFen === START_FEN ? openingFamily(g.opening) : null,
        speed: clockOf(g), ...sortKind(fen, m, cause),
      });
    }
  }
  cache.set(g, found);
  return found;
}

export interface MistakeFilters {
  phase: 'all' | Phase;
  opening: string;
  speed: 'all' | Category;
  kind: 'all' | Kind;
}
export const ALL_MISTAKES: MistakeFilters = { phase: 'all', opening: 'all', speed: 'all', kind: 'all' };

/** Newest games first. */
export const collectMistakes = (games: Record<string, Game>) =>
  Object.values(games).sort((a, b) => b.t - a.t).flatMap(mistakesIn);

export const filterMistakes = (list: Mistake[], f: MistakeFilters) => list.filter((m) =>
  (f.phase === 'all' || m.phase === f.phase) && (f.opening === 'all' || m.opening === f.opening)
  && (f.speed === 'all' || m.speed === f.speed) && (f.kind === 'all' || m.kind === f.kind));

/** A round: ones never tried first, then ones you missed, then the ones you found, longest ago first. */
export function inOrder(list: Mistake[], tries: Record<string, { t: number; ok: boolean }> = {}) {
  const rank = (m: Mistake) => (!tries[m.id] ? 0 : tries[m.id]!.ok ? 2 : 1);
  return [...list].sort((a, b) => rank(a) - rank(b) || (tries[a.id]?.t ?? 0) - (tries[b.id]?.t ?? 0));
}

export const NEW_A_DAY = 10;
export const addedToday = (cards: Record<string, { id: string; created: number }>, now = Date.now()) =>
  Object.values(cards).filter((c) => c.id.startsWith('m:') && dayKey(c.created) === dayKey(now)).length;

export type Filed = 'added' | 'already' | 'full' | 'none';

/** Notes a go at a mistake. A missed one joins spaced review, at most ten new a day. */
export function recordMistake(tx: Tx, m: Mistake, ok: boolean, accept: string[], now = Date.now()): Filed {
  tx.profile.mistakeTries = { ...tx.profile.mistakeTries, [m.id]: { t: now, ok } };
  if (ok) return 'none';
  if (tx.data.cards[m.id]) return 'already';
  if (addedToday(tx.data.cards, now) >= NEW_A_DAY) return 'full';
  if (!accept.length) return 'none';
  tx.card(review(newCard(m.id, { kind: 'mistake', fen: m.fen, accept, best: accept[0]!, note: m.note, gameId: m.gameId }, now), Rating.Again, now));
  return 'added';
}
