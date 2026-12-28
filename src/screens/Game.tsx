import { forget, keep as keepItem } from '../core/owner';
import { useTracks } from '../ui/useTracks';
import { buildCourse } from '../core/course';
import { countedNote } from '../core/ladder';
import { loadedTracks } from '../core/tracks';
import { useEffect, useMemo, useRef, useState } from 'preact/hooks';
import { back, go, store, useStore } from '../app';
import { botAids, coachAidsOf, NO_AIDS, setBotAids, takebacksOf, type GameKind } from '../core/aids';
import { botMove } from '../core/bot';
import { findBot, opponentName } from '../core/bots';
import { bookOpponent } from '../core/path';
import { NAME, posKey, replay, START_FEN, tryMove, uciOf } from '../core/chess';
import { isSetUp } from '../core/odds';
import { CLASS_NAME, isError, judge, praise } from '../core/classify';
import { isUnhinged, linesOf } from '../core/banter';
import { chatEvent, chatLine } from '../core/botChat';
import {
  afterResult, coachElo, demoLine, hints, takeaway, toldBefore, why, TALK, type Draw, type Lesson, type Talk,
} from '../core/coach';
import {
  botThink, clockCategory, flagResult, isFree, newClock, pause, press, remaining, resume, spent, type Timer,
} from '../core/clock';
import { addTime } from '../core/times';
import { getEngine, type Analysis } from '../core/engine';
import { isBook, loadEco, openingName } from '../core/eco';
import { afterReply, explain } from '../core/explain';
import { cached } from '../core/live';
import { gameRating, ratingOf, uncertainty } from '../core/rating';
import { abandonGame, lossOnAbandon, movesMade, newId, recordGame, triesOf } from '../core/record';
import { ratingNow } from '../core/howPlayed';
import { terminalEval, winDrop } from '../core/review';
import { moveSound, play } from '../core/sound';
import { gameBurst } from '../core/cheer';
import { celebrate } from '../ui/Celebrate';
import type { Aids, Color, CurrentGame, Evaluation, Game as GameRecord, MoveClass, Result } from '../core/types';
import { Chess, type Square } from 'chess.js';
import { anyAid } from '../ui/AidsSheet';
import { Blindfold } from '../ui/Blindfold';
import { ClassIcon } from '../ui/badges';
import { useBanter } from '../ui/Banter';
import { Board, type Arrow } from '../ui/Board';
import { Button, Sheet } from '../ui/common';
import { EvalBar, evalText } from '../ui/EvalBar';
import { BarButton, Bubble, GameBar, GameFrame, Status, useOpening } from '../ui/GameFrame';
import { MoveNav } from '../ui/MoveNav';
import { GameOptions } from '../ui/GameOptions';
import { GameOver, type Over } from '../ui/GameOver';
import { dropReview } from '../ui/reviewJob';
import { Overlay } from '../ui/Overlay';
import { Spoken } from '../ui/Speak';
import { usePlanStep } from '../ui/PlanNext';
import { useCoach } from '../ui/useCoach';
import { captures } from '../ui/PlayerRow';
import { ConfirmBar } from '../ui/ConfirmBar';
import { useConfirm } from '../ui/useConfirm';
import { marks, useLive } from '../ui/useLive';
import { useAwake } from '../ui/useAwake';

interface Ending extends Over { gameId: string; /** The opponent's parting line. */ said?: string }
/** What the coach holds up before the bot replies. */
interface Warning {
  text: string; cls: MoveClass; san: string; square: string; best: string; ply: number; reply?: Draw; line?: string[];
  /** The reason with the better move named and, in a quiet coach game, the look it came from, for when the move is kept. */
  full?: string; after?: Analysis;
}
/** The better line being played out on the board. */
interface Demo { from: string; steps: ReturnType<typeof demoLine>; i: number }

/** The game whose board is turned round, so that it still is after a look at another page. */
let turned = '';

