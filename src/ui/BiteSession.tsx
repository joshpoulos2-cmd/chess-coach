// Plays a queue of bites one screen at a time. The board and the feedback never move.
import { Chess, type PieceSymbol, type Square } from 'chess.js';
import type { ComponentChildren } from 'preact';
import { useEffect, useRef, useState } from 'preact/hooks';
import { NAME as PIECE, sanOf, tryMove } from '../core/chess';
import { missWhy } from '../core/missWhy';
import { defaultWhy, graded, type Ask, type Bite, wantsAll } from '../core/bites';
import { getEngine } from '../core/engine';
import type { Lesson } from '../core/begun';
import { judgeMove } from '../core/trackJudge';
import { goodEnough } from '../core/practice';
import { play } from '../core/sound';
import type { Color } from '../core/types';
import { Board, type Arrow } from './Board';
import { Button, Sheet } from './common';
import '../styles/intro.css';
import { Icon } from './icons';
import { Overlay } from './Overlay';
import { PlayStep } from './PlayStep';
import { MARK } from './SquarePicker';

export interface SessionResult { asked: number; right: number; combo: number; /** Average milliseconds per move answered. */ ms: number }

interface Props {
  bites: Bite[];
  /** Left out, each position is seen from the side to move. */
  orientation?: Color;
  onBack: () => void;
  /** Called for each bite answered wrongly the first time. */
  onMiss?: (b: Bite) => void;
  onEnd: (r: SessionResult) => void;
  /** A missed bite comes back at the end. Off for a test. */
  retry?: boolean;
  /** Keeps the place, so that the unit carries on after leaving or after iOS closes the app. */
  lesson?: Lesson;
  /** The unit's name, kept on screen. */
  name?: string;
  /** What "?" opens: the unit's words. */
  help?: { title: string; body: (close: () => void) => ComponentChildren };
}

/** A line's words while it is being played; `then` is what the reply means. */
interface Note { title: string; text: string; then?: string; bad?: boolean }

interface View { fen: string; last: [string, string] | null }
type State = 'ask' | 'checking' | 'right' | 'wrong';

const show = (fen: string, uci?: string): View => ({ fen, last: uci ? [uci.slice(0, 2), uci.slice(2, 4)] : null });
const after = (fen: string, uci: string) => { const c = new Chess(fen); tryMove(c, uci); return c.fen(); };
const turnOf = (fen: string): Color => (fen.split(' ')[1] === 'w' ? 'white' : 'black');

const PROMPT: Record<Bite['k'], string> = {
  watch: 'Watch, then play it', move: 'Play the move', two: 'Play the next two moves', choice: 'Choose one', tap: 'Tap the square',
  setup: 'Finish the setup', punish: 'Punish the mistake', speed: 'Speed round',
  show: 'An example', line: 'Play every move', play: 'Play it out',
};
const NAMES: Record<string, string> = { p: 'pawn', n: 'knight', b: 'bishop', r: 'rook', q: 'queen', k: 'king' };

/** Puts a piece on its target for the setup bite; castling brings the rook too. */
function place(fen: string, piece: string, to: string): string {
  const c = new Chess(fen, { skipValidation: true });
  const color = c.turn();
  const type = piece.toLowerCase() as PieceSymbol;
  const distance = (s: string) => Math.abs(s.charCodeAt(0) - to.charCodeAt(0)) + Math.abs(Number(s[1]) - Number(to[1]));
  const from = c.board().flat().filter((p) => p && p.type === type && p.color === color)
    .map((p) => p!.square).sort((a, b) => distance(a) - distance(b))[0];
  if (from) c.remove(from);
  c.put({ type, color }, to as Square);
  if (type === 'k' && from?.[0] === 'e' && (to[0] === 'g' || to[0] === 'c')) {
    const rank = to[1];
    c.remove(`${to[0] === 'g' ? 'h' : 'a'}${rank}` as Square);
    c.put({ type: 'r', color }, `${to[0] === 'g' ? 'f' : 'd'}${rank}` as Square);
  }
  return c.fen();
}

