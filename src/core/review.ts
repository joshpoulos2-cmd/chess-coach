import { Chess } from 'chess.js';
import { posKey, replay, sanOf, uciOf } from './chess';
import { mateCp, type Analysis, type Engine } from './engine';
import { explain } from './explain';
import type { Color, Evaluation, GameReview, MoveClass, ReviewedMove } from './types';

export const winPercent = (cp: number) => 50 + 50 * (2 / (1 + Math.exp(-0.00368208 * cp)) - 1);
export const moveAccuracy = (drop: number) =>
  Math.min(100, Math.max(0, 103.1668 * Math.exp(-0.04354 * Math.max(0, drop)) - 3.1669));

export function classify(drop: number, book: boolean): MoveClass {
  if (book && drop <= 10) return 'book';
  if (drop <= 2) return 'best';
  if (drop <= 5) return 'good';
  if (drop <= 10) return 'inaccuracy';
  return drop <= 20 ? 'mistake' : 'blunder';
}

/** Win% lost by the side that moved. */
export function winDrop(before: Evaluation, after: Evaluation, mover: 'w' | 'b'): number {
  const sign = mover === 'w' ? 1 : -1;
  return Math.max(0, winPercent(before.cp * sign) - winPercent(after.cp * sign));
}

/** Finished positions never go to the engine. */
export function terminalEval(fen: string): Evaluation | null {
  const c = new Chess(fen);
  if (c.isCheckmate()) return { cp: c.turn() === 'w' ? -mateCp(1) : mateCp(1), mate: 0 };
  if (c.isStalemate() || c.isInsufficientMaterial()) return { cp: 0, mate: null };
  return null;
}

export const reviewMovetime = (positions: number) => Math.round(Math.min(500, Math.max(80, 34_000 / positions)));

export function buildReview(
  startFen: string, moves: string[], positions: Analysis[], isBook: (key: string) => boolean,
): GameReview {
  const { fens, sans } = replay(startFen, moves);
  // Book runs up to the last early position with a known opening name.
  let bookUntil = 0;
  for (let i = 1; i < Math.min(fens.length, 31); i++) if (isBook(posKey(fens[i]!))) bookUntil = i;

  const out: ReviewedMove[] = sans.map((san, i) => {
    const fen = fens[i]!;
    const before = positions[i]!;
    const after = positions[i + 1]!;
    const uci = moves[i]!;
    const mover = fen.split(' ')[1] as 'w' | 'b';
    const drop = uci === before.best ? 0 : winDrop(before, after, mover);
    const cls = classify(drop, i < bookUntil);
    const bestPv = before.lines[0]?.pv ?? [before.best];
    let note = '';
    if (cls === 'book') note = `${san} is a known opening move.`;
    else if (cls === 'best') note = uci === before.best ? `${san} is the best move.` : `${san} is excellent.`;
    else if (cls === 'good') note = `${san} is fine. ${sanOf(fen, before.best)} was slightly better.`;
    else note = explain({ fen, played: uci, before, after, bestPv, replyPv: after.lines[0]?.pv ?? [] }).text;
    return { san, uci, best: before.best, bestSan: before.best ? sanOf(fen, before.best) : '', cls, drop, accuracy: moveAccuracy(drop), note };
  });

  const average = (side: 'w' | 'b') => {
    const mine = out.filter((_, i) => fens[i]!.split(' ')[1] === side);
    return mine.length ? Math.round(mine.reduce((s, m) => s + m.accuracy, 0) / mine.length) : 100;
  };
  return { evals: positions.map(({ cp, mate }) => ({ cp, mate })), moves: out, accuracy: { white: average('w'), black: average('b') } };
}

export async function analyseGame(
  engine: Engine, startFen: string, moves: string[], isBook: (key: string) => boolean,
  onProgress: (done: number, total: number) => void, signal: AbortSignal,
): Promise<GameReview> {
  const { fens } = replay(startFen, moves);
  const movetime = reviewMovetime(fens.length);
  const positions: Analysis[] = [];
  for (const [i, fen] of fens.entries()) {
    if (signal.aborted) throw new DOMException('Cancelled', 'AbortError');
    const end = terminalEval(fen);
    positions.push(end ? { ...end, best: '', lines: [] } : await engine.analyse(fen, { movetime, signal }));
    onProgress(i + 1, fens.length);
  }
  return buildReview(startFen, moves.slice(0, fens.length - 1), positions, isBook);
}

/** Indices of the user's biggest mistakes, worst first. */
export function biggestMistakes(review: GameReview, startFen: string, user: Color, max = 3): number[] {
  const first = startFen.split(' ')[1] === 'w' ? 'white' : 'black';
  return review.moves
    .map((m, i) => ({ m, i }))
    .filter(({ m, i }) => (i % 2 === 0 ? first : first === 'white' ? 'black' : 'white') === user
      && (m.cls === 'mistake' || m.cls === 'blunder'))
    .sort((a, b) => b.m.drop - a.m.drop)
    .slice(0, max)
    .map((x) => x.i);
}

/** Every move within 40 centipawns of the best one. */
export async function acceptedMoves(engine: Engine, fen: string, signal?: AbortSignal): Promise<string[]> {
  const a = await engine.analyse(fen, { movetime: 700, multipv: 8, signal });
  const sign = fen.split(' ')[1] === 'w' ? 1 : -1;
  const top = Math.max(...a.lines.map((l) => l.cp * sign));
  const ok = a.lines.filter((l) => top - l.cp * sign <= 40).map((l) => l.pv[0]!);
  const legal = new Set(new Chess(fen).moves({ verbose: true }).map(uciOf));
  return ok.filter((u) => legal.has(u));
}