const CATEGORY_NAME = { none: 'Play', bullet: 'Bullet', blitz: 'Blitz', rapid: 'Rapid' };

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
  const [warning, setWarning] = useState<Warning | null>(null);
  const [checking, setChecking] = useState(false);
  const [hinting, setHinting] = useState(false);
  /** A hint or the better move, shown on the position after `ply` moves. */
  const [hint, setHint] = useState<(Arrow & { ply: number }) | null>(null);
  /** Help asked for in a rated game, waiting for a yes: it stops the game counting. */
  const [asking, setAsking] = useState<{ label: string; act: 'undo' | 'hint' } | { label: string; act: 'show'; from: number; best: string } | null>(null);
  const [card, setCard] = useState(true);
  const [error, setError] = useState('');
  const [retry, setRetry] = useState(0);
  const [confirm, setConfirm] = useState(false);
  const [visible, setVisible] = useState(document.visibilityState === 'visible');
  const [, tick] = useState(0);
  const abort = useRef(new AbortController());
  const baseline = useRef<{ fen: string; a: Promise<Analysis> } | null>(null);
  const plan = usePlanStep('game');
  // The lesson files tell which steps of the ladder are passed, when the game comes to be filed.
  useTracks();
  const { profile, games } = useStore().data;
  const settings = profile.settings;
  // A game with the coach: it talks, grades every move and lets you try again.
  const lesson = !!game.lesson && !game.rated;
  const talk: Talk = settings.coachTalk ?? 'key';
  // In an unrated coach game the coach shows the evaluation, threats and a grade for each move.
  const coaching = game.coach && !game.rated && !lesson;
  const kind: GameKind = game.coach ? 'coach' : 'bots';
  const takebacks = takebacksOf(settings)[kind];
  // A rated game shows no help, whatever is switched on elsewhere.
  const aids: Aids = game.rated ? NO_AIDS : coaching || lesson ? coachAidsOf(settings) : botAids(settings);
  const [sheet, setSheet] = useState(false);
  const [flipped, setFlipped] = useState(turned === game.id);
  const [view, setView] = useState<number | null>(null);
  const [notice, setNotice] = useState('');
  const offered = useRef(-99);
  const [graded, setGraded] = useState<{ ply: number; square: string; cls: MoveClass; text: string; best: string; notable?: boolean; line?: string[] } | null>(null);
  /** How far into the three hints you are on the position after `ply` moves. */
  const [step, setStep] = useState<{ ply: number; level: number; all: ReturnType<typeof hints> } | null>(null);
  const [demo, setDemo] = useState<Demo | null>(null);
  /** The graded move whose reason was asked for again. */
  const [reread, setReread] = useState(-1);
  /** Misses in a row on each of your turns. */
  const misses = useRef(new Map<number, number>());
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

  const banter = useBanter(game, { ready: myTurn && !checking && !warning && !chess.isGameOver(), visible, feedback: aids.feedback, graded, ended: !!ending });

  // The clock runs only while someone is really on the move and the screen is in view.
  const running = !!clock && !ending && !isFree(clock, ply) && !chess.isGameOver() && visible
    && !warning && !checking && !hinting && !error && !banter?.paused;

  const at = view === null ? ply : Math.min(view, ply);
  const shownFen = fens[at]!;
  const liveFen = (myTurn || !!ending) && !checking && !warning && !hinting ? shownFen : null;
  // In a coach game the coach does its own looking; only suggestions still need the live search.
  const live = useLive(liveFen, lesson ? { bar: false, threats: false, feedback: false, suggest: aids.suggest } : aids);
  const coach = useCoach(game, fen, lesson && myTurn && !checking && !warning && !ending && !chess.isGameOver(), talk);
  useEffect(() => { if (live.a) setEvalShown(live.a); }, [live.a]);
  useEffect(() => { if (coach.now) setEvalShown(coach.now); }, [coach.now]);
  useEffect(() => {
    if (!demo) return;
    const t = setTimeout(() => setDemo(demo.i < demo.steps.length ? { ...demo, i: demo.i + 1 } : null), demo.i < demo.steps.length ? 900 : 1600);
    return () => clearTimeout(t);
  }, [demo]);
  useEffect(() => () => grading.current.abort(), []);
  useAwake(!ending && visible);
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

  useEffect(() => () => {
    abort.current.abort();
    // The review carries on only if its own screen is what comes next.
    if (!location.hash.startsWith('#/analysis/')) dropReview();
  }, []);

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
    const mineNow = ratingNow(store.data.profile, cat);
    const before = mineNow.myElo;
    const record: GameRecord = {
      ...triesOf(g), ...mineNow,
      id: g.id, t: Date.now(), source: 'bot', userColor: g.userColor, startFen: g.startFen, moves: g.moves,
      white: g.userColor === 'white' ? 'You' : opponentName(g),
      black: g.userColor === 'black' ? 'You' : opponentName(g),
      result, botElo: g.botElo, rated: g.rated, ...(g.bot ? { bot: g.bot } : {}), ...(g.book ? { book: g.book } : {}),
      ...(g.clock ? { control: `${g.clock.base / 1000}+${g.clock.inc / 1000}` } : {}),
      ...(g.clock && g.times ? { clocks: g.times } : {}),
    };
    void recordGame(store, record, g.rated ? score : null, cat);
    // The steps of the ladder this game has just counted for.
    const counted = Object.entries(store.data.profile.steps ?? {}).filter(([, s]) => s.game?.id === g.id).map(([to]) => to);
    const now = ratingOf(store.data.profile, cat).elo;
    const delta = now - before;
    const lines = linesOf(findBot(g.bot), store.data.profile.settings.swear !== false);
    const chat = store.data.profile.settings.botChat !== false;
    const said = !chat ? undefined : score === 0 ? lines?.win : score === 1 ? lines?.lose : undefined;
    const learned = g.lesson ? takeaway((g.causes ?? []) as Lesson[], movesMade(g)) : null;
    if (g.lesson && movesMade(g) >= 2) void store.commit((tx) => { tx.profile.coachRun = afterResult(tx.profile.coachRun, score); });
    const note = countedNote(store.data.profile, buildCourse(store.data.profile, loadedTracks()).stops, counted.map(Number), g.bot, score)
      ?? (g.step && g.rated && score === 0 ? 'Not this time. The review shows where it turned.' : undefined);
    setDemo(null);
    setStep(null);
    setSheet(false);
    setConfirm(false);
    setView(null);
    setEnding({
      gameId: g.id, said: learned?.text ?? said, result, me: g.userColor, how: text,
      ...(learned ? { lesson: { text: learned.text, button: learned.button, go: learned.path ? () => go(learned.path!) : undefined } } : {}),
      ...(note ? { note } : {}),
      rating: g.rated ? { label: `${CATEGORY_NAME[cat]} rating`, now, delta, sure: uncertainty(ratingOf(store.data.profile, cat)) } : null,
    });
    const burst = gameBurst(counted.length, g.rated, score);
    // A big burst brings its own sound.
    if (!(burst && celebrate(burst) && burst === 'big')) play(score === 0 ? 'fail' : score === 1 ? 'success' : 'end');
    const name = openingName(await loadEco(), replay(g.startFen, g.moves).fens);
    const saved = store.data.games[g.id];
    if (name && saved) void store.commit((tx) => tx.game({ ...saved, opening: name }));
  };

  const flag = () => {
    if (!clock) return;
    fallen.current = turn;
    const result = flagResult(fen, turn);
    void finish(result, result === '1/2-1/2' ? 'time ran out, but there is not enough material to mate' : 'on time',
      { clock: { ...clock, [turn]: 0, used: 0 } });
  };

  // Run the timer from timestamps; the interval only redraws and watches the flag.
  const watch = useRef(() => {});
  watch.current = () => {
    if (!running || timer.current.ply !== ply || timer.current.since === null) return;
    keepItem(BEAT, JSON.stringify({ id: game.id, ply, used: spent(timer.current) }));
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
      keepItem(BEAT, JSON.stringify({ id: game.id, ply: at, used: timer.current.used }));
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
      void finish(chess.turn() === 'w' ? '0-1' : '1-0', 'by checkmate');
      return;
    }
    if (chess.isDraw()) {
      void finish('1/2-1/2', chess.isStalemate() ? 'by stalemate' : chess.isThreefoldRepetition() ? 'by threefold repetition' : chess.isInsufficientMaterial() ? 'not enough material to mate' : 'by the fifty move rule');
      return;
    }
    if (warning || checking) return;
    const signal = abort.current.signal;
    if (myTurn) {
      // With a clock nothing is analysed on your time.
      if (lesson) void coach.look(fen).catch(() => {});
      else if (game.coach && !clock && baseline.current?.fen !== fen) {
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
    // The coach has just graded your move, so it answers without a pause of its own.
    const delay = clock ? Math.max(0, think.current.ms - spent(timer.current)) : lesson ? 120 : undefined;
    const opponent = findBot(game.bot) ?? (game.book ? bookOpponent(game.book) : undefined);
    botMove(getEngine(), fen, game.botElo, thinking.signal, delay, opponent).then(
      (uci) => {
        if (thinking.signal.aborted) return;
        const m = tryMove(replay(game.startFen, game.moves).chess, uci);
        if (!m) return;
        const next = pressed();
        if (next === null) return flag();
        play(moveSound(m.san));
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
    const { cls } = judge({ fen: job.fen, uci: job.uci, before, after, prev, book: job.ply < 30 && isBook(eco, posKey(nextFen)) });
    setGraded({
      ply: job.ply, square: job.uci.slice(2, 4), cls, best: before.best,
      text: cls === 'inaccuracy' || cls === 'mistake' || cls === 'blunder'
        ? explain({ fen: job.fen, played: job.uci, before, after, bestPv: before.lines[0]?.pv ?? [before.best], replyPv: after.lines[0]?.pv ?? [] }).text
        : praise(cls, next.sans[0]!, job.fen, before.best) || why(cls, before, job.fen, job.uci, toldBefore(game.startFen, game.moves, job.ply)),
    });
  };

  const onMove = async (uci: string) => {
    const probe = replay(game.startFen, game.moves).chess;
    const m = tryMove(probe, uci);
    if (!m) return;
    const next = pressed();
    if (next === null) return flag();
    const coachCheck = !lesson && game.coach && !probe.isGameOver() && (!!clock || baseline.current?.fen === fen);
    const base = baseline.current?.fen === fen ? baseline.current.a : null;
    // Hand the engine to the bot before anything else.
    live.stop();
    grading.current.abort();
    grading.current = new AbortController();
    toGrade.current = aids.feedback && !lesson ? { fen, uci: uciOf(m), ply } : null;
    setStep(null);
    setDemo(null);
    setNotice('');
    setGraded(null);
    setView(null);
    setHint(null);
    setError('');
    play(moveSound(m.san));
    if (coachCheck || lesson) setChecking(true);
    void save({ moves: [...game.moves, uciOf(m)], ...(next ? { clock: next, times: addTime(game, next[turn]) } : {}) });
    if (lesson) return judgeLesson(fen, uciOf(m), m.san, m.to);
    if (!coachCheck) return;
    try {
      const signal = abort.current.signal;
      const before = await (base ?? getEngine().analyse(fen, { movetime: 400, signal }));
      if (uci === before.best) return;
      const after = await getEngine().analyse(probe.fen(), { movetime: 300, signal });
      const sign = me === 'w' ? 1 : -1;
      const clamp = (cp: number) => Math.max(-1500, Math.min(1500, cp));
      const loss = (clamp(before.cp) - clamp(after.cp)) * sign;
      // Skip slips that leave the result unchanged, such as a slower win.
      if (loss >= 200 && winDrop(before, after, me) >= 8 && uci !== before.best) {
        const { cls } = judge({ fen, uci: uciOf(m), before, after });
        const found = explain({
          fen, played: uci, before, after, bestPv: before.lines[0]?.pv ?? [before.best], replyPv: after.lines[0]?.pv ?? [],
        });
        setWarning({ cls: isError(cls) ? cls : 'inaccuracy', san: m.san, square: m.to, best: before.best, ply, text: found.hint, full: found.text, after });
      }
    } catch (e) {
      if ((e as Error).name !== 'AbortError') setError((e as Error).message);
    } finally {
      setChecking(false);
    }
  };

  const judgeLesson = async (from: string, uci: string, san: string, square: string) => {
    try {
      const j = await coach.grade(from, uci, ply);
      setEvalShown(j.after);
      const best = j.line[0] ?? '';
      setGraded({ ply, square, cls: j.cls, text: j.text, best, notable: j.notable, line: j.line });
      if (j.cause) void save({ causes: [...(store.data.current?.causes ?? []), j.cause] });
      if (j.stop) setWarning({ cls: j.cls, san, square, best, ply, text: j.text, full: j.full, reply: j.reply, line: j.line });
      else misses.current.delete(ply);
    } catch (e) {
      if ((e as Error).name !== 'AbortError') setError((e as Error).message);
    } finally {
      setChecking(false);
    }
  };

  /** Plays the better line out from the position before the move after `from` moves. */
  const showLine = (from: number, line: string[]) => {
    const start = fens[from]!;
    const steps = demoLine(start, line);
    if (!steps.length) return;
    if (from === ply) gaveAway(start);
    setDemo({ from: start, steps, i: 0 });
  };

  /** The next of the three hints: the idea, then the piece, then the move. */
  const nextHint = async () => {
    setView(null);
    if (step?.ply === ply) return setStep({ ...step, level: Math.min(step.level + 1, step.all.length) });
    setHinting(true);
    try {
      const a = await coach.look(fen);
      setStep({ ply, level: 1, all: hints(fen, a.lines[0]?.pv ?? [a.best]) });
    } catch (e) {
      if ((e as Error).name !== 'AbortError') setError((e as Error).message);
    } finally {
      setHinting(false);
    }
  };

  /** The app has just shown the whole move for a position nothing has been played from. */
  const gaveAway = (shown: string) => void store.commit((tx) => {
    const c = tx.data.current;
    if (c?.id !== game.id || c.helped?.includes(shown) || c.tries?.some((t) => t.fen === shown)) return;
    tx.current({ ...c, helped: [...(c.helped ?? []), shown] });
  });

  const takeback = () => {
    setDemo(null);
    setStep(null);
    // After a second miss on the same move, offer the idea without being asked.
    if (lesson && warning) {
      const n = (misses.current.get(warning.ply) ?? 0) + 1;
      misses.current.set(warning.ply, n);
      if (n >= 2) {
        const at = warning.ply;
        const before = fens[at]!;
        void coach.look(before).then((a) => setStep({ ply: at, level: 1, all: hints(before, a.lines[0]?.pv ?? [a.best]) }), () => {});
      }
    }
    const moves = [...game.moves];
    const firstTurn = game.startFen.split(' ')[1];
    const turnAt = (n: number) => (n % 2 === 0 ? firstTurn : firstTurn === 'w' ? 'b' : 'w');
    do moves.pop(); while (moves.length > (game.from ?? 0) && turnAt(moves.length) !== me);
    // How your move was first played still counts towards how you played.
    const undone = game.moves[moves.length];
    const tries = undone && turnAt(moves.length) === me ? [...(game.tries ?? []), { fen: fens[moves.length]!, uci: undone }] : game.tries;
    grading.current.abort();
    grading.current = new AbortController();
    toGrade.current = null;
    setGraded(null);
    setView(null);
    baseline.current = null;
    setWarning(null);
    setHint(null);
    forget(BEAT);
    timer.current = { used: 0, since: null, ply: -1 };
    void save({ moves, rated: false, ...(tries ? { tries } : {}), ...(clock ? { clock: { ...clock, used: 0, ply: moves.length } } : {}) });
  };

  const askHint = async () => {
    void save({ rated: false });
    setView(null);
    setHinting(true);
    try {
      const a = await getEngine().analyse(fen, { movetime: 700, signal: abort.current.signal });
      setHint({ from: a.best.slice(0, 2), color: 'blue', ply });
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
    setSheet(false);
    offered.current = ply;
    live.stop();
    setHinting(true);
    try {
      const a = await getEngine().analyse(fen, { depth: 12, signal: abort.current.signal });
      // How the position looks from the bot's side.
      const botCp = a.cp * (me === 'w' ? -1 : 1);
      if (botCp <= -150 || (sans.length >= 40 && botCp <= 30)) void finish('1/2-1/2', 'by agreement');
      else setNotice(`${opponentName(game)} declines the draw.`);
    } catch (e) {
      if ((e as Error).name !== 'AbortError') setError((e as Error).message);
    } finally {
      setHinting(false);
    }
  };
  const rematch = () => {
    dropReview();
    // A set start is replayed as it was, same colour and still unrated.
    const setUp = isSetUp(game);
    const moves = game.moves.slice(0, game.from ?? 0);
    void store.commit((tx) => {
      tx.current({
        id: newId(), startedAt: Date.now(), userColor: setUp === (game.userColor === 'white') ? 'white' : 'black', botElo: game.botElo, ...(game.bot ? { bot: game.bot } : {}), ...(game.book ? { book: game.book } : {}),
        ...(game.lesson ? { botElo: tx.profile.settings.strength ?? coachElo(ratingOf(tx.profile, 'none').elo, tx.profile.coachRun), lesson: true } : {}),
        coach: game.coach, rated: !game.lesson && !setUp && (!!game.coach || !anyAid(botAids(tx.profile.settings))), startFen: game.startFen, moves, ...(game.from ? { from: game.from } : {}),
        ...(clock ? { clock: newClock({ base: clock.base / 1000, inc: clock.inc / 1000 }, moves.length) } : {}),
      });
    });
  };
  /** A switch in Options changes what this kind of game starts with from now on. */
  const setAid = (key: keyof Aids, on: boolean) => void store.commit((tx) => {
    const s = tx.profile.settings;
    if (game.coach) s.coachAids = { ...coachAidsOf(s), [key]: on };
    else setBotAids(s, { ...botAids(s), [key]: on });
  });

  const resign = () => {
    setConfirm(false);
    if (!abortable) void finish(me === 'w' ? '0-1' : '1-0', 'by resignation');
    else {
      abort.current.abort();
      void abandonGame(store);
      go('/play', true);
    }
  };

  const look = (n: number) => { setView(n >= ply ? null : Math.max(0, n)); };
  /** What the opponent is threatening now, kept while an earlier position is looked at. */
  const threatened = useRef<{ fen: string; to: string; mate: boolean } | null>(null);
  /** The better move on the board it applied to. */
  const reveal = (from: number, best: string) => {
    setHint({ from: best.slice(0, 2), to: best.slice(2, 4), color: 'blue', ply: from });
    setView(from);
  };
  const show = (from: number, best: string) => {
    // Where the move stands, seeing the better one helps with nothing, so it costs nothing.
    if (!game.rated || ending || !takebacks) return reveal(from, best);
    setAsking({ label: 'Show the better move', act: 'show', from, best });
  };
  const askUndo = () => (game.rated ? setAsking({ label: 'Undo the move', act: 'undo' }) : takeback());
  const goAhead = () => {
    if (!asking) return;
    setAsking(null);
    if (asking.act === 'show') { void save({ rated: false }); reveal(asking.from, asking.best); }
    else if (asking.act === 'undo') takeback();
    else void askHint();
  };
  const keep = () => {
    // The verdict you were warned with stands: a second look must not call the same move something else.
    const job = toGrade.current;
    if (job && warning?.full && warning.after && job.ply === warning.ply) {
      toGrade.current = null;
      lastAfter.current = warning.after;
      setEvalShown(warning.after);
      setGraded({ ply: warning.ply, square: warning.square, cls: warning.cls, best: warning.best, text: warning.full });
    }
    // The move stands, so what is left on screen about it keeps the whole reason.
    const whole = !takebacks && warning?.full;
    if (whole) setGraded((g) => (g && g.ply === warning.ply ? { ...g, text: whole } : g));
    setWarning(null); setView(null); setHint(null); setDemo(null);
    if (lesson) misses.current.delete(ply - 1);
  };

  const bot = findBot(game.bot);
  const oppName = bot?.name ?? (lesson ? 'Coach' : 'Practice bot');
  const oppFace = game.bot ?? 'coach';
  const openingHere = useOpening(fens);
  const note = lesson && myTurn && !checking && !ending ? coach.note : null;
  const urgent = note && (note.kind === 'check' || note.kind === 'threat' || note.kind === 'tactic');
  const hinted = step && step.ply === ply && myTurn && !checking && !warning ? step : null;
  // The last hint names the move, and suggestion arrows draw it.
  const told = (!!hinted && hinted.level >= hinted.all.length) || (aids.suggest && !!live.a && myTurn && at === ply && !ending);
  useEffect(() => { if (told) gaveAway(fen); }, [told, fen]);
  /** What is said about your move, once it has been answered, names no capture that can no longer happen. */
  const nowSays = (g: { ply: number; text: string }) => (ply >= g.ply + 2 ? afterReply(g.text, fen) : g.text);
  const lastWasSlip = lesson && graded && (isError(graded.cls) || graded.cls === 'inaccuracy') && graded.ply === ply - 2;
  const slip = coaching && graded && (isError(graded.cls) || graded.cls === 'inaccuracy') && !ending ? graded : null;
  const showing = hint && hint.to && at === hint.ply ? hint : null;
  if (at === ply) threatened.current = live.threat ? { fen, to: live.threat.to, mate: live.threat.mate } : null;
  const threat = coaching && aids.threats && myTurn && !checking && threatened.current?.fen === fen ? threatened.current : null;
  const attacked = threat && new Chess(fen).get(threat.to as Square);
  const turnText = checking ? 'Checking your move' : myTurn ? (chess.inCheck() ? 'You are in check' : 'Your move') : 'Thinking';
  const result = <Button onClick={() => setCard(true)}>Result</Button>;
  const endTitle = !ending ? '' : ending.result === '1/2-1/2' ? 'Draw' : (ending.result === '1-0') === (me === 'w') ? 'You won' : 'You lost';

  const gradeBubble = (cls: MoveClass, san: string, text: string) => {
    // With move feedback on, an unhinged opponent gives it themselves.
    const they = aids.feedback && !warning && banter?.chat ? banter : null;
    const bubble = <Bubble who={they ? oppFace : 'coach'} tone={isError(cls) ? 'bad' : cls === 'inaccuracy' ? 'warn' : 'good'}
      title={<><ClassIcon cls={cls} />{san}: {CLASS_NAME[cls]}</>}>{they ? they.graded(text, isError(cls) || cls === 'inaccuracy') : text}</Bubble>;
    return they ? <>{they.tap(bubble)}</> : bubble;
  };
  /** The opponent's own remark, moved on by captures. */
  const remark = () => {
    const event = chatEvent(game.startFen, game.moves, me === 'w' ? 'b' : 'w', game.from ?? 0);
    const swear = settings.swear !== false;
    if (event && !isUnhinged(bot)) return chatLine(bot?.style, event.kind, event.ply, swear);
    return linesOf(bot, swear)?.start ?? (game.startFen === START_FEN && !game.from ? 'Good luck. Start by taking the centre.' : 'Good luck.');
  };

  /** What the coach is saying now, so that it can be read aloud. */
  let spokenText = '';
  const say = (text: string) => { spokenText = text; return text; };
  const lessonMessage = () => {
    const chip = (g: NonNullable<typeof graded>) => (
      <button type="button" class="grade-chip" aria-label={`Why ${sans[g.ply]} was ${CLASS_NAME[g.cls]}`} onClick={() => setReread(reread === g.ply ? -1 : g.ply)}>
        <ClassIcon cls={g.cls} />{sans[g.ply]} {CLASS_NAME[g.cls]}
      </button>
    );
    if (demo) return <Bubble who="coach" title="A better line">{say(`Watch: ${demo.steps.map((x) => x.san).join(' ')}.`)}</Bubble>;
    if (warning) return gradeBubble(warning.cls, warning.san, say((!takebacks && warning.full) || warning.text));
    if (checking) return <div class="late"><Bubble who="coach" title="Looking at your move" /></div>;
    if (notice) return <Status title={notice} text={turnText} />;
    if (hinted) {
      const h = hinted.all[hinted.level - 1];
      if (h) return <Bubble who="coach" title={`Hint ${hinted.level} of ${hinted.all.length}`}>{say(h.text)}</Bubble>;
    }
    // "Only mistakes" keeps quiet about sound moves; the badge on the board still grades them.
    const last = graded && sans[graded.ply] && (talk !== 'mistakes' || isError(graded.cls) || graded.cls === 'inaccuracy') ? graded : null;
    // Your last move's reason holds the bubble while they think, and after when it matters more than a plan.
    const reason = last && nowSays(last) && (reread === last.ply || (!urgent && (!note || last.notable || lastWasSlip)));
    if (last && (reason || (!note && !myTurn))) return gradeBubble(last.cls, sans[last.ply]!, say(nowSays(last)));
    if (note) {
      return <Bubble who="coach" tone={urgent ? 'warn' : undefined} title={<>{note.kind === 'check' ? 'Your move' : turnText}{last && chip(last)}</>}>{say(note.text)}</Bubble>;
    }
    if (last) return gradeBubble(last.cls, sans[last.ply]!, say(nowSays(last)));
    if (movesMade(game) < 1 && myTurn) {
      return <Bubble who="coach" title={turnText}>{say(talk === 'mistakes' ? 'I will only step in when a move goes wrong.'
        : talk === 'every' ? 'I will talk you through each move.' : 'I will speak up when something matters.')}</Bubble>;
    }
    return <Status title={turnText} />;
  };

  const message = () => {
    if (ending) return <Bubble who={game.coach ? 'coach' : oppFace} title={`${endTitle} ${ending.how}`} action={result}>{ending.said}</Bubble>;
    if (error) return <Status title="Engine problem" text={error} />;
    if (lesson) return lessonMessage();
    // With no way to take the move back there is nothing to puzzle over, so the whole reason is given.
    if (warning) return gradeBubble(warning.cls, warning.san, showing ? `The arrow shows the better move from before ${warning.san}.`
      : (!takebacks && warning.full) || warning.text);
    if (showing && graded) return gradeBubble(graded.cls, sans[graded.ply]!, `The arrow shows the better move from before ${sans[graded.ply]}.`);
    if (notice) return <Status title={notice} text={turnText} />;
    if (slip && !checking) return gradeBubble(slip.cls, sans[slip.ply]!, nowSays(slip));
    if (threat) {
      return <Bubble who="coach" tone="warn" title="Careful">{threat.mate ? 'They are threatening checkmate.'
        : attacked ? `Your ${NAME[attacked.type]} on ${threat.to} is under threat.` : `Look at what they can do on ${threat.to}.`}</Bubble>;
    }
    if (graded && !checking && !banter?.fresh) return gradeBubble(graded.cls, sans[graded.ply]!, nowSays(graded));
    if (banter?.chat && banter.stale) return <Status title={turnText} text={openingHere} />;
    if (banter?.chat) return banter.bubble(game.coach && game.rated && movesMade(game) < 1
      ? <Button onClick={() => void save({ rated: false })}>Full help, unrated</Button> : undefined);
    if (game.coach) {
      const start = movesMade(game) < 1;
      return <Bubble who="coach" title={turnText}
        action={game.rated && start ? <Button onClick={() => void save({ rated: false })}>Full help, unrated</Button> : undefined}>
        {start ? (game.rated ? 'I only step in after a big mistake.' : aids.feedback ? 'I will grade each of your moves.' : 'I will step in after a big mistake.')
          : openingHere || (game.rated ? 'I am watching for big mistakes.' : '')}
      </Bubble>;
    }
    return settings.botChat !== false ? <Bubble who={oppFace}>{remark()}</Bubble> : <Status title={turnText} text={openingHere} />;
  };

  const canTakeBack = played && myTurn && !checking;
  const options = <BarButton icon="menu" label="Options" onClick={() => setSheet(true)} />;
  const bar = ending ? <>
    <BarButton icon="search" label="Review" accent onClick={() => go(`/analysis/${ending.gameId}`, true)} />
    <BarButton icon="refresh" label="Rematch" onClick={rematch} />
    <BarButton icon="plus" label={plan.complete ? 'Continue' : 'New game'} onClick={plan.complete ? plan.next : () => go('/play', true)} />
  </> : warning ? <>
    {options}
    <BarButton icon="eye" label={lesson ? 'Show me' : 'Show'} disabled={!!demo}
      onClick={() => (lesson ? showLine(warning.ply, warning.line ?? [warning.best]) : show(warning.ply, warning.best))} />
    {takebacks && <BarButton icon="undo" label={lesson ? 'Try again' : 'Retry'} accent onClick={askUndo} />}
    <BarButton icon="check" label={lesson || !takebacks ? 'Play on' : 'Keep it'} accent={!takebacks} onClick={keep} />
  </> : error ? <>
    {options}
    <BarButton icon="refresh" label="Try again" accent onClick={() => { setError(''); setRetry(retry + 1); }} />
  </> : slip ? <>
    {options}
    <BarButton icon="eye" label="Show" disabled={!slip.best} onClick={() => show(slip.ply, slip.best)} />
    {takebacks && <BarButton icon="undo" label="Retry" accent disabled={checking || slip.ply < (game.from ?? 0)} onClick={askUndo} />}
  </> : lesson && lastWasSlip && graded?.line && !hinted ? <>
    {options}
    <BarButton icon="hint" label="Hint" disabled={!myTurn || checking || hinting} onClick={() => void nextHint()} />
    <BarButton icon="eye" label="Show me" disabled={!!demo || checking} onClick={() => showLine(graded.ply, graded.line!)} />
    {takebacks && <BarButton icon="undo" label="Undo" disabled={!canTakeBack} onClick={askUndo} />}
  </> : <>
    {options}
    <BarButton icon="hint" label="Hint" disabled={!myTurn || checking || hinting || (!!hinted && hinted.level >= hinted.all.length)}
      onClick={() => (lesson ? void nextHint() : game.rated ? setAsking({ label: 'Show a hint', act: 'hint' }) : void askHint())} />
    {lesson && hinted && hinted.level >= hinted.all.length && <BarButton icon="eye" label="Show me" disabled={!!demo}
      onClick={() => void coach.look(fen).then((a) => showLine(ply, a.lines[0]?.pv ?? [a.best]), () => {})} />}
    {takebacks && <BarButton icon="undo" label="Undo" disabled={!canTakeBack} onClick={askUndo} />}
  </>;

  const canMove = !ending && !warning && !checking && !demo && at === ply && (myTurn || !!clock);
  const held = useConfirm(fen, canMove && myTurn, (u) => void onMove(u));
  // The line being shown takes over the board until it is done.
  const demoFen = demo ? (demo.i ? demo.steps[demo.i - 1]!.fen : demo.from) : null;
  const demoLast = demo?.i ? demo.steps[demo.i - 1]! : null;
  const orientation: Color = flipped ? (game.userColor === 'white' ? 'black' : 'white') : game.userColor;
  const top: Color = orientation === 'white' ? 'black' : 'white';
  const material = captures(game.startFen, game.moves.slice(0, at));
  const myRating = gameRating(ratingOf(profile, cat));
  const row = (side: Color) => (
    <GameBar who={side === game.userColor ? 'you' : oppFace} name={side === game.userColor ? 'You' : oppName}
      rating={side === game.userColor ? myRating : game.botElo} color={side} taken={material.taken[side]} lead={material.lead[side]}
      ms={clock ? left(side) : undefined} active={running && turn === side} />
  );
  const shownLast = gameMoves[at - 1];
  const pointing: Draw | undefined = warning?.reply ?? (hinted ? hinted.all[hinted.level - 1]?.draw : note?.draw);
  const overlay = marks(shownFen, game.userColor, aids, live.a, lesson ? null : live.threat);
  const drawn = lesson && pointing && !demo && at === ply && (pointing.color !== 'red' || aids.threats) ? [pointing] : [];
  const marked = demo ? null : warning ?? graded;
  const badge = marked && (at === marked.ply + 1 || (marked === graded && at === marked.ply + 2)) ? { square: marked.square, cls: marked.cls } : null;
  const mode = `${game.rated ? (clock ? `Rated ${CATEGORY_NAME[cat].toLowerCase()}` : 'Rated') : 'Unrated'}${lesson ? ', coach game' : game.coach ? (game.rated ? ', quiet coach' : ', with coach') : ''}`;
  return (
    <>
      <GameFrame talk
        title={oppName} sub={mode} onBack={() => back('/play')}
        right={<Button variant="ghost" icon={settings.sound ? 'speaker' : 'mute'} label={settings.sound ? 'Turn sound off' : 'Turn sound on'}
          onClick={() => void store.commit((tx) => { tx.profile.settings.sound = !settings.sound; })} />}
        nav={<MoveNav startFen={game.startFen} sans={sans} at={at} live={ply} onPick={look} empty={openingHere}
          chip={aids.bar && evalShown && !warning ? evalText(evalShown) : undefined} />}
        past={at < ply && !showing} present={at < ply ? () => setView(null) : undefined}
        top={row(top)}
        board={<>
          {aids.bar && <div class="gf-eval"><EvalBar value={evalShown} orientation={orientation} on quiet={!!warning} /></div>}
          <Board game fen={demoFen ?? held.preview ?? shownFen} orientation={orientation}
            lastMove={demo ? (demoLast ? [demoLast.from, demoLast.to] : null) : held.uci ? [held.uci.slice(0, 2), held.uci.slice(2, 4)] : shownLast ? [shownLast.from, shownLast.to] : null}
            arrows={demo || held.uci ? [] : hint && at === hint.ply ? [hint] : drawn as Arrow[]} movable={canMove && !held.uci ? game.userColor : false} premove={!!clock && at === ply && !held.uci}
            onMove={held.onMove}>
            <Overlay orientation={orientation} {...(demo || held.uci ? {} : overlay)} badge={held.uci ? null : badge} />
            {game.blind && !ending && <Blindfold />}
          </Board>
        </>}
        bottom={row(top === 'white' ? 'black' : 'white')}
        message={<>{message()}{banter?.chat && !warning ? banter.speech : game.coach && <Spoken text={lesson ? spokenText : warning?.text ?? (graded ? nowSays(graded) : '')} />}</>}
        bar={held.uci ? <ConfirmBar onConfirm={held.confirm} onUndo={held.undo} /> : bar}
        over={ending && card && (
          <GameOver over={ending} game={games[ending.gameId]} onClose={() => setCard(false)}
            me={{ who: 'you', name: 'You' }} them={{ who: oppFace, name: oppName }}
            onReview={() => go(`/analysis/${ending.gameId}`, true)} onRematch={rematch}
            next={plan.complete ? 'Continue plan' : 'New game'} onNew={plan.complete ? plan.next : () => go('/play', true)}>
            {banter?.card(ending.result, ending.how, games[ending.gameId])}
          </GameOver>
        )}
      />
      {banter?.sheet}
      {sheet && (
        <GameOptions onClose={() => setSheet(false)} onFlip={() => { turned = flipped ? '' : game.id; setFlipped(!flipped); }}
          takebacks={ending ? undefined : kind}
          defaults={!clock && !ending && !warning && !checking && !hinting && !demo && !held.uci}
          draw={ending ? undefined : { off: !myTurn || ply - offered.current < 10, go: () => void offerDraw() }}
          end={ending ? undefined : { label: abortable ? 'Abort' : 'Resign', go: () => setConfirm(true) }}
          aids={aids} rated={game.rated && !ending} onUnrate={() => void save({ rated: false })}
          onAid={setAid}
          blind={game.blind} onBlind={ending ? undefined : () => void save(game.blind ? { blind: false } : { blind: true, rated: false })}
          onNew={() => go('/play')}
          chat={bot && !lesson && !ending ? { unhinged: isUnhinged(bot) && settings.swear !== false } : undefined}
          coach={lesson && !ending ? { talk, options: TALK, onTalk: (v) => void store.commit((tx) => { tx.profile.settings.coachTalk = v; }) } : undefined} />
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
      {asking && !ending && (
        <Sheet title="This game will stop counting for your rating" onClose={() => setAsking(null)}>
          <Button variant="primary" onClick={goAhead}>{asking.label}</Button>
          <Button onClick={() => setAsking(null)}>Keep it rated</Button>
        </Sheet>
      )}
    </>
  );
}
