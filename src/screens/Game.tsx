import { useEffect, useMemo, useRef, useState } from 'preact/hooks';
import { back, go, store, useStore } from '../app';
import { botMove } from '../core/bot';
import { findBot, opponentName } from '../core/bots';
import { bookOpponent } from '../core/path';
import { posKey, replay, START_FEN, tryMove, uciOf } from '../core/chess';
import { isSetUp } from '../core/odds';
import { CLASS_NAME, judge, praise } from '../core/classify';
import {
  botThink, clockCategory, flagResult, isFree, newClock, pause, press, remaining, resume, spent, type Timer,
} from '../core/clock';
import { addTime } from '../core/times';
import { getEngine, type Analysis } from '../core/engine';
import { loadEco, openingName } from '../core/eco';
import { explain } from '../core/explain';
import { cached } from '../core/live';
import { ratingOf } from '../core/rating';
import { abandonGame, lossOnAbandon, movesMade, newId, recordGame } from '../core/record';
import { terminalEval, winDrop } from '../core/review';
import { play } from '../core/sound';
import type { Aids, Color, CurrentGame, Evaluation, Game as GameRecord, MoveClass, Result } from '../core/types';
import { AidsSheet, anyAid } from '../ui/AidsSheet';
import { Blindfold, BlindfoldSwitch } from '../ui/Blindfold';
import { ClassIcon } from '../ui/badges';
import { Board, type Arrow } from '../ui/Board';
import { BoardScreen, Button, Feedback, Sheet } from '../ui/common';
import { EvalBar } from '../ui/EvalBar';
import { Overlay } from '../ui/Overlay';
import { usePlanStep } from '../ui/PlanNext';
import { MoveStrip } from '../ui/MoveStrip';
import { captures, PlayerRow } from '../ui/PlayerRow';
import { marks, useLive } from '../ui/useLive';

interface Ending { title: string; text: string; tone: 'good' | 'bad' | 'info'; gameId: string; /** The opponent's parting line. */ said?: string }

const CATEGORY_NAME = { none: 'Play', bullet: 'Bullet', blitz: 'Blitz', rapid: 'Rapid' };

