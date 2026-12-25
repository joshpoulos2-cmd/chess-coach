import { useEffect, useMemo, useRef, useState } from 'preact/hooks';
import { back, go, store, useStore } from '../app';
import { botMove } from '../core/bot';
import { replay, tryMove, uciOf } from '../core/chess';
import {
  botThink, clockCategory, flagResult, formatClock, isFree, pause, press, remaining, resume, spent, type Timer,
} from '../core/clock';
import { getEngine, type Analysis } from '../core/engine';
import { loadEco, openingName } from '../core/eco';
import { explain } from '../core/explain';
import { ratingOf } from '../core/rating';
import { abandonGame, lossOnAbandon, movesMade, recordGame } from '../core/record';
import { winDrop } from '../core/review';
import { play } from '../core/sound';
import type { Color, CurrentGame, Game as GameRecord, Result } from '../core/types';
import { Board, type Arrow } from '../ui/Board';
import { BoardScreen, Button, Feedback, Sheet } from '../ui/common';
import { usePlanStep } from '../ui/PlanNext';

interface Ending { title: string; text: string; tone: 'good' | 'bad' | 'info'; gameId: string }

const CATEGORY_NAME = { none: 'Play', bullet: 'Bullet', blitz: 'Blitz', rapid: 'Rapid' };

function movesText(sans: string[]) {
  return sans.map((s, i) => (i % 2 === 0 ? `${i / 2 + 1}. ${s}` : s)).slice(-10).join(' ');
}

/** Time banked on this turn, also kept outside the database so a killed app charges nothing extra. */
const BEAT = 'clock-beat';
const banked = (g: CurrentGame, ply: number) => {
  let used = g.clock?.ply === ply ? g.clock.used ?? 0 : 0;
  try {
    const beat = JSON.parse(localStorage.getItem(BEAT) ?? 'null') as { id: string; ply: number; used: number } | null;
    if (beat?.id === g.id && beat.ply === ply) used = Math.max(used, beat.used);
  } catch { /* a bad entry is ignored */ }
  return used;
};

function ClockRow({ name, ms, active }: { name: string; ms: number; active: boolean }) {
  return (
    <div class={`clock-row${active ? ' active' : ''}${ms < 20_000 ? ' low' : ''}`}>
      <span>{name}</span>
      <time>{formatClock(ms)}</time>
    </div>
  );
}

export function Game() {
  const current = useStore().data.current;
  // Keeps the final board on screen after the game is filed away.
  const last = useRef<CurrentGame | null>(current);
  if (current) last.current = current;
  if (!last.current) { go('/play', true); return null; }
  return <Table key={last.current.id} game={last.current} />;
}