/** Squares to tap, laid over the board. */
function Taps({ orientation, onTap, marks }: { orientation: Color; onTap: (sq: string) => void; marks: Record<string, string> }) {
  const files = orientation === 'white' ? 'abcdefgh' : 'hgfedcba';
  const ranks = orientation === 'white' ? '87654321' : '12345678';
  return (
    <div class="taps">
      {[...ranks].flatMap((r) => [...files].map((f) => (
        <button type="button" key={f + r} data-square={f + r} aria-label={marks[f + r] ? `${f + r}, ${MARK[marks[f + r]!] ?? marks[f + r]}` : f + r} class={marks[f + r] ?? ''} onClick={() => onTap(f + r)} />
      )))}
    </div>
  );
}

export function BiteSession({ bites, orientation: fixed, onBack, onMiss, onEnd, retry = true, lesson, name, help }: Props) {
  const [helping, setHelping] = useState(false);
  const resume = useRef(lesson?.from ?? null);
  const [queue, setQueue] = useState<Bite[]>(() => [
    ...bites, ...(resume.current?.again ?? []).map((id) => ({ ...bites.find((b) => `${b.id}~` === id)!, id })),
  ]);
  const [index, setIndex] = useState(resume.current?.index ?? 0);
  const [cleared, setCleared] = useState(resume.current?.cleared ?? 0);
  const [state, setState] = useState<State>('ask');
  const [view, setView] = useState<View>(() => ({ fen: queue[index] ? startFen(queue[index]) : new Chess().fen(), last: null }));
  const [ready, setReady] = useState(false);
  const [step, setStep] = useState(0);
  const [picked, setPicked] = useState<number | null>(null);
  const [tapped, setTapped] = useState<{ sq: string; ok: boolean } | null>(null);
  /** The right squares tapped so far, where a question wants several. */
  const [hits, setHits] = useState<string[]>([]);
  const [said, setSaid] = useState({ title: '', text: '' });
  const [arrow, setArrow] = useState<Arrow[]>([]);
  const [rev, setRev] = useState(0);
  const [left, setLeft] = useState(1);
  const [hinted, setHinted] = useState(false);
  /** In a line: 1 shows the piece, 2 the arrow as well. */
  const [lineHint, setLineHint] = useState(0);
  /** What a line says while it is still being played. */
  const [note, setNote] = useState<Note | null>(null);
  /** Wrong tries at the line move on the board, and in the whole line. */
  const slips = useRef({ here: 0, all: 0 });
  const tally = useRef({ asked: 0, right: 0, run: 0, combo: 0, ms: 0, moves: 0, ...resume.current?.tally, speedMisses: 0 });
  const shownAt = useRef(Date.now());
  /** A bite is scored once, however many times an answer arrives. */
  const scored = useRef('');
  /** The last bite that went into the tally, which outlasts the app being closed. */
  const counted = useRef(resume.current?.counted ?? '');
  /** Speed round positions answered. */
  const answered = useRef(0);
  const timers = useRef<number[]>([]);
  const later = (fn: () => void, ms: number) => timers.current.push(window.setTimeout(fn, ms));
  const stop = () => { timers.current.forEach(clearTimeout); timers.current = []; };
  const abort = useRef(new AbortController());
  useEffect(() => () => { stop(); abort.current.abort(); }, []);
  const bite = queue[index]!;
  const orientation = fixed ?? ('fen' in bite ? turnOf(bite.fen) : 'white');
  if (import.meta.env.DEV) Object.assign(window, { __bite: { bite, step, state, index, ready } });

  /** Shows the position before the opponent's move, then plays it. */
  const setUp = (fen: string, prev: { fen: string; uci: string } | null) => {
    setReady(false);
    if (!prev) { setView(show(fen)); setReady(true); shownAt.current = Date.now(); return; }
    setView(show(prev.fen));
    later(() => { play('move'); setView(show(fen, prev.uci)); setReady(true); shownAt.current = Date.now(); }, 450);
  };

  useEffect(() => {
    stop();
    setState('ask'); setStep(0); setPicked(null); setTapped(null); setHits([]); setArrow([]); setLeft(1); setRev((n) => n + 1);
    setHinted(false); setLineHint(0); setNote(null); slips.current = { here: 0, all: 0 };
    tally.current.speedMisses = 0;
    answered.current = 0;
    const was = resume.current;
    resume.current = null;
    // Answered before leaving, with Continue not yet pressed: on to the next one.
    if (was && was.counted === bite.id) return next();
    if (was) {
      slips.current.all = was.slips;
      tally.current.speedMisses = was.misses;
      // A speed round carries on at the position it had reached.
      if (bite.k === 'speed' && was.sub) {
        answered.current = was.sub;
        if (was.sub >= bite.items.length) return speedEnd();
        setStep(was.sub);
        return setUp(bite.items[was.sub]!.fen, bite.items[was.sub]!.prev);
      }
    }
    if (bite.k === 'watch' || bite.k === 'move') setUp(bite.fen, bite.prev);
    else if (bite.k === 'two') setUp(bite.first.fen, bite.first.prev);
    else if (bite.k === 'punish') setUp(bite.fen, bite.before);
    else if (bite.k === 'speed') setUp(bite.items[0]!.fen, bite.items[0]!.prev);
    else { setView(show(bite.fen)); setReady(true); shownAt.current = Date.now(); }
  }, [index]);

  // The place is written down as each step is finished.
  const [, setTries] = useState(0);
  const tried = () => setTries((n) => n + 1);
  useEffect(() => {
    const { speedMisses, ...t } = tally.current;
    lesson?.save({
      again: queue.slice(bites.length).map((b) => b.id), index, cleared, tally: t, counted: counted.current,
      slips: slips.current.all, misses: speedMisses, sub: answered.current,
    }, queue);
  });

  // The speed round runs against the clock.
  useEffect(() => {
    if (bite.k !== 'speed' || state !== 'ask' || !ready || helping) return;
    const end = Date.now() + bite.seconds * 1000;
    const t = setInterval(() => {
      const rest = (end - Date.now()) / (bite.seconds * 1000);
      setLeft(Math.max(0, rest));
      if (rest <= 0) { clearInterval(t); speedAnswer(bite.items[step]!, null); }
    }, 100);
    return () => clearInterval(t);
  }, [index, step, ready, state, helping]);

  const finishBite = (ok: boolean, title: string, text: string) => {
    if (scored.current === bite.id) return;
    scored.current = bite.id;
    const t = tally.current;
    const firstTry = !bite.id.endsWith('~');
    const again = counted.current === bite.id;
    counted.current = bite.id;
    if (graded(bite) && firstTry && !again) {
      t.asked++;
      if (ok) { t.right++; t.run++; t.combo = Math.max(t.combo, t.run); }
      else {
        t.run = 0;
        // A line reports each missed move as it happens.
        if (bite.k !== 'line') onMiss?.(bite);
      }
    }
    if (!again) {
      if (ok || !retry || !firstTry) setCleared((c) => c + 1);
      else setQueue((q) => [...q, { ...bite, id: `${bite.id}~` }]);
    }
    setSaid({ title, text });
    setState(ok ? 'right' : 'wrong');
    play(ok ? 'success' : 'fail');
  };

  const timed = () => { tally.current.ms += Date.now() - shownAt.current; tally.current.moves++; };
  const reveal = (fen: string, uci: string) => {
    setRev((n) => n + 1);
    setView(show(fen));
    setArrow([{ from: uci.slice(0, 2), to: uci.slice(2, 4) }]);
  };
  const made = (fen: string, uci: string) => { setView(show(after(fen, uci), uci)); };

  /** Plays your right move, says why, then plays the reply. */
  const advance = (at: number) => {
    if (bite.k !== 'line') return;
    const own = bite.moves[at]!;
    const fen = after(own.fen, own.uci);
    setView(show(fen, own.uci));
    setArrow([]);
    setLineHint(0);
    slips.current.here = 0;
    const last = at === bite.moves.length - 1;
    if (last) {
      const clean = !slips.current.all;
      return finishBite(clean, clean ? own.san : `${own.san}, with a slip on the way`, own.why);
    }
    setReady(false);
    setNote({ title: own.san, text: own.why });
    const reply = own.reply!;
    later(() => {
      play('move');
      setView(show(after(fen, reply.uci), reply.uci));
      if (reply.say) setNote({ title: own.san, text: own.why, then: `${reply.san}: ${reply.say}` });
      setStep(at + 1);
      setReady(true);
      shownAt.current = Date.now();
    }, 900);
  };

  const missLine = () => {
    if (bite.k !== 'line') return;
    if (!slips.current.here) onMiss?.({ ...bite, moves: [bite.moves[step]!] });
    slips.current.here++;
    slips.current.all++;
    tried();
    play('fail');
  };

  /** A wrong move in a line is answered, taken back and tried again. */
  const lineMove = async (uci: string) => {
    if (bite.k !== 'line') return;
    const own = bite.moves[step]!;
    timed();
    if (uci === own.uci) { play('move'); return advance(step); }
    setReady(false);
    made(own.fen, uci);
    setArrow([]);
    setLineHint(0);
    setNote({ title: 'Checking that move', text: '' });
    const found = await judge(own.fen, uci, own.uci);
    if (!found) return;
    if (found.mate) {
      return finishBite(!slips.current.all, 'Checkmate', 'That ends it at once.');
    }
    const back = () => {
      setRev((n) => n + 1);
      setView(show(own.fen));
      setReady(true);
      shownAt.current = Date.now();
    };
    if (found.good) {
      later(() => {
        back();
        setArrow([{ from: own.uci.slice(0, 2), to: own.uci.slice(2, 4) }]);
        setNote({ title: 'That is good too', text: `This lesson plays ${own.san}.` });
      }, 500);
      return;
    }
    missLine();
    const tried = after(own.fen, uci);
    const why = missWhy(own.fen, uci, found.reply);
    setNote({ title: 'Not this one', text: why, bad: true });
    // Their answer is played out, so that it can be seen, then the move is taken back.
    if (found.reply) later(() => { play('move'); setView(show(after(tried, found.reply), found.reply)); }, 500);
    later(() => {
      back();
      if (slips.current.here >= 2) setArrow([{ from: own.uci.slice(0, 2), to: own.uci.slice(2, 4) }]);
    }, 1700);
  };

  /** null when the session has been left. Without the engine, an unlisted move is just wrong. */
  const judge = async (fen: string, uci: string, main: string) => {
    try { return await judgeMove(getEngine(), fen, uci, main, abort.current.signal); }
    catch (e) { return (e as Error).name === 'AbortError' ? null : { good: false, mate: false, reply: '' }; }
  };

  const speedEnd = () => {
    if (bite.k !== 'speed') return;
    const good = tally.current.speedMisses <= 1;
    finishBite(good, good ? 'Quick and right' : 'Take them a little slower',
      `${bite.items.length - tally.current.speedMisses} of ${bite.items.length} in time.`);
  };

  const speedAnswer = (item: Ask, uci: string | null) => {
    if (bite.k !== 'speed') return;
    const ok = !!uci && item.accept.includes(uci);
    if (uci && ok) made(item.fen, uci);
    answered.current = step + 1;
    const next = () => {
      const n = step + 1;
      if (n >= bite.items.length) return speedEnd();
      setStep(n); setArrow([]); setLeft(1); setState('ask');
      setUp(bite.items[n]!.fen, bite.items[n]!.prev);
    };
    setState('checking');
    if (ok) { play('tick'); later(next, 350); return; }
    tally.current.speedMisses++;
    play('fail');
    reveal(item.fen, item.uci);
    later(next, 1100);
  };

  const onMove = async (uci: string) => {
    if (state !== 'ask' || !ready) return;
    if (bite.k === 'speed') return speedAnswer(bite.items[step]!, uci);
    if (bite.k === 'line') return lineMove(uci);
    if (bite.k === 'watch') {
      if (uci !== bite.uci) { setRev((n) => n + 1); play('fail'); return; }
      made(bite.fen, uci);
      return finishBite(true, bite.san, bite.why);
    }
    if (bite.k === 'move') {
      timed();
      if (bite.accept.includes(uci)) {
        made(bite.fen, uci);
        const same = uci === bite.uci;
        return finishBite(true, same ? bite.san : `${sanOf(bite.fen, uci)} works too`, same ? bite.why : `This ${bite.judge ? 'lesson' : 'path'} plays ${bite.san}. ${bite.why}`);
      }
      if (bite.judge) {
        made(bite.fen, uci);
        setState('checking');
        const found = await judge(bite.fen, uci, bite.uci);
        if (!found) return;
        if (found.mate) return finishBite(true, 'Checkmate', 'That ends it at once.');
        if (found.good) return finishBite(true, 'That is good too', `This lesson plays ${bite.san}. ${bite.why}`);
      }
      reveal(bite.fen, bite.uci);
      return finishBite(false, `The move is ${bite.san}`, bite.why);
    }
    if (bite.k === 'two') {
      const ask = step === 0 ? bite.first : bite.second;
      timed();
      if (!ask.accept.includes(uci) || (step === 0 && uci !== ask.uci)) {
        reveal(ask.fen, ask.uci);
        return finishBite(false, `The move is ${ask.san}`, ask.why);
      }
      made(ask.fen, uci);
      if (step === 1) return finishBite(true, `${bite.first.san}, then ${bite.second.san}`, bite.second.why);
      play('move');
      setStep(1);
      setUp(bite.second.fen, bite.second.prev && { fen: after(ask.fen, uci), uci: bite.second.prev.uci });
      return;
    }
    if (bite.k === 'punish') {
      timed();
      made(bite.fen, uci);
      if (bite.best.includes(uci)) return finishBite(true, `${sanOf(bite.fen, uci)} punishes it`, bite.why);
      setState('checking');
      let strong = false;
      try { strong = await goodEnough(getEngine(), bite.fen, uci, abort.current.signal); }
      catch (e) { if ((e as Error).name === 'AbortError') return; }
      if (strong) return finishBite(true, `${sanOf(bite.fen, uci)} is strong too`, bite.why);
      reveal(bite.fen, bite.best[0]!);
      return finishBite(false, `${sanOf(bite.fen, bite.best[0]!)} was the punishment`, bite.why);
    }
  };

  const choose = (i: number) => {
    if (bite.k !== 'choice' || state !== 'ask') return;
    setPicked(i);
    const ok = i === bite.answer;
    finishBite(ok, ok ? 'Right' : `Answer: ${bite.options[bite.answer]!}`, bite.why);
  };

  const tap = (sq: string) => {
    if (state !== 'ask') return;
    if (bite.k === 'tap') {
      const ok = bite.squares.includes(sq);
      const all = wantsAll(bite);
      if (ok && all) {
        if (hits.includes(sq)) return;
        const now = [...hits, sq];
        setHits(now);
        if (now.length < bite.squares.length) return play('tick');
        return finishBite(true, now.length === 2 ? 'Both found' : `All ${now.length} found`, bite.why);
      }
      setTapped({ sq, ok });
      return finishBite(ok, ok ? 'That square' : all ? `They were ${bite.squares.join(', ').replace(/, (?=[^,]*$)/, ' and ')}` : `It was ${bite.squares.join(' or ')}`, bite.why);
    }
    if (bite.k !== 'setup') return;
    const goal = bite.pieces[step]!;
    if (sq !== goal.to) {
      setTapped({ sq, ok: false });
      play('fail');
      // Two wrong tries show the square.
      tally.current.speedMisses++;
      tried();
      if (tally.current.speedMisses >= 2) return finishBite(false, `The ${NAMES[goal.piece.toLowerCase()]} goes to ${goal.to}`, bite.why);
      return;
    }
    setTapped({ sq, ok: true });
    setView(show(place(view.fen, goal.piece, goal.to)));
    play('move');
    if (step + 1 >= bite.pieces.length) return finishBite(tally.current.speedMisses === 0, 'All in place', bite.why);
    setStep(step + 1);
  };

  /** The one result of a play-out; playing it again afterwards changes nothing. */
  const playedOut = (ok: boolean) => {
    if (scored.current === bite.id) return;
    scored.current = bite.id;
    if (counted.current === bite.id) return;
    counted.current = bite.id;
    const t = tally.current;
    t.asked++;
    if (ok) { t.right++; t.run++; t.combo = Math.max(t.combo, t.run); } else t.run = 0;
    tried();
  };

  const next = () => {
    if (bite.k === 'show' || bite.k === 'play') setCleared((c) => c + 1);
    if (index + 1 < queue.length) return setIndex(index + 1);
    const t = tally.current;
    onEnd({ asked: t.asked, right: t.right, combo: t.combo, ms: t.moves ? t.ms / t.moves : 0 });
  };

  /** First the piece and what the move is for, then the arrow. */
  const hintLine = () => {
    if (bite.k !== 'line') return;
    const own = bite.moves[step]!;
    const [from, to] = [own.uci.slice(0, 2), own.uci.slice(2, 4)];
    const piece = PIECE[new Chess(own.fen).get(from as Square)!.type];
    const level = Math.min(2, lineHint + 1);
    setLineHint(level);
    setArrow([level === 1 ? { from, color: 'blue' } : { from, to, color: 'blue' }]);
    setNote({ title: level === 1 ? `Move your ${piece} on ${from}` : `Play ${own.san}`, text: own.why });
  };

  const fen = view.fen;
  const movesNow = state === 'ask' && ready && ['watch', 'move', 'two', 'punish', 'speed', 'line'].includes(bite.k);
  const watchArrow: Arrow[] = bite.k === 'watch' && state === 'ask' && ready ? [{ from: bite.uci.slice(0, 2), to: bite.uci.slice(2, 4) }] : [];
  const marks: Record<string, string> = tapped ? { [tapped.sq]: tapped.ok ? 'right' : 'wrong' } : {};
  const shownArrows: Arrow[] = bite.k !== 'show' ? [] : [
    ...bite.arrows.map((u) => ({ from: u.slice(0, 2), to: u.slice(2, 4) })), ...bite.marks.map((from) => ({ from, color: 'yellow' as const })),
  ];
  for (const s of hits) marks[s] = 'right';
  if (state === 'wrong' && bite.k === 'tap') for (const s of bite.squares) marks[s] = 'right';

  const question = bite.k === 'choice' || bite.k === 'tap' ? bite.ask
    : bite.k === 'punish' ? bite.ask
      : bite.k === 'setup' ? `Where does your ${NAMES[bite.pieces[step]!.piece.toLowerCase()]} belong?`
        : bite.k === 'watch' ? `Play ${bite.san}` : bite.k === 'speed' ? `${step + 1} of ${bite.items.length}`
          : bite.k === 'line' || bite.k === 'play' ? bite.ask : bite.k === 'show' ? `${turnOf(bite.fen) === 'white' ? 'White' : 'Black'} to move`
            : bite.k === 'move' && bite.ask ? bite.ask : 'From memory';
  const done = state === 'right' || state === 'wrong';
  const pop = state === 'right' && (bite.k === 'watch' || bite.k === 'move' || bite.k === 'punish' || bite.k === 'two') && view.last ? view.last[1] : null;

  /** A right move wears a tick, in a line too, until the reply is played. */
  const landed = view.last && ((state === 'right' && bite.k !== 'speed') || (bite.k === 'line' && state === 'ask' && !ready && note && !note.bad && note.text));
  const mark = landed ? { square: view.last![1], cls: 'right' as const } : null;

  const heading = bite.id.endsWith('~') ? 'Once more' : bite.k === 'move' && bite.judge ? 'Find the move'
    : bite.k === 'show' && bite.arrows.length ? 'What the arrows show' : bite.k === 'show' && bite.marks.length ? 'The marked squares'
      : bite.k === 'tap' && wantsAll(bite) ? 'Tap the squares' : PROMPT[bite.k];

  const frame = (board: ComponentChildren, panel: ComponentChildren, actions: ComponentChildren, title = heading) => (
    <main class="bs bite">
      <header class="bs-head">
        <Button variant="ghost" icon="back" label="Leave" onClick={onBack} />
        <div class="bite-top">
          {name && <span class="bite-name">{name}</span>}
          <div class="bite-bar" role="progressbar" aria-valuenow={cleared} aria-valuemax={bites.length}>
            <i style={{ width: `${(cleared / bites.length) * 100}%` }} />
          </div>
        </div>
        {help && <button type="button" class="bite-help" aria-label="What this unit teaches" onClick={() => setHelping(true)}><span aria-hidden="true">?</span></button>}
      </header>
      {help && helping && (
        <Sheet title={help.title} onClose={() => setHelping(false)}>{help.body(() => setHelping(false))}</Sheet>
      )}
      <div class="bite-head"><h1>{title}</h1><p>{question}</p></div>
      <div class="bs-board">{board}</div>
      <section class="bs-panel" aria-live="polite">{panel}</section>
      <footer class="bs-actions">{actions}</footer>
    </main>
  );

  if (bite.k === 'play') {
    return (
      <PlayStep key={bite.id} keepAs={`unit:${bite.id}`} step={{ k: 'play', fen: bite.fen, goal: bite.goal, text: bite.ask }} title={PROMPT.play} sub="" explain
        maxMoves={bite.maxMoves} onBack={onBack} onNext={next}
        onResult={(ok, _, abandoned) => { if (!abandoned) playedOut(ok); }}
        finished={(ok, again) => <>
          {!ok && <Button icon="refresh" onClick={again}>Again</Button>}
          <Button variant="primary" onClick={next}>Continue</Button>
        </>}
        layout={(parts) => frame(parts.board, parts.panel, parts.actions)} />
    );
  }

  const lineNote = note && (
    <div class={`bite-say${note.bad ? ' wrong' : ''}`}>
      <strong>{note.title}</strong>
      {note.text && <p>{note.text}</p>}
      {note.then && <p>{note.then}</p>}
    </div>
  );
  return frame(
    <Board key={rev} fen={fen} orientation={orientation} lastMove={view.last} arrows={[...watchArrow, ...shownArrows, ...arrow]}
      movable={movesNow ? turnOf(fen) : false} onMove={(u) => void onMove(u)}>
      {(bite.k === 'tap' || bite.k === 'setup') && <Taps orientation={orientation} onTap={tap} marks={marks} />}
      <Overlay orientation={orientation} badge={mark} />
      {pop && <Pop square={pop} orientation={orientation} />}
    </Board>,
    done ? (
      <div class={`bite-say ${state}`} key={`${bite.id}${state}`}>
        <strong><Icon name={state === 'right' ? 'check' : 'close'} size={20} />{said.title}</strong>
        <p>{said.text}</p>
      </div>
    ) : bite.k === 'show' ? <p class="bite-text">{bite.text}</p>
      : bite.k === 'choice' ? (
        <div class={`choices${bite.options.join('').length > 100 ? ' long' : ''}`}>
          {bite.options.map((o, i) => (
            <button type="button" key={o} class={picked === i ? 'on' : ''} onClick={() => choose(i)}>{o}</button>
          ))}
        </div>
      ) : bite.k === 'speed' ? (
        <div class="speed-bar"><i style={{ width: `${left * 100}%` }} /></div>
      ) : state === 'checking' ? <p class="muted">Checking that move.</p>
        : bite.k === 'tap' && hits.length ? <p class="bite-text">{hits.length} of {bite.squares.length} found. Keep going.</p>
        : hinted && bite.k === 'move' ? <p class="bite-text">{bite.hint}</p>
          // The reason for a move is read while looking at it, not only after. The stand-in for a missing one is no reason.
          : bite.k === 'watch' && bite.why !== defaultWhy(bite) ? <p class="bite-text">{bite.why}</p> : lineNote,
    done || bite.k === 'show' ? <Button variant="primary" onClick={next}>Continue</Button>
      : bite.k === 'move' && bite.hint && state === 'ask' ? <Button icon="hint" disabled={hinted} onClick={() => setHinted(true)}>Hint</Button>
        : bite.k === 'line' && state === 'ask' ? <Button icon="hint" disabled={!ready || lineHint === 2} onClick={hintLine}>Hint</Button>
          : null,
  );
}

function Pop({ square, orientation }: { square: string; orientation: Color }) {
  const f = square.charCodeAt(0) - 97;
  const r = Number(square[1]) - 1;
  const [x, y] = orientation === 'white' ? [f, 7 - r] : [7 - f, r];
  return <span class="bite-pop" style={{ left: `${x * 12.5}%`, top: `${y * 12.5}%` }} />;
}

function startFen(b: Bite): string {
  if (b.k === 'two') return b.first.prev?.fen ?? b.first.fen;
  if (b.k === 'speed') return b.items[0]!.prev?.fen ?? b.items[0]!.fen;
  if (b.k === 'punish') return b.before?.fen ?? b.fen;
  if (b.k === 'watch' || b.k === 'move') return b.prev?.fen ?? b.fen;
  return b.fen;
}

