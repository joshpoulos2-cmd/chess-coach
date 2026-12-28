// Turns a track unit into the bite queue the player runs.
import { Chess } from 'chess.js';
import { graded, toNote, type Bite, type LineStep } from './bites';
import { tryMove } from './chess';
import type { Placed, TrackBite } from './tracks';

const moveFrom = (fen: string, uci: string) => {
  const m = tryMove(new Chess(fen), uci);
  if (!m) throw new Error(`Illegal move ${uci} in ${fen}`);
  return m;
};

/** Throws when the position or a move in it is not legal. */
export function toBite(raw: TrackBite, id: string): Bite {
  const bite = convert(raw, id);
  return 'side' in raw && raw.side ? { ...bite, side: raw.side } : bite;
}

function convert(raw: TrackBite, id: string): Bite {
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
      return { id, k: 'tap', fen: raw.fen, ask: raw.ask, squares: raw.squares, why: raw.why, sides: raw.sides };
    case 'play':
      return { id, k: 'play', fen: raw.fen, ask: raw.ask, goal: raw.goal, maxMoves: raw.maxMoves };
  }
}

export const TEST_BITES = 6;
/** Notes to read in one unit, with quizzes off. */
export const MAX_NOTES = 2;
/** The fewest answers a unit asks for. */
export const MIN_GRADED = 4;

/** A unit left short without its quiz questions asks the start of its lines again, from memory. */
function filled(list: Bite[]): Bite[] {
  const short = MIN_GRADED - list.filter(graded).length;
  if (short <= 0) return list;
  const again = list.flatMap((b): Bite[] => {
    if (b.k !== 'line') return [];
    const { fen, uci, san, why } = b.moves[0]!;
    return [{ id: `${b.id}:again`, side: b.side, k: 'move', fen, prev: null, uci, san, why, accept: [uci], judge: true }];
  }).slice(0, short);
  // Before the play-out, which ends the unit.
  const end = list.findIndex((b) => b.k === 'play');
  return end < 0 ? [...list, ...again] : [...list.slice(0, end), ...again, ...list.slice(end)];
}

const SAN = /^([KQRBN]?[a-h]?[1-8]?x?[a-h][1-8](=[QRBN])?|O-O(-O)?)$/;
const sanMove = (fen: string, option: string) => {
  const san = option.replace(/^\.\.\./, '').replace(/[+#!?]+$/, '');
  if (!SAN.test(san)) return null;
  try { return new Chess(fen).move(san); } catch { return null; }
};

/** With quizzes off: a question whose answers are moves is played on the board, any other is read. */
export function unquiz(b: Bite): Bite {
  if (b.k !== 'choice') return b;
  const right = sanMove(b.fen, b.options[b.answer]!);
  if (!right || /\b(of these|which of)\b/i.test(b.ask) || b.options.filter((o) => sanMove(b.fen, o)).length < 2) return toNote(b);
  const uci = right.from + right.to + (right.promotion ?? '');
  return {
    id: b.id, side: b.side, k: 'move', fen: b.fen, prev: null, uci, san: right.san, why: b.why, accept: [uci], ask: b.ask, judge: true,
    quiz: b.options[b.answer]!,
  };
}

/**
 * learn: the unit as written. practise: without the showing. check: the test-out, a few
 * questions from this unit and the ones before it in the section.
 * A bite that is broken is left out rather than stopping the unit.
 */
export function buildTrackUnit(at: Placed, mode: 'learn' | 'practise' | 'check', rng: () => number = Math.random, quizzes = false): Bite[] {
  const bitesOf = (unit: Placed['unit']) => {
    const all = unit.bites.flatMap((raw, i) => {
      try { return [toBite(raw, `${unit.id}:${i}`)]; } catch { return []; }
    });
    if (quizzes) return all;
    // Notes are for a first go only, and only the first few.
    let notes = mode === 'learn' ? MAX_NOTES : 0;
    return all.map(unquiz).filter((b) => b.k !== 'note' || notes-- > 0);
  };
  const here = bitesOf(at.unit);
  if (mode !== 'check') {
    const asked = mode === 'learn' ? here : here.filter((b) => b.k !== 'show');
    return quizzes ? asked : filled(asked);
  }
  const asks = (list: Bite[]) => list.filter((b) => b.k !== 'show' && b.k !== 'play');
  const pick = (list: Bite[], count: number) => {
    const pool = list.map((b, i) => [b, i] as const);
    return Array.from({ length: Math.min(count, pool.length) }, () => pool.splice(Math.floor(rng() * pool.length), 1)[0]!)
      .sort((a, b) => a[1] - b[1]).map(([b]) => b);
  };
  const units = at.section.units;
  const older = units.slice(0, units.indexOf(at.unit)).flatMap((u) => asks(bitesOf(u)));
  const own = quizzes ? asks(here) : filled(asks(here));
  const extra = pick(older, Math.max(2, TEST_BITES - own.length));
  return [...extra, ...pick(own, TEST_BITES - extra.length)];
}