function Table({ game }: { game: CurrentGame }) {
  const { chess, fens, sans } = useMemo(() => replay(game.startFen, game.moves), [game.moves.join()]);
  const fen = fens[fens.length - 1]!;
  const me = game.userColor === 'white' ? 'w' : 'b';
  const myTurn = chess.turn() === me;
  const turn: Color = chess.turn() === 'w' ? 'white' : 'black';
  const them: Color = me === 'w' ? 'black' : 'white';
  const ply = game.moves.length;
  const clock = game.clock;
  const cat = clockCategory(clock);
  const [ending, setEnding] = useState<Ending | null>(null);
  const [warning, setWarning] = useState<string | null>(null);
  const [checking, setChecking] = useState(false);
  const [hinting, setHinting] = useState(false);
  const [hint, setHint] = useState<Arrow | null>(null);
  const [error, setError] = useState('');
  const [retry, setRetry] = useState(0);
  const [confirm, setConfirm] = useState(false);
  const [visible, setVisible] = useState(document.visibilityState === 'visible');
  const [, tick] = useState(0);
  const abort = useRef(new AbortController());
  const baseline = useRef<{ fen: string; a: Promise<Analysis> } | null>(null);
  const plan = usePlanStep('game');
  const gameMoves = (chess.history({ verbose: true }) as { from: string; to: string }[]);
  const lastMove = gameMoves.at(-1);

  const timer = useRef<Timer & { ply: number }>({ used: 0, since: null, ply: -1 });
  if (timer.current.ply !== ply) timer.current = { used: banked(game, ply), since: null, ply };
  const think = useRef({ ply: -1, ms: 0 });
  const ticked = useRef(false);
  const fallen = useRef<Color | null>(null);

  // The clock runs only while someone is really on the move and the screen is in view.
  const running = !!clock && !ending && !isFree(clock, ply) && !chess.isGameOver() && visible
    && !warning && !checking && !hinting && !error;
  if (clock && !myTurn && think.current.ply !== ply) {
    const left = remaining(clock, turn);
    think.current = {
      ply,
      ms: isFree(clock, ply) ? 300 : botThink(clock, left, Math.floor(ply / 2)),
    };
  }
  /** Time to charge the side on the move. The bot is charged what it appears to think, never the engine's own time. */
  const used = () => (myTurn ? spent(timer.current) : Math.min(spent(timer.current), think.current.ms));
  const left = (side: Color) =>
    !clock || fallen.current === side ? 0 : remaining(clock, side, side === turn && !ending ? used() : 0);

  useEffect(() => () => abort.current.abort(), []);

  useEffect(() => {
    const on = () => setVisible(document.visibilityState === 'visible');
    document.addEventListener('visibilitychange', on);
    return () => document.removeEventListener('visibilitychange', on);
  }, []);

  const save = (patch: Partial<CurrentGame>) => store.commit((tx) => {
    const c = tx.data.current;
    if (c?.id === game.id) tx.current({ ...c, ...patch });
  });

  const finish = async (result: Result, text: string, patch: Partial<CurrentGame> = {}) => {
    const g = store.data.current && { ...store.data.current, ...patch };
    if (!g || g.id !== game.id) return;
    abort.current.abort();
    const score = result === '1/2-1/2' ? 0.5 : (result === '1-0') === (g.userColor === 'white') ? 1 : 0;
    const before = ratingOf(store.data.profile, cat).elo;
    const record: GameRecord = {
      id: g.id, t: Date.now(), source: 'bot', userColor: g.userColor, startFen: g.startFen, moves: g.moves,
      white: g.userColor === 'white' ? 'You' : `Coach ${g.botElo}`,
      black: g.userColor === 'black' ? 'You' : `Coach ${g.botElo}`,
      result, botElo: g.botElo, rated: g.rated,
      ...(g.clock ? { control: `${g.clock.base / 1000}+${g.clock.inc / 1000}` } : {}),
    };
    void recordGame(store, record, g.rated ? score : null, cat);
    const now = ratingOf(store.data.profile, cat).elo;
    const delta = now - before;
    setEnding({
      gameId: g.id,
      tone: score === 1 ? 'good' : score === 0 ? 'bad' : 'info',
      title: score === 1 ? 'You won' : score === 0 ? 'You lost' : 'Draw',
      text: `${text} ${g.rated ? `${CATEGORY_NAME[cat]} Elo ${now} (${delta >= 0 ? '+' : ''}${delta}).` : 'Unrated game.'}`,
    });
    play(score === 0 ? 'fail' : 'success');
    const name = openingName(await loadEco(), replay(g.startFen, g.moves).fens);
    const saved = store.data.games[g.id];
    if (name && saved) void store.commit((tx) => tx.game({ ...saved, opening: name }));
  };

  const flag = () => {
    if (!clock) return;
    fallen.current = turn;
    const result = flagResult(fen, turn);
    const who = myTurn ? 'You ran out of time.' : 'Your opponent ran out of time.';
    void finish(result, result === '1/2-1/2' ? `${who} There is not enough material to mate.` : who,
      { clock: { ...clock, [turn]: 0, used: 0 } });
  };

  // Run the timer from timestamps; the interval only redraws and watches the flag.
  const watch = useRef(() => {});
  watch.current = () => {
    if (!running || timer.current.ply !== ply || timer.current.since === null) return;
    localStorage.setItem(BEAT, JSON.stringify({ id: game.id, ply, used: spent(timer.current) }));
    const rest = remaining(clock!, turn, used());
    if (rest <= 0) return flag();
    if (myTurn && rest <= 10_000 && clock!.base > 10_000 && !ticked.current) {
      ticked.current = true;
      play('tick');
    }
    tick((n) => n + 1);
  };
  useEffect(() => {
    if (!running) return;
    const at = ply;
    timer.current = { ...resume(timer.current), ply: at };
    watch.current();
    const i = setInterval(() => watch.current(), 100);
    return () => {
      clearInterval(i);
      // Stopped without a move: bank the time so far.
      if (timer.current.ply !== at) return;
      timer.current = { ...pause(timer.current), ply: at };
      localStorage.setItem(BEAT, JSON.stringify({ id: game.id, ply: at, used: timer.current.used }));
      const c = store.data.current;
      if (c?.id === game.id && c.clock && c.moves.length === at) void save({ clock: { ...c.clock, used: timer.current.used, ply: at } });
    };
  }, [running, ply]);

  /** The clock after the side on the move completes it, or null if the flag fell first. */
  const pressed = () => (clock ? press(clock, turn, ply, used()) : undefined);

  // End of game, the opponent's turn, and the coach's baseline.
  useEffect(() => {
    if (!store.data.current || ending) return;
    if (chess.isCheckmate()) {
      void finish(chess.turn() === 'w' ? '0-1' : '1-0', 'Checkmate.');
      return;
    }
    if (chess.isDraw()) {
      void finish('1/2-1/2', chess.isStalemate() ? 'Stalemate.' : chess.isThreefoldRepetition() ? 'Threefold repetition.' : chess.isInsufficientMaterial() ? 'Not enough material to mate.' : 'Fifty move rule.');
      return;
    }
    if (warning || checking) return;
    const signal = abort.current.signal;
    if (myTurn) {
      // With a clock nothing is analysed on your time.
      if (game.coach && !clock && baseline.current?.fen !== fen) {
        const a = getEngine().analyse(fen, { movetime: 400, signal });
        a.catch(() => {});
        baseline.current = { fen, a };
      }
      return;
    }
    if (clock && !visible) return;
    const thinking = new AbortController();
    const stop = () => thinking.abort();
    signal.addEventListener('abort', stop);
    const delay = clock ? Math.max(0, think.current.ms - spent(timer.current)) : undefined;
    botMove(getEngine(), fen, game.botElo, thinking.signal, delay).then(
      (uci) => {
        if (thinking.signal.aborted) return;
        const m = tryMove(replay(game.startFen, game.moves).chess, uci);
        if (!m) return;
        const next = pressed();
        if (next === null) return flag();
        play(m.captured ? 'capture' : 'move');
        void save({ moves: [...game.moves, uciOf(m)], ...(next ? { clock: next } : {}) });
      },
      (e: Error) => { if (e.name !== 'AbortError') setError(e.message); },
    );
    return () => { signal.removeEventListener('abort', stop); thinking.abort(); };
  }, [fen, warning, checking, retry, visible]);

  const onMove = async (uci: string) => {
    const probe = replay(game.startFen, game.moves).chess;
    const m = tryMove(probe, uci);
    if (!m) return;
    const next = pressed();
    if (next === null) return flag();
    const coachCheck = game.coach && !probe.isGameOver() && (!!clock || baseline.current?.fen === fen);
    const base = baseline.current?.fen === fen ? baseline.current.a : null;
    setHint(null);
    setError('');
    play(m.captured ? 'capture' : 'move');
    if (coachCheck) setChecking(true);
    void save({ moves: [...game.moves, uciOf(m)], ...(next ? { clock: next } : {}) });
    if (!coachCheck) return;
    try {
      const signal = abort.current.signal;
      const before = await (base ?? getEngine().analyse(fen, { movetime: 400, signal }));
      const after = await getEngine().analyse(probe.fen(), { movetime: 400, signal });
      const sign = me === 'w' ? 1 : -1;
      const clamp = (cp: number) => Math.max(-1500, Math.min(1500, cp));
      const loss = (clamp(before.cp) - clamp(after.cp)) * sign;
      // Skip slips that leave the result unchanged, such as a slower win.
      if (loss >= 200 && winDrop(before, after, me) >= 8 && uci !== before.best) {
        setWarning(explain({
          fen, played: uci, before, after, bestPv: before.lines[0]?.pv ?? [before.best], replyPv: after.lines[0]?.pv ?? [],
        }).hint);
      }
    } catch (e) {
      if ((e as Error).name !== 'AbortError') setError((e as Error).message);
    } finally {
      setChecking(false);
    }
  };

  const takeback = () => {
    const moves = [...game.moves];
    const firstTurn = game.startFen.split(' ')[1];
    const turnAt = (n: number) => (n % 2 === 0 ? firstTurn : firstTurn === 'w' ? 'b' : 'w');
    do moves.pop(); while (moves.length && turnAt(moves.length) !== me);
    baseline.current = null;
    setWarning(null);
    setHint(null);
    localStorage.removeItem(BEAT);
    timer.current = { used: 0, since: null, ply: -1 };
    void save({ moves, rated: false, ...(clock ? { clock: { ...clock, used: 0, ply: moves.length } } : {}) });
  };

  const askHint = async () => {
    void save({ rated: false });
    setHinting(true);
    try {
      const a = await getEngine().analyse(fen, { movetime: 700, signal: abort.current.signal });
      setHint({ from: a.best.slice(0, 2), color: 'blue' });
    } catch (e) {
      if ((e as Error).name !== 'AbortError') setError((e as Error).message);
    } finally {
      setHinting(false);
    }
  };

  const played = movesMade(game) > 0;
  const current = store.data.current;
  const losing = !!current && lossOnAbandon(current);
  // Before your second move the game can be called off. After it, leaving is a loss.
  const abortable = movesMade(game) < 2;
  const resign = () => {
    setConfirm(false);
    if (!abortable) void finish(me === 'w' ? '0-1' : '1-0', 'You resigned.');
    else {
      abort.current.abort();
      void abandonGame(store);
      go('/play', true);
    }
  };

  const panel = ending ? <Feedback tone={ending.tone} title={ending.title}>{ending.text}</Feedback>
    : error ? <Feedback tone="warn" title="Engine problem">{error}</Feedback>
    : warning ? <Feedback tone="warn" title="Take it back?">{warning}</Feedback>
    : <Feedback title={checking ? 'Checking your move' : myTurn ? (chess.inCheck() ? 'You are in check' : 'Your move') : 'Thinking'}>
      {sans.length ? movesText(sans) : 'Start by taking the centre.'}
    </Feedback>;

  const canTakeBack = played && myTurn && !checking;
  const actions = ending ? <>
    <Button onClick={() => go(`/analysis/${ending.gameId}`, true)}>Review game</Button>
    <Button variant="primary" onClick={plan.complete ? plan.next : () => go('/play', true)}>{plan.complete ? 'Continue plan' : 'New game'}</Button>
  </> : warning ? <>
    <Button onClick={() => setWarning(null)}>Keep it</Button>
    <Button variant="primary" onClick={takeback}>Take it back</Button>
  </> : error ? <Button onClick={() => { setError(''); setRetry(retry + 1); }}>Try again</Button> : <>
    <Button icon="undo" onClick={takeback} disabled={!canTakeBack}>Undo</Button>
    <Button icon="hint" onClick={() => void askHint()} disabled={!myTurn || checking || hinting}>Hint</Button>
    <Button icon="flag" onClick={() => setConfirm(true)}>{abortable ? 'Abort' : 'Resign'}</Button>
  </>;

  const canMove = !ending && !warning && !checking && (myTurn || !!clock);
  return (
    <>
      <BoardScreen
        title={`Coach ${game.botElo}`} sub={`${game.rated ? 'Rated' : 'Unrated'}${game.coach ? ', coach mode' : ''}`}
        onBack={() => back('/play')}
        above={clock && <ClockRow name={`Coach ${game.botElo}`} ms={left(them)} active={running && !myTurn} />}
        board={<Board fen={fen} orientation={game.userColor} lastMove={lastMove ? [lastMove.from, lastMove.to] : null}
          arrows={hint ? [hint] : []} movable={canMove ? game.userColor : false} premove={!!clock}
          onMove={(u) => void onMove(u)} />}
        below={clock && <ClockRow name="You" ms={left(game.userColor)} active={running && myTurn} />}
        panel={panel} actions={actions}
      />
      {confirm && (
        <Sheet title={abortable ? 'Abort this game?' : 'Resign this game?'} onClose={() => setConfirm(false)}>
          <p class="muted">{!game.rated ? 'This game is unrated.'
            : abortable ? 'Nothing is recorded yet. After your second move, leaving counts as a loss.'
              : losing ? 'It counts as a loss.' : 'This game is unrated.'}</p>
          <Button variant="danger" onClick={resign}>{abortable ? 'Abort' : 'Resign'}</Button>
          <Button onClick={() => setConfirm(false)}>Keep playing</Button>
        </Sheet>
      )}
    </>
  );
}
