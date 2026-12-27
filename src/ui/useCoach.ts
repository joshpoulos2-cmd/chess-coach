/** The coach's eyes during a game with the coach: what to say before your move, and how each move was. */
import openings from '#openings';
import { useEffect, useMemo, useRef, useState } from 'preact/hooks';
import { store } from '../app';
import { posKey, replay } from '../core/chess';
import { judge, isSlip, winDrop } from '../core/classify';
import { beforeMove, mistake, saidKey, scolds, stops, why, praiseFor, toldBefore, type Lesson, type Note, type Talk, type Draw } from '../core/coach';
import { bookIdeas } from '../core/coachBook';
import { isBook, loadEco } from '../core/eco';
import { getEngine, type Analysis } from '../core/engine';
import { nullMove, threatFrom } from '../core/live';
import { terminalEval } from '../core/review';
import type { CurrentGame, MoveClass } from '../core/types';

/** How long the coach looks at your position while you think, and at your move once made: the verdict has to feel immediate. */
const LOOK = 400;
const GLANCE = 300;

export interface Judged {
  cls: MoveClass;
  text: string;
  /** Worth holding on screen over a plan or an idea. */
  notable: boolean;
  /** Set when the move should be taken back or meant. */
  stop: boolean;
  /** Where the move stops the game: the reason with the better move named, for when it cannot be taken back. */
  full?: string;
  cause?: Lesson;
  reply?: Draw;
  /** The better line from before the move. */
  line: string[];
  after: Analysis;
}

export function useCoach(game: CurrentGame, fen: string, on: boolean, talk: Talk) {
  const [seen, set] = useState<{ fen: string; note: Note | null; now: Analysis | null }>({ fen: '', note: null, now: null });
  const base = useRef<{ fen: string; a: Promise<Analysis> } | null>(null);
  const said = useRef(new Map<string, number>());
  const life = useRef(new AbortController());
  const turn = useRef(new AbortController());
  const book = useMemo(
    () => (on || game.lesson ? bookIdeas(openings, game.userColor, store.data.profile.repertoire) : new Map()),
    [game.id],
  );
  useEffect(() => () => { life.current.abort(); turn.current.abort(); }, []);

  /** The deeper of the two looks at your position, started once. */
  const look = (at: string) => {
    if (base.current?.fen !== at) {
      const a = getEngine().analyse(at, { movetime: LOOK, multipv: 2, signal: life.current.signal });
      a.catch(() => { if (base.current?.fen === at) base.current = null; });
      base.current = { fen: at, a };
    }
    return base.current.a;
  };

  useEffect(() => {
    if (!on) return;
    const stop = new AbortController();
    turn.current = stop;
    const ply = game.moves.length;
    const before = ply ? replay(game.startFen, game.moves.slice(0, -1)).fens.at(-1)! : null;
    const last = before ? { fen: before, uci: game.moves[ply - 1]! } : null;
    void (async () => {
      const now = await look(fen);
      if (stop.signal.aborted) return;
      const flipped = talk === 'mistakes' ? null : nullMove(fen);
      const free = flipped ? await getEngine().analyse(flipped, { depth: 10, signal: stop.signal }) : null;
      if (stop.signal.aborted) return;
      const threat = free ? threatFrom(flipped!, now, free) : null;
      const note = beforeMove({ fen, now, threat, last, book: book.get(posKey(fen)), talk, said: said.current, ply });
      if (note) said.current.set(saidKey(note), ply);
      set({ fen, note, now });
    })().catch(() => {});
    return () => stop.abort();
  }, [fen, on, talk]);

  /** How your move from `from` was. */
  const grade = async (from: string, uci: string, ply: number): Promise<Judged> => {
    turn.current.abort();
    const signal = life.current.signal;
    const before = await look(from);
    const next = replay(from, [uci]).fens[1]!;
    const end = terminalEval(next);
    const top = before.lines[0];
    // The best move needs no second look: its value is already known.
    const after: Analysis = end ? { ...end, best: '', lines: [] }
      : top && uci === before.best && top.pv[0] === uci ? { cp: top.cp, mate: top.mate, best: top.pv[1] ?? '', lines: [] }
        : await getEngine().analyse(next, { movetime: GLANCE, signal });
    const eco = await loadEco();
    const me = from.split(' ')[1] as 'w' | 'b';
    const prevFen = ply > 0 ? replay(game.startFen, game.moves.slice(0, ply - 1)).fens.at(-1)! : null;
    const prevUci = game.moves[ply - 1];
    const prev = prevFen && prevUci ? { uci: prevUci, captured: !!replay(prevFen, [prevUci]).sans[0]?.includes('x'), drop: 0 } : undefined;
    const { cls } = judge({ fen: from, uci, before, after, prev, book: ply < 30 && isBook(eco, posKey(next)) });
    const stop = !end && uci !== before.best && stops(cls, before, after, me);
    const slip = stop || (isSlip(cls) && winDrop(before, after, me) > 5);
    const line = before.lines[0]?.pv ?? [before.best];
    const told = toldBefore(game.startFen, game.moves, ply);
    const m = slip ? mistake({ fen: from, uci, before, after, named: !stop, told }) : null;
    if (m && (end || scolds(ply, winDrop(before, after, me), m.cause))) {
      return { cls: isSlip(cls) ? cls : 'mistake', text: m.text || (stop ? 'There was a stronger move here.' : ''), notable: true, stop, ...(stop ? { cause: m.cause, full: mistake({ fen: from, uci, before, after, named: true, told }).text } : {}), reply: m.reply, line, after };
    }
    const shown: MoveClass = slip ? 'good' : cls;
    const praised = !!praiseFor(shown, before, from, uci) && shown !== 'book';
    return { cls: shown, text: why(shown, before, from, uci, told), notable: praised, stop: false, line, after };
  };

  const current = seen.fen === fen ? seen : null;
  return { note: current?.note ?? null, now: current?.now ?? null, look, grade };
}
