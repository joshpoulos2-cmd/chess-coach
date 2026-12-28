import { Chess } from 'chess.js';
import { posKey, replay, sanOf, tryMove, uciOf } from './chess';
import { isError, judge, praise, winDrop, winPercent } from './classify';
import { mateCp, type Analysis, type Engine } from './engine';
import { heard, why as reasons, type Generic } from './coach';
import { explain } from './explain';
import type { Color, Evaluation, Game, GameReview, ReviewedMove, Tried } from './types';

export { winDrop, winPercent };
export const moveAccuracy = (drop: number) =>
  Math.min(100, Math.max(0, 103.1668 * Math.exp(-0.04354 * Math.max(0, drop)) - 3.1669));

/** A run of moves. Halfway to the harmonic mean, so that blunders are not drowned by easy moves. */
export function overallAccuracy(moves: number[]): number {
  if (!moves.length) return 100;
  const mean = moves.reduce((s, a) => s + a, 0) / moves.length;
  const harmonic = moves.length / moves.reduce((s, a) => s + 1 / Math.max(10, a), 0);
  return Math.round((mean + harmonic) / 2);
}

/** Finished positions never go to the engine. */
export function terminalEval(fen: string): Evaluation | null {
  const c = new Chess(fen);
  if (c.isCheckmate()) return { cp: c.turn() === 'w' ? -mateCp(1) : mateCp(1), mate: 0 };
  if (c.isStalemate() || c.isInsufficientMaterial()) return { cp: 0, mate: null };
  return null;
}

/** Every position of these moves had the same side all but won: how well they were played says little. */
export function decided(evals: Evaluation[], plies: number[]): boolean {
  const seen = plies.flatMap((i) => [evals[i]!, evals[i + 1]!]).map((e) => winPercent(e.cp));
  return !!seen.length && (seen.every((w) => w >= 90) || seen.every((w) => w <= 10));
}

export const reviewMovetime = (positions: number) => Math.round(Math.min(500, Math.max(80, 34_000 / positions)));

export function buildReview(
  startFen: string, moves: string[], positions: Analysis[], isBook: (key: string) => boolean,
): GameReview {
  const { fens, sans } = replay(startFen, moves);
  // Book runs up to the last early position with a known opening name.
  let bookUntil = 0;
  for (let i = 1; i < Math.min(fens.length, 31); i++) if (isBook(posKey(fens[i]!))) bookUntil = i;

  const out: ReviewedMove[] = [];
  const told = { w: new Set<Generic>(), b: new Set<Generic>() };
  for (const [i, san] of sans.entries()) {
    const fen = fens[i]!;
    const before = positions[i]!;
    const after = positions[i + 1]!;
    const uci = moves[i]!;
    const last = out[i - 1];
    const { cls, drop } = judge({
      fen, uci, before, after, book: i < bookUntil,
      prev: last && { uci: last.uci, captured: last.san.includes('x'), drop: last.drop },
    });
    const bestPv = before.lines[0]?.pv ?? [before.best];
    // Worked out for every mistake while the engine lines are at hand; Insights counts them.
    const why = isError(cls) || cls === 'inaccuracy'
      ? explain({ fen, played: uci, before, after, bestPv, replyPv: after.lines[0]?.pv ?? [] }) : null;
    const note = cls === 'good' && before.best ? `${san} is fine. ${sanOf(fen, before.best)} was slightly better.`
      : cls === 'inaccuracy' || cls === 'mistake' || cls === 'blunder'
        ? why!.text
        : praise(cls, san, fen, before.best) || reasons(cls, before, fen, uci, told[fen.split(' ')[1] as 'w']);
    heard(note, told[fen.split(' ')[1] as 'w']);
    out.push({ san, uci, best: before.best, bestSan: before.best ? sanOf(fen, before.best) : '', cls, drop, accuracy: moveAccuracy(drop), note, ...(why ? { kind: why.kind } : {}) });
  }

  const average = (side: 'w' | 'b') => {
    const mine = out.filter((_, i) => fens[i]!.split(' ')[1] === side);
    return overallAccuracy(mine.map((m) => m.accuracy));
  };
  return { evals: positions.map(({ cp, mate }) => ({ cp, mate })), moves: out, accuracy: { white: average('w'), black: average('b') } };
}

/** Moves taken back that are looked at: enough for any real game. */
const MOST_TRIES = 20;

export async function analyseGame(
  engine: Engine, startFen: string, moves: string[], isBook: (key: string) => boolean,
  onProgress: (done: number, total: number) => void, signal: AbortSignal,
  { deepMs, background, tries = [] }: { deepMs?: number; background?: boolean; tries?: Game['tries'] } = {},
): Promise<GameReview> {
  const { fens } = replay(startFen, moves);
  const movetime = deepMs ?? reviewMovetime(fens.length);
  const positions: Analysis[] = [];
  const taken = tries.slice(0, MOST_TRIES), total = fens.length + taken.length;
  const look = async (fen: string): Promise<Analysis> => {
    if (signal.aborted) throw new DOMException('Cancelled', 'AbortError');
    const end = terminalEval(fen);
    return end ? { ...end, best: '', lines: [] } : engine.analyse(fen, { movetime, multipv: 2, signal, background });
  };
  for (const [i, fen] of fens.entries()) {
    positions.push(await look(fen));
    onProgress(i + 1, total);
  }
  const tried: Tried[] = [];
  for (const [n, t] of taken.entries()) {
    const at = fens.indexOf(t.fen);
    const before = at >= 0 ? positions[at]! : await look(t.fen);
    const next = new Chess(t.fen);
    if (tryMove(next, t.uci)) {
      const drop = t.uci === before.best ? 0 : winDrop(before, await look(next.fen()), t.fen.split(' ')[1] as 'w' | 'b');
      tried.push({ fen: t.fen, uci: t.uci, cp: before.cp, drop });
    }
    onProgress(fens.length + n + 1, total);
  }
  const review = buildReview(startFen, moves.slice(0, fens.length - 1), positions, isBook);
  return { ...review, ...(tried.length ? { tries: tried } : {}), ...(deepMs ? { deep: true } : {}) };
}

/** Indices of the user's biggest mistakes, worst first. */
export function biggestMistakes(review: GameReview, startFen: string, user: Color, max = 3): number[] {
  const first = startFen.split(' ')[1] === 'w' ? 'white' : 'black';
  return review.moves
    .map((m, i) => ({ m, i }))
    .filter(({ m, i }) => (i % 2 === 0 ? first : first === 'white' ? 'black' : 'white') === user
      && isError(m.cls))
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