const NO_AIDS: Aids = { bar: false, suggest: false, threats: false, feedback: false };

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
  const settings = useStore().data.profile.settings;
  // A rated game shows no help, whatever is switched on elsewhere.
  const aids = game.rated ? NO_AIDS : settings.aids;
  const [sheet, setSheet] = useState<'aids' | 'menu' | null>(null);
  const [flipped, setFlipped] = useState(false);
  const [view, setView] = useState<number | null>(null);
  const [notice, setNotice] = useState('');
  const offered = useRef(-99);
  const [graded, setGraded] = useState<{ ply: number; square: string; cls: MoveClass; text: string } | null>(null);
  const toGrade = useRef<{ fen: string; uci: string; ply: number } | null>(null);
  const grading = useRef(new AbortController());
  const lastAfter = useRef<Evaluation | null>(null);
  const [evalShown, setEvalShown] = useState<Evaluation | null>(null);
  /** Both clocks as they stood when the game ended. */
  const frozen = useRef<{ white: number; black: number } | null>(null);
  const gameMoves = (chess.history({ verbose: true }) as { from: string; to: string }[]);

  const timer = useRef<Timer & { ply: number }>({ used: 0, since: null, ply: -1 });
  if (timer.current.ply !== ply) timer.current = { used: banked(game, ply), since: null, ply };
  const think = useRef({ ply: -1, ms: 0 });
  const ticked = useRef(false);
  const fallen = useRef<Color | null>(null);

  // The clock runs only while someone is really on the move and the screen is in view.
  const running = !!clock && !ending && !isFree(clock, ply) && !chess.isGameOver() && visible
    && !warning && !checking && !hinting && !error;

  const at = view === null ? ply : Math.min(view, ply);
  const shownFen = fens[at]!;
  const liveFen = (myTurn || !!ending) && !checking && !warning && !hinting ? shownFen : null;
  const live = useLive(liveFen, aids);
  useEffect(() => { if (live.a) setEvalShown(live.a); }, [live.a]);
  useEffect(() => () => grading.current.abort(), []);
  if (clock && !myTurn && think.current.ply !== ply) {
    const left = remaining(clock, turn);
    think.current = {
      ply,
      ms: isFree(clock, ply) ? 300 : botThink(clock, left, Math.floor(ply / 2)),
    };
  }
  /** Time to charge the side on the move. The bot is charged what it appears to think, never the engine's own time. */
  const used = () => (myTurn ? spent(timer.current) : Math.min(spent(timer.current), think.current.ms));
  const left = (side: Color) => (frozen.current ? frozen.current[side]
    : !clock || fallen.current === side ? 0 : remaining(clock, side, side === turn ? used() : 0));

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
    // Read the clocks before anything changes; every kind of ending keeps what they show now.
    if (clock) frozen.current = { white: left('white'), black: left('black') };
    abort.current.abort();
    const score = result === '1/2-1/2' ? 0.5 : (result === '1-0') === (g.userColor === 'white') ? 1 : 0;
    const before = ratingOf(store.data.profile, cat).elo;
    const record: GameRecord = {
      id: g.id, t: Date.now(), source: 'bot', userColor: g.userColor, startFen: g.startFen, moves: g.moves,
      white: g.userColor === 'white' ? 'You' : opponentName(g),
      black: g.userColor === 'black' ? 'You' : opponentName(g),
      result, botElo: g.botElo, rated: g.rated, ...(g.bot ? { bot: g.bot } : {}), ...(g.book ? { book: g.book } : {}),
      ...(g.clock ? { control: `${g.clock.base / 1000}+${g.clock.inc / 1000}` } : {}),
      ...(g.clock && g.times ? { clocks: g.times } : {}),
    };
    void recordGame(store, record, g.rated ? score : null, cat);
    const now = ratingOf(store.data.profile, cat).elo;
    const delta = now - before;
    const said = score === 0 ? findBot(g.bot)?.lines.win : score === 1 ? findBot(g.bot)?.lines.lose : undefined;
    setEnding({
      gameId: g.id,
      said,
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
    const opponent = findBot(game.bot) ?? (game.book ? bookOpponent(game.book) : undefined);
    botMove(getEngine(), fen, game.botElo, thinking.signal, delay, opponent).then(
      (uci) => {
        if (thinking.signal.aborted) return;
        const m = tryMove(replay(game.startFen, game.moves).chess, uci);
        if (!m) return;
        const next = pressed();
        if (next === null) return flag();
        play(m.captured ? 'capture' : 'move');
        void save({ moves: [...game.moves, uciOf(m)], ...(next ? { clock: next, times: addTime(game, next[turn]) } : {}) });
      },
      (e: Error) => { if (e.name !== 'AbortError') setError(e.message); },
    );
    return () => { signal.removeEventListener('abort', stop); thinking.abort(); };
  }, [fen, warning, checking, retry, visible]);

  // Grades your move. Declared after the bot's effect, so its search is always first in the queue.
  useEffect(() => {
    const job = toGrade.current;
    if (!job || checking || warning) return;
    toGrade.current = null;
    void grade(job, grading.current.signal).catch(() => {});
  }, [fen, warning, checking]);

  const grade = async (job: { fen: string; uci: string; ply: number }, signal: AbortSignal) => {
    const engine = getEngine();
    const next = replay(job.fen, [job.uci]);
    const nextFen = next.fens[1]!;
    const known = cached(job.fen);
    const before = known && known.lines.length > 1 ? known : await engine.analyse(job.fen, { depth: 10, multipv: 2, signal });
    const end = terminalEval(nextFen);
    const after: Analysis = end ? { ...end, best: '', lines: [] } : await engine.analyse(nextFen, { depth: 10, signal });
    const eco = await loadEco();
    if (signal.aborted) return;
    const reply = job.ply > 0 ? replay(game.startFen, game.moves.slice(0, job.ply)).chess.history({ verbose: true }).at(-1) : null;
    const prev = reply && lastAfter.current
      ? { uci: uciOf(reply), captured: !!reply.captured, drop: winDrop(lastAfter.current, before, me === 'w' ? 'b' : 'w') }
      : undefined;
    lastAfter.current = after;
    setEvalShown(after);
    const { cls } = judge({ fen: job.fen, uci: job.uci, before, after, prev, book: job.ply < 30 && !!eco[posKey(nextFen)] });
    setGraded({
      ply: job.ply, square: job.uci.slice(2, 4), cls,
      text: cls === 'inaccuracy' || cls === 'mistake' || cls === 'blunder'
        ? explain({ fen: job.fen, played: job.uci, before, after, bestPv: before.lines[0]?.pv ?? [before.best], replyPv: after.lines[0]?.pv ?? [] }).text
        : praise(cls, next.sans[0]!, job.fen, before.best),
    });
  };

  const onMove = async (uci: string) => {
    const probe = replay(game.startFen, game.moves).chess;
    const m = tryMove(probe, uci);
    if (!m) return;
    const next = pressed();
    if (next === null) return flag();
    const coachCheck = game.coach && !probe.isGameOver() && (!!clock || baseline.current?.fen === fen);
    const base = baseline.current?.fen === fen ? baseline.current.a : null;
    // Hand the engine to the bot before anything else.
    live.stop();
    grading.current.abort();
    grading.current = new AbortController();
    toGrade.current = aids.feedback ? { fen, uci: uciOf(m), ply } : null;
    setNotice('');
    setGraded(null);
    setView(null);
    setHint(null);
    setError('');
    play(m.captured ? 'capture' : 'move');
    if (coachCheck) setChecking(true);
    void save({ moves: [...game.moves, uciOf(m)], ...(next ? { clock: next, times: addTime(game, next[turn]) } : {}) });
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
    do moves.pop(); while (moves.length > (game.from ?? 0) && turnAt(moves.length) !== me);
    grading.current.abort();
    grading.current = new AbortController();
    toGrade.current = null;
    setGraded(null);
    setView(null);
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
  const offerDraw = async () => {
    setSheet(null);
    offered.current = ply;
    live.stop();
    setHinting(true);
    try {
      const a = await getEngine().analyse(fen, { depth: 12, signal: abort.current.signal });
      // How the position looks from the bot's side.
      const botCp = a.cp * (me === 'w' ? -1 : 1);
      if (botCp <= -150 || (sans.length >= 40 && botCp <= 30)) void finish('1/2-1/2', 'Draw agreed.');
      else setNotice(`${opponentName(game)} declines the draw.`);
    } catch (e) {
      if ((e as Error).name !== 'AbortError') setError((e as Error).message);
    } finally {
      setHinting(false);
    }
  };
  const rematch = () => {
    // A set start is replayed as it was, same colour and still unrated.
    const setUp = isSetUp(game);
    const moves = game.moves.slice(0, game.from ?? 0);
    void store.commit((tx) => {
      tx.current({
        id: newId(), startedAt: Date.now(), userColor: setUp === (game.userColor === 'white') ? 'white' : 'black', botElo: game.botElo, ...(game.bot ? { bot: game.bot } : {}), ...(game.book ? { book: game.book } : {}),
        coach: game.coach, rated: !setUp && !anyAid(tx.profile.settings.aids), startFen: game.startFen, moves, ...(game.from ? { from: game.from } : {}),
        ...(clock ? { clock: newClock({ base: clock.base / 1000, inc: clock.inc / 1000 }, moves.length) } : {}),
      });
    });
  };
  const setAids = (next: Aids) => void store.commit((tx) => { tx.profile.settings.aids = next; });

  const resign = () => {
    setConfirm(false);
    if (!abortable) void finish(me === 'w' ? '0-1' : '1-0', 'You resigned.');
    else {
      abort.current.abort();
      void abandonGame(store);
      go('/play', true);
    }
  };

  // The opponent greets you once, on your first turn.
  const greeting = myTurn && game.moves.length - (game.from ?? 0) <= 1 ? findBot(game.bot)?.lines.start : undefined;
  const status = ending ? (
    <Feedback tone={ending.tone} title={ending.title}>{ending.text}{ending.said && <q class="said">{ending.said}</q>}</Feedback>
  )
    : error ? <Feedback tone="warn" title="Engine problem">{error}</Feedback>
    : warning ? <Feedback tone="warn" title="Take it back?">{warning}</Feedback>
    : view !== null && view < ply ? <Feedback title="Looking back">Tap the latest move or the arrow to return to the game.</Feedback>
    : graded ? (
      <div class="feedback info graded">
        <strong><ClassIcon cls={graded.cls} />{sans[graded.ply]}: {CLASS_NAME[graded.cls]}</strong>
        <p>{graded.text}</p>
      </div>
    )
    : <Feedback title={notice || (checking ? 'Checking your move' : myTurn ? (chess.inCheck() ? 'You are in check' : 'Your move') : 'Thinking')}>
      {greeting ? <q class="said">{greeting}</q> : sans.length || game.startFen !== START_FEN ? '' : 'Start by taking the centre.'}
    </Feedback>;
  const look = (n: number) => setView(n >= ply ? null : Math.max(0, n));

  const canTakeBack = played && myTurn && !checking;
  const actions = ending ? <>
    <Button onClick={() => go(`/analysis/${ending.gameId}`, true)}>Review</Button>
    <Button onClick={rematch}>Rematch</Button>
    <Button variant="primary" onClick={plan.complete ? plan.next : () => go('/play', true)}>{plan.complete ? 'Continue plan' : 'New game'}</Button>
  </> : warning ? <>
    <Button onClick={() => setWarning(null)}>Keep it</Button>
    <Button variant="primary" onClick={takeback}>Take it back</Button>
  </> : error ? <Button onClick={() => { setError(''); setRetry(retry + 1); }}>Try again</Button> : <>
    <Button icon="aids" label="Aids" onClick={() => setSheet('aids')} />
    <Button icon="back" label="Previous move" disabled={at === 0} onClick={() => look(at - 1)} />
    <Button icon="next" label="Next move" disabled={at === ply} onClick={() => look(at + 1)} />
    <Button icon="hint" label="Hint" onClick={() => { setView(null); void askHint(); }} disabled={!myTurn || checking || hinting} />
    <Button icon="undo" label="Undo" onClick={takeback} disabled={!canTakeBack} />
    <Button icon="menu" label="Game menu" onClick={() => setSheet('menu')} />
  </>;

  const canMove = !ending && !warning && !checking && at === ply && (myTurn || !!clock);
  const orientation: Color = flipped ? (game.userColor === 'white' ? 'black' : 'white') : game.userColor;
  const top: Color = orientation === 'white' ? 'black' : 'white';
  const material = captures(game.startFen, game.moves.slice(0, at));
  const row = (side: Color) => (
    <PlayerRow name={side === game.userColor ? 'You' : opponentName(game)} color={side} taken={material.taken[side]} lead={material.lead[side]}
      ms={clock ? left(side) : undefined} active={running && turn === side} />
  );
  const shownLast = gameMoves[at - 1];
  const overlay = marks(shownFen, game.userColor, aids, live.a, live.threat);
  const badge = graded && (at === graded.ply + 1 || at === graded.ply + 2) ? { square: graded.square, cls: graded.cls } : null;
  return (
    <>
      <BoardScreen
        title={opponentName(game)} sub={`${game.rated ? 'Rated' : 'Unrated'}${game.coach ? ', coach mode' : ''}`}
        onBack={() => back('/play')}
        above={<><EvalBar value={evalShown} orientation={orientation} on={aids.bar} />{row(top)}</>}
        board={<Board fen={shownFen} orientation={orientation} lastMove={shownLast ? [shownLast.from, shownLast.to] : null}
          arrows={hint && at === ply ? [hint] : []} movable={canMove ? game.userColor : false} premove={!!clock && at === ply}
          onMove={(u) => void onMove(u)}>
          <Overlay orientation={orientation} {...overlay} badge={badge} />
          {game.blind && !ending && <Blindfold />}
        </Board>}
        below={row(top === 'white' ? 'black' : 'white')}
        panel={<>{sans.length > 0 && <MoveStrip startFen={game.startFen} sans={sans} at={at} onPick={look} />}{status}</>}
        actions={actions}
      />
      {sheet === 'aids' && (
        <AidsSheet aids={aids} rated={game.rated && !ending} onUnrate={() => void save({ rated: false })} onChange={setAids} onClose={() => setSheet(null)} />
      )}
      {sheet === 'menu' && (
        <Sheet title="Game" onClose={() => setSheet(null)}>
          <Button onClick={() => { setFlipped(!flipped); setSheet(null); }}>Flip board</Button>
          <BlindfoldSwitch on={!!game.blind} onChange={() => { void save(game.blind ? { blind: false } : { blind: true, rated: false }); setSheet(null); }} />
          <Button disabled={!myTurn || ply - offered.current < 10} onClick={() => void offerDraw()}>Offer draw</Button>
          <Button variant="danger" onClick={() => { setSheet(null); setConfirm(true); }}>{abortable ? 'Abort' : 'Resign'}</Button>
        </Sheet>
      )}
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
