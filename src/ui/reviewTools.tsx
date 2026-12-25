/** What the game review adds to the board: follow-ups, deep review, time use and drawing. */
import { useEffect, useMemo, useRef, useState } from 'preact/hooks';
import { store } from '../app';
import { getEngine } from '../core/engine';
import { lineFrom, outcome, quietLength } from '../core/lines';
import { terminalEval } from '../core/review';
import { duration, shortTime, timeFacts, timeSpent } from '../core/timeUse';
import type { Color, Game, GameReview, MoveClass } from '../core/types';
import type { Analysis } from '../core/engine';
import { Button, Progress } from './common';
import { DrawBar, DrawButton, DrawLayer, useDraw } from './Draw';
import { EngineLines } from './EngineLines';
import { PlayerBox, usePlayer } from './LinePlayer';
import { TimeBars, TimeSummary } from './TimeUse';

export const DEEP_MS = 1500;

type Run = (game: Game, progress: (f: number) => void, signal: AbortSignal, movetime?: number) => Promise<void>;

const LOSES: MoveClass[] = ['inaccuracy', 'mistake', 'miss', 'blunder'];
const WINS: MoveClass[] = ['brilliant', 'great', 'best'];

export function useReviewTools({ game, review, fens, at, shown, mode, pick, run }: {
  game: Game; review: GameReview; fens: string[]; at: number; /** The position on the board, which may be the one before the move. */ shown: string; mode: 'summary' | 'key' | 'all';
  /** Opens that move in the full view. */
  pick: (ply: number) => void; run: Run;
}) {
  const orientation: Color = game.userColor;
  const player = usePlayer(`${mode}:${at}:${shown}`);
  const draw = useDraw(player.fen ?? shown);
  const [lines, setLines] = useState(false);
  const close = () => { setLines(false); player.close(); draw.set(false); };
  useEffect(() => { if (mode !== 'all') close(); }, [mode]);
  const spent = useMemo(() => timeSpent(game), [game]);
  const facts = useMemo(() => (spent ? timeFacts(game, review, spent) : null), [game, review]);
  const mine = (game.userColor === 'white') === (game.startFen.split(' ')[1] !== 'b') ? 0 : 1;

  // The follow-up: what the engine expects after the move just shown.
  const follow = useRef<AbortController | null>(null);
  const [asking, setAsking] = useState<'busy' | 'failed' | null>(null);
  useEffect(() => { setAsking(null); return () => follow.current?.abort(); }, [at, mode, review]);
  const move = at > 0 ? review.moves[at - 1]! : null;
  const why = move && LOSES.includes(move.cls) ? 'loses' : move && WINS.includes(move.cls) ? 'wins' : null;
  const showFollow = async () => {
    follow.current?.abort();
    const abort = (follow.current = new AbortController());
    setAsking('busy');
    try {
      const after = fens[at]!;
      const end = terminalEval(after);
      const a = end ? null : await getEngine().analyse(after, { movetime: 1200, signal: abort.signal });
      if (abort.signal.aborted) return;
      const reply = a ? a.lines[0]?.pv ?? [] : [];
      const line = lineFrom(fens[at - 1]!, [game.moves[at - 1]!, ...reply.slice(0, quietLength(after, reply))]);
      const e = a ?? end!;
      const you = (at - 1) % 2 === mine;
      setAsking(null);
      player.open({ ...line, cp: e.cp, mate: e.mate, title: `After ${move!.san}`, note: outcome(line, e, you) }, 1, true);
    } catch (e) {
      if ((e as Error).name !== 'AbortError') setAsking('failed');
    }
  };

  // Deep review.
  const deep = useRef<AbortController | null>(null);
  const [progress, setProgress] = useState<number | null>(null);
  const [outcomeText, setOutcomeText] = useState('');
  useEffect(() => () => deep.current?.abort(), []);
  const startDeep = async () => {
    const abort = (deep.current = new AbortController());
    player.close();
    setOutcomeText('');
    setProgress(0);
    const old = review;
    let fresh: GameReview | undefined;
    try {
      await run(game, (f) => { if (!abort.signal.aborted) setProgress(f); }, abort.signal, DEEP_MS);
      fresh = store.data.games[game.id]?.review;
      if (fresh) {
        const n = fresh.moves.filter((m, i) => m.cls !== old.moves[i]?.cls).length;
        setOutcomeText(n ? `The deeper look changed the grade of ${n} ${n === 1 ? 'move' : 'moves'}.` : 'The deeper look changed no grades.');
      }
    } catch (e) {
      if ((e as Error).name !== 'AbortError') setOutcomeText(`Deep review failed. ${(e as Error).message}`);
    } finally {
      if (deep.current === abort) { deep.current = null; setProgress(null); }
    }
  };
  const cancelDeep = () => { deep.current?.abort(); deep.current = null; setProgress(null); setOutcomeText('Deep review cancelled. The earlier grades are unchanged.'); };

  const total = fens.length;
  // The last few percent are the review cards, after every position is done.
  const done = Math.min(total, Math.round(((progress ?? 0) / 0.92) * total));
  const left = ((total - done) * DEEP_MS) / 1000;
  const status = progress === null ? null : (
    <div class="deep-run" role="status">
      <p>{done < total ? `Deep review: ${done} of ${total} positions. About ${duration(Math.max(1, Math.round(left)))} left.` : 'Deep review: saving.'}</p>
      <Progress value={progress} />
      <Button onClick={cancelDeep}>Cancel</Button>
    </div>
  );

  return {
    player,
    lines,
    close,
    /** The engine is wanted elsewhere: live analysis should stop. */
    busy: asking === 'busy' || progress !== null,
    layer: <DrawLayer draw={draw} orientation={orientation} fen={player.fen ?? shown} />,
    buttons: (onOpen: () => void) => (
      <>
        <Button variant={lines ? 'primary' : 'ghost'} icon="lines" label="Engine lines"
          onClick={() => { if (lines) { setLines(false); player.close(); } else { onOpen(); setLines(true); } }} />
        <DrawButton draw={draw} />
      </>
    ),
    /** Takes over the message area while drawing, reading lines or playing one. */
    panel: (a: Analysis | null) => (draw.on ? <DrawBar draw={draw} />
      : lines ? <><PlayerBox player={player} /><EngineLines fen={shown} a={a} player={player} /></>
        : player.line ? <PlayerBox player={player} /> : null),
    follow: !why ? null : (
      <div class="chips"><button type="button" class="chip good" disabled={asking === 'busy'} onClick={() => void showFollow()}>
        {asking === 'busy' ? 'Working it out' : asking === 'failed' ? 'The engine failed. Try again' : 'Show the follow-up'}
      </button></div>
    ),
    time: (i: number) => (spent?.[i] == null ? null : <small class="mv-time">{shortTime(spent[i]!)}</small>),
    took: spent && at > 0 && spent[at - 1] !== null ? ` Took ${duration(spent[at - 1]!)}.` : '',
    underGraph: (
      <>
        {status}
        {spent && <TimeBars spent={spent} review={review} mine={mine} at={at} onPick={pick} />}
      </>
    ),
    summary: (
      <>
        <section class="deep-box">
          <p class="muted small">
            {review.deep ? `This is a deep review: ${DEEP_MS / 1000} s on each position.` : 'This is a quick review.'}
          </p>
          {status ?? (!review.deep && <Button onClick={() => void startDeep()}>Deep review, about {duration(Math.round((total * DEEP_MS) / 1000))}</Button>)}
          {outcomeText && <p class="small" role="status">{outcomeText}</p>}
        </section>
        {spent && <TimeBars spent={spent} review={review} mine={mine} at={0} onPick={pick} />}
        {facts && <TimeSummary facts={facts} spent={spent!} review={review} startFen={game.startFen} onPick={pick} />}
      </>
    ),
  };
}
