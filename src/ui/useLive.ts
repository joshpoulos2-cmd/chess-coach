import { useEffect, useRef, useState } from 'preact/hooks';
import { replay } from '../core/chess';
import { judge } from '../core/classify';
import { getEngine, type Analysis } from '../core/engine';
import { terminalEval } from '../core/review';
import { cached, suggestions, watch, type Threat } from '../core/live';
import type { Aids, Color, MoveClass } from '../core/types';
import { looseSquares } from './Overlay';

/** Live analysis of `fen` while any board aid needs it. Pass null to stop. */
export function useLive(fen: string | null, aids: Aids) {
  const [state, set] = useState<{ fen: string; a: Analysis | null; threat: Threat | null }>({ fen: '', a: null, threat: null });
  const stop = useRef(() => {});
  const lines = aids.bar || aids.suggest;
  const wanted = lines || aids.threats || aids.feedback;

  useEffect(() => {
    if (!fen || !wanted) return;
    set({ fen, a: cached(fen) ?? null, threat: null });
    const cancel = watch(getEngine(), fen, {
      lines, threats: aids.threats,
      onLines: (a) => set((s) => (s.fen === fen ? { ...s, a } : s)),
      onThreat: (threat) => set((s) => (s.fen === fen ? { ...s, threat } : s)),
    });
    stop.current = cancel;
    return cancel;
  }, [fen, wanted, lines, aids.threats]);

  const current = state.fen === fen;
  return {
    a: current ? state.a : null,
    threat: current ? state.threat : null,
    /** Call before handing the engine to someone else. */
    stop: () => stop.current(),
  };
}

/** What to draw over `fen` for the side the board is about. */
export function marks(fen: string, side: Color, aids: Aids, a: Analysis | null, threat: Threat | null) {
  return {
    suggestions: aids.suggest && a ? suggestions(a, fen.split(' ')[1] as 'w' | 'b') : [],
    threat: aids.threats ? threat : null,
    loose: aids.threats ? looseSquares(fen, side) : [],
  };
}

/** Grades one move on a study board, from a quick look before and after it. */
export function useGrade(fen: string | null, uci: string | null): MoveClass | null {
  const [done, set] = useState<{ key: string; cls: MoveClass } | null>(null);
  const key = fen && uci ? `${fen} ${uci}` : '';
  useEffect(() => {
    if (!fen || !uci) return;
    const abort = new AbortController();
    const run = async () => {
      const engine = getEngine();
      const signal = abort.signal;
      const known = cached(fen);
      const before = known && known.lines.length > 1 ? known : await engine.analyse(fen, { depth: 10, multipv: 2, signal });
      const next = replay(fen, [uci]).fens[1];
      if (!next) return;
      const after = terminalEval(next) ?? await engine.analyse(next, { depth: 10, signal });
      set({ key: `${fen} ${uci}`, cls: judge({ fen, uci, before, after }).cls });
    };
    void run().catch(() => {});
    return () => abort.abort();
  }, [key]);
  return done && done.key === key ? done.cls : null;
}
