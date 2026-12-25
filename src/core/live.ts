import { Chess } from 'chess.js';
import { pvGain } from './chess';
import { winPercent } from './classify';
import type { Analysis, Engine } from './engine';

/**
 * One analysis of the position on screen, deepening until cancelled. It shares the engine with
 * the bot: callers stop it before the bot searches, and every step ends on abort.
 */

export const DEPTHS = [8, 12, 15];
const DEBOUNCE = 30;

export interface Threat { from: string; to: string; mate: boolean }

export interface LiveOptions {
  onLines?: (a: Analysis, depth: number) => void;
  /** Called once with what the opponent would do given a free move, or null. */
  onThreat?: (t: Threat | null) => void;
  lines?: boolean;
  threats?: boolean;
}

/** The same position with the other side to move, or null when that is not a legal question. */
export function nullMove(fen: string): string | null {
  const c = new Chess(fen);
  if (c.inCheck() || c.isGameOver()) return null;
  const f = fen.split(' ');
  f[1] = f[1] === 'w' ? 'b' : 'w';
  f[3] = '-';
  return f.join(' ');
}

/** Real only if it wins something: material or mate, and at least a pawn's worth of swing. */
export function threatFrom(flipped: string, now: Analysis, free: Analysis): Threat | null {
  const them = flipped.split(' ')[1] === 'w' ? 1 : -1;
  // The side to move can already finish the game: nothing to worry about.
  if (now.mate !== null && now.mate * them < 0) return null;
  const move = free.best;
  if (!move || move === '(none)') return null;
  const mate = free.mate !== null && free.mate * them > 0;
  if (!mate) {
    const gain = pvGain(flipped, free.lines[0]?.pv ?? [move]);
    // A piece or more counts even when the score already assumes it cannot be saved.
    if (gain < 1 || (gain < 3 && (free.cp - now.cp) * them < 100)) return null;
  }
  return { from: move.slice(0, 2), to: move.slice(2, 4), mate };
}

/** Lines worth an arrow: the best, then up to two that are not much worse. */
export function suggestions(a: Analysis, turn: 'w' | 'b'): { from: string; to: string; rank: number }[] {
  const sign = turn === 'w' ? 1 : -1;
  const top = a.lines[0];
  if (!top) return [];
  const best = winPercent(top.cp * sign);
  return a.lines.slice(0, 3)
    .filter((l, i) => i === 0 || best - winPercent(l.cp * sign) <= 10)
    .map((l, i) => ({ from: l.pv[0]!.slice(0, 2), to: l.pv[0]!.slice(2, 4), rank: i }));
}

/** Deepest result seen for recent positions, so going back shows it at once. */
const seen = new Map<string, { a: Analysis; depth: number }>();
export const cached = (fen: string) => seen.get(fen)?.a;
export function remember(fen: string, a: Analysis, depth: number) {
  if ((seen.get(fen)?.depth ?? 0) > depth) return;
  seen.delete(fen);
  seen.set(fen, { a, depth });
  if (seen.size > 120) seen.delete(seen.keys().next().value!);
}

export function watch(engine: Engine, fen: string, o: LiveOptions, depths = DEPTHS): () => void {
  const abort = new AbortController();
  const signal = abort.signal;
  const run = async () => {
    if (new Chess(fen).isGameOver()) return;
    const had = seen.get(fen);
    if (had) o.onLines?.(had.a, had.depth);
    let now = had?.a ?? null;
    let threatDone = !o.threats;
    for (const depth of depths) {
      if (signal.aborted) return;
      if (depth > (had?.depth ?? 0) || !now) {
        now = await engine.analyse(fen, { depth, multipv: 3, signal });
        if (signal.aborted) return;
        remember(fen, now, depth);
        o.onLines?.(now, depth);
      }
      if (!threatDone) {
        threatDone = true;
        const flipped = nullMove(fen);
        const free = flipped ? await engine.analyse(flipped, { depth: 10, signal }) : null;
        if (signal.aborted) return;
        o.onThreat?.(free ? threatFrom(flipped!, now, free) : null);
      }
      if (!o.lines) return;
    }
  };
  const timer = setTimeout(() => void run().catch(() => {}), DEBOUNCE);
  return () => { clearTimeout(timer); abort.abort(); };
}
