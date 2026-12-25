// Turns a track unit into the bite queue the player runs.
import { Chess } from 'chess.js';
import type { Bite, LineStep } from './bites';
import { tryMove } from './chess';
import type { Placed, TrackBite } from './tracks';

const moveFrom = (fen: string, uci: string) => {
  const m = tryMove(new Chess(fen), uci);
  if (!m) throw new Error(`Illegal move ${uci} in ${fen}`);
  return m;
};

/** Throws when the position or a move in it is not legal. */
export function toBite(raw: TrackBite, id: string): Bite {
  new Chess(raw.fen);
  switch (raw.k) {
    case 'show':
      return { id, k: 'show', fen: raw.fen, text: raw.text, arrows: raw.arrows ?? [], marks: raw.marks ?? [] };
    case 'line': {
      const chess = new Chess(raw.fen);
      const moves: LineStep[] = [];
      for (const step of raw.moves) {
        const fen = chess.fen();
        const uci = step.u ?? step.r!;
        const m = tryMove(chess, uci);
        const own = moves.at(-1);
        if (!m || (step.u === undefined && (!own || own.reply))) throw new Error(`Bad line move ${uci} in ${fen}`);
        if (step.u !== undefined) moves.push({ fen, uci, san: m.san, why: step.why, reply: null });
        else own!.reply = { uci, san: m.san, say: step.say };
      }
      if (!moves.length) throw new Error(`Empty line in ${raw.fen}`);
      return { id, k: 'line', fen: raw.fen, ask: raw.ask, moves };
    }
    case 'move': {
      for (const uci of raw.best) moveFrom(raw.fen, uci);
      const uci = raw.best[0]!;
      return {
        id, k: 'move', fen: raw.fen, prev: null, uci, san: moveFrom(raw.fen, uci).san, why: raw.why, accept: raw.best,
        ask: raw.ask, hint: raw.hint, judge: true,
      };
    }
    case 'choice':
      if (raw.options[raw.answer] === undefined) throw new Error(`No right answer in ${raw.fen}`);
      return { id, k: 'choice', fen: raw.fen, ask: raw.ask, options: raw.options, answer: raw.answer, why: raw.why };
    case 'tap':
      if (!raw.squares.length) throw new Error(`Nothing to tap in ${raw.fen}`);
      return { id, k: 'tap', fen: raw.fen, ask: raw.ask, squares: raw.squares, why: raw.why };
    case 'play':
      return { id, k: 'play', fen: raw.fen, ask: raw.ask, goal: raw.goal, maxMoves: raw.maxMoves };
  }
}

export const TEST_BITES = 6;

/**
 * learn: the unit as written. practise: without the showing. check: the test-out, a few
 * questions from this unit and the ones before it in the section.
 * A bite that is broken is left out rather than stopping the unit.
 */
export function buildTrackUnit(at: Placed, mode: 'learn' | 'practise' | 'check', rng: () => number = Math.random): Bite[] {
  const bitesOf = (unit: Placed['unit']) => unit.bites.flatMap((raw, i) => {
    try { return [toBite(raw, `${unit.id}:${i}`)]; } catch { return []; }
  });
  const here = bitesOf(at.unit);
  if (mode === 'learn') return here;
  if (mode === 'practise') return here.filter((b) => b.k !== 'show');
  const asks = (list: Bite[]) => list.filter((b) => b.k !== 'show' && b.k !== 'play');
  const pick = (list: Bite[], count: number) => {
    const pool = list.map((b, i) => [b, i] as const);
    return Array.from({ length: Math.min(count, pool.length) }, () => pool.splice(Math.floor(rng() * pool.length), 1)[0]!)
      .sort((a, b) => a[1] - b[1]).map(([b]) => b);
  };
  const units = at.section.units;
  const older = units.slice(0, units.indexOf(at.unit)).flatMap((u) => asks(bitesOf(u)));
  const own = asks(here);
  const extra = pick(older, Math.max(2, TEST_BITES - own.length));
  return [...extra, ...pick(own, TEST_BITES - extra.length)];
}
