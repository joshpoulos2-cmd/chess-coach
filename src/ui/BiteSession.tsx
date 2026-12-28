// Plays a queue of bites one screen at a time. The board and the feedback never move.
import { Chess, type PieceSymbol, type Square } from 'chess.js';
import type { ComponentChildren } from 'preact';
import { useEffect, useRef, useState } from 'preact/hooks';
import { NAME as PIECE, sanOf, tryMove } from '../core/chess';
import { missWhy } from '../core/missWhy';
import { defaultWhy, graded, type Ask, type Bite, wantsAll } from '../core/bites';
import { getEngine } from '../core/engine';
import type { Lesson } from '../core/begun';
import { stepBack, stepForward } from '../core/lookBack';
import { judgeMove, lookAt } from '../core/trackJudge';
import { goodEnough } from '../core/practice';
import { play } from '../core/sound';
import { moveClue, tapHint } from '../core/tapHint';
import { tapRule } from '../core/tapRule';
import type { Color, LessonPlace } from '../core/types';
import { BackStep } from './BackStep';
import { Board, type Arrow } from './Board';
import { Button, Sheet } from './common';
import '../styles/intro.css';
import { Icon } from './icons';
import { Overlay } from './Overlay';
import { PlayStep } from './PlayStep';
import { TurnChip, turnIn as turnOf } from './TurnChip';
import { MARK } from './SquarePicker';

export interface SessionResult { asked: number; right: number; combo: number; /** Average milliseconds per move answered. */ ms: number }

interface Props {
  bites: Bite[];
  /** Left out, each position is seen from the side to move, or from the side the lesson names. */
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
  /** Offered on the first screen: the lesson before this one. */
  previous?: () => void;
}

/** What is on the live screen beyond the saved place, to put it back as it was left. */
interface Screen {
  view: View; step: number; hits: string[]; struck: number[]; hinted: number; here: number;
  picked: number | null; tapped: { sq: string; ok: boolean } | null; note: Note | null; arrow: Arrow[];
}

/** A line's words while it is being played; `then` is what the reply means. */
interface Note { title: string; text: string; then?: string; bad?: boolean }

interface View { fen: string; last: [string, string] | null }
type State = 'ask' | 'checking' | 'right' | 'wrong';

const show = (fen: string, uci?: string): View => ({ fen, last: uci ? [uci.slice(0, 2), uci.slice(2, 4)] : null });
const after = (fen: string, uci: string) => { const c = new Chess(fen); tryMove(c, uci); return c.fen(); };

const PROMPT: Record<Bite['k'], string> = {
  watch: 'Watch, then play it', move: 'Play the move', two: 'Play two moves', choice: 'Choose one', tap: 'Tap the square',
  setup: 'Finish the setup', punish: 'Punish the mistake', speed: 'Speed round',
  show: 'An example', line: 'Play every move', play: 'Play it out', note: 'Good to know',
};
/** When nothing in particular is wrong with a move: which kind of move to look for. */
const notIt = (san: string) => (/[x+#]/.test(san) ? 'Look at checks and captures first.'
  : 'There is something better. This time it is a quieter move, not a check or a capture.');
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

export function BiteSession({ bites, orientation: fixed, onBack, onMiss, onEnd, retry = true, lesson, name, help, previous }: Props) {
  const [helping, setHelping] = useState(false);
  const resume = useRef(lesson?.from ?? null);
  const [queue, setQueue] = useState<Bite[]>(() => [
    ...bites, ...(resume.current?.again ?? []).map((id) => ({ ...bites.find((b) => `${b.id}~` === id)!, id })),
  ]);
  const [index, setIndex] = useState(resume.current?.index ?? 0);
  /** An earlier screen being looked at again. `index` stays the live place, and nothing is recorded meanwhile. */
  const [back, setBack] = useState<number | null>(null);
  const looking = back !== null;
  const at = back ?? index;
  /** The live screen, while an earlier one is on. */
  const held = useRef<{ place: LessonPlace; screen: Screen } | null>(null);
  /** The live screen on its way back. */
  const returning = useRef<Screen | null>(null);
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
  /** Presses of Hint at the question on the board. */
  const [hinted, setHinted] = useState(0);
  /** Choices already tried and found wrong. */
  const [struck, setStruck] = useState<number[]>([]);
  /** What is said while the question is still open. */
  const [note, setNote] = useState<Note | null>(null);
  /** Wrong tries at the question on the board and in the whole bite, and whether a line has had a move shown. */
  const slips = useRef({ here: 0, all: 0, shown: false });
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
  /** The speed round's clock. */
  const clock = useRef(0);
  const stop = () => { timers.current.forEach(clearTimeout); timers.current = []; clearInterval(clock.current); };
  const abort = useRef(new AbortController());
  useEffect(() => () => { stop(); abort.current.abort(); }, []);
  const bite = queue[at]!;
  const orientation = fixed ?? (bite.side ? (bite.side === 'w' ? 'white' : 'black') : 'fen' in bite ? turnOf(bite.fen) : 'white');
  if (import.meta.env.DEV) Object.assign(window, { __bite: { bite, step, state, index: at, ready } });

  /** Shows the position before the opponent's move, then plays it. */
  const setUp = (fen: string, prev: { fen: string; uci: string } | null) => {
    setReady(false);
    if (!prev) { setView(show(fen)); setReady(true); shownAt.current = Date.now(); return; }
    setView(show(prev.fen));
    later(() => { play('move'); setView(show(fen, prev.uci)); setReady(true); shownAt.current = Date.now(); }, 250);
  };

  /** Takes everything about one screen off before another goes on, a move still being checked included. */
  const clear = (b: Bite) => {
    stop();
    abort.current.abort();
    abort.current = new AbortController();
    setState('ask'); setStep(0); setPicked(null); setTapped(null); setHits([]); setArrow([]); setLeft(1); setRev((n) => n + 1);
    setHinted(0); setStruck([]); setNote(null); slips.current = { here: 0, all: 0, shown: false };
    setView({ fen: startFen(b), last: null }); setReady(false);
    tally.current.speedMisses = 0;
    answered.current = 0;
    // A screen done before can be done again.
    scored.current = '';
  };

  useEffect(() => {
    clear(bite);
    const screen = returning.current;
    returning.current = null;
    const was = resume.current;
    resume.current = null;
    // Answered before leaving, with Continue not yet pressed: on to the next one.
    if (was && was.counted === bite.id) return next();
    if (was) {
      // A setup begun before this counted its misses with the speed round's.
      slips.current.all = was.slips || (bite.k === 'setup' ? was.misses : 0);
      slips.current.shown = !!was.shown;
      tally.current.speedMisses = was.misses;
      // A speed round carries on at the position it had reached.
      if (bite.k === 'speed' && was.sub) {
        answered.current = was.sub;
        if (was.sub >= bite.items.length) return speedEnd();
        setStep(was.sub);
        return setUp(bite.items[was.sub]!.fen, bite.items[was.sub]!.prev);
      }
    }
    // Back from looking at an earlier screen: a half played line and the hints taken are where they were.
    if (screen && bite.k !== 'speed' && bite.k !== 'play') {
      setView(screen.view); setStep(screen.step); setHits(screen.hits); setStruck(screen.struck); setHinted(screen.hinted);
      setPicked(screen.picked); setTapped(screen.tapped); setNote(screen.note); setArrow(screen.arrow);
      slips.current.here = screen.here;
      setReady(true);
      shownAt.current = Date.now();
      return;
    }
    if (bite.k === 'watch' || bite.k === 'move') setUp(bite.fen, bite.prev);
    else if (bite.k === 'two') setUp(bite.first.fen, bite.first.prev);
    else if (bite.k === 'punish') setUp(bite.fen, bite.before);
    else if (bite.k === 'speed') setUp(bite.items[0]!.fen, bite.items[0]!.prev);
    else { setView(show(bite.fen)); setReady(true); shownAt.current = Date.now(); }
  }, [at]);

  /** The live place, as it is saved. */
  const placeNow = (): LessonPlace => {
    const { speedMisses, ...t } = tally.current;
    return {
      again: queue.slice(bites.length).map((b) => b.id), index, cleared, tally: { ...t }, counted: counted.current,
      slips: slips.current.all, shown: slips.current.shown || undefined, misses: speedMisses, sub: answered.current,
    };
  };

  // The place is written down as each step is finished.
  const [, setTries] = useState(0);
  const tried = () => setTries((n) => n + 1);
  useEffect(() => { if (!looking) lesson?.save(placeNow(), queue); });

  // The speed round runs against the clock.
  useEffect(() => {
    if (bite.k !== 'speed' || state !== 'ask' || !ready || helping) return;
    const end = Date.now() + bite.seconds * 1000;
    const t = clock.current = window.setInterval(() => {
      const rest = (end - Date.now()) / (bite.seconds * 1000);
      setLeft(Math.max(0, rest));
      if (rest <= 0) { clearInterval(t); speedAnswer(bite.items[step]!, null); }
    }, 100);
    return () => clearInterval(t);
  }, [at, step, ready, state, helping]);

  /** The tally, the progress bar and the queue of those to come back. */
  const record = (shown: boolean) => {
    const t = tally.current;
    const firstTry = !bite.id.endsWith('~');
    const again = counted.current === bite.id;
    counted.current = bite.id;
    if (graded(bite) && firstTry && !again) {
      t.asked++;
      if (!shown && !slips.current.all) { t.right++; t.run++; t.combo = Math.max(t.combo, t.run); }
      else t.run = 0;
    }
    if (!again) {
      if (!shown || !retry || !firstTry) setCleared((c) => c + 1);
      else setQueue((q) => [...q, { ...bite, id: `${bite.id}~` }]);
    }
  };

  /** `shown` says the answer had to be given, so the question comes back. A miss on the way only loses the mark. */
  const finishBite = (title: string, text: string, shown = false) => {
    if (scored.current === bite.id) return;
    scored.current = bite.id;
    if (!looking) record(shown);
    setNote(null);
    setSaid({ title, text });
    setState(shown ? 'wrong' : 'right');
    play(shown ? 'fail' : 'success');
  };

  /**
   * One rule for every wrong answer: 1 says why, 2 gives a stronger hint, 3 shows it. A test goes straight to 3.
   * The first miss of a question is reported.
   */
  const miss = (): number => {
    const s = slips.current;
    if (looking) { /* Nothing is reported. */ }
    else if (bite.k === 'line') { if (!s.here) onMiss?.({ ...bite, moves: [bite.moves[step]!] }); }
    else if (!s.all && !bite.id.endsWith('~') && counted.current !== bite.id) onMiss?.(bite);
    s.here++;
    s.all++;
    tried();
    const level = !retry ? 3 : bite.k === 'choice' && s.here > 1 ? 3 : Math.min(3, s.here);
    // Shown: there is nothing left to ask for.
    if (level === 3) s.here = 3;
    // Where the question is over, the end of it makes the sound.
    if (level < 3 || bite.k === 'line') play('fail');
    return level;
  };

  const timed = () => { if (looking) return; tally.current.ms += Date.now() - shownAt.current; tally.current.moves++; };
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
    setHinted(0);
    slips.current.here = 0;
    const last = at === bite.moves.length - 1;
    if (last) {
      return finishBite(slips.current.all ? `${own.san}, with a slip on the way` : own.san, own.why, slips.current.shown);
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
    }, 450);
  };

  /** The move now asked for. */
  const wanted = (): { fen: string; uci: string; san: string; why: string } | undefined =>
    bite.k === 'line' ? bite.moves[step] : bite.k === 'two' ? (step ? bite.second : bite.first) : bite.k === 'move' ? bite
      : bite.k === 'punish' ? { fen: bite.fen, uci: bite.best[0]!, san: sanOf(bite.fen, bite.best[0]!), why: bite.why } : undefined;
  /** The clue in words: the one written for the question, else what the move does. The reason in a quiz question is the answer to it. */
  const written = (): string => {
    if ((bite.k === 'move' || bite.k === 'punish') && bite.hint) return bite.hint;
    const own = bite.k === 'line' || bite.k === 'two' || (bite.k === 'move' && bite.quiz === undefined) ? wanted() : undefined;
    return own ? moveClue(own) : '';
  };
  const pieceOn = (fen: string, from: string) => `Move your ${PIECE[new Chess(fen).get(from as Square)!.type]} on ${from}.`;
  const arrowFor = (uci: string): Arrow => ({ from: uci.slice(0, 2), to: uci.slice(2, 4), color: 'blue' });

  /** The answer and the reason. In a line the move is shown and still has to be played. */
  const showMe = () => {
    if (state !== 'ask') return;
    const own = wanted();
    if (bite.k === 'line') {
      slips.current.shown = true;
      slips.current.here = 3;
      setArrow([arrowFor(own!.uci)]);
      setNote({ title: `Play ${own!.san}`, text: own!.why });
      return tried();
    }
    if (own) {
      reveal(own.fen, own.uci);
      return finishBite(bite.k === 'punish' ? `${own.san} was the punishment` : `The move is ${own.san}`, own.why, true);
    }
    if (bite.k === 'tap') {
      const list = bite.squares.join(', ').replace(/, (?=[^,]*$)/, ' and ');
      return finishBite(wantsAll(bite) ? `They were ${list}` : `It was ${bite.squares.join(' or ')}`, bite.why, true);
    }
    if (bite.k === 'setup') {
      const goal = bite.pieces[step]!;
      setTapped({ sq: goal.to, ok: true });
      return finishBite(`The ${NAMES[goal.piece.toLowerCase()]} goes to ${goal.to}`, bite.why, true);
    }
    if (bite.k === 'choice') {
      setPicked(bite.answer);
      return finishBite(`Answer: ${bite.options[bite.answer]!}`, bite.why, true);
    }
  };

  /** Puts the position back as it was asked. */
  const takeBack = (before: View) => {
    setRev((n) => n + 1);
    setView(before);
    setReady(true);
    shownAt.current = Date.now();
  };

  /** A wrong move: their answer is played out, so that it can be seen, then it is taken back and asked again. */
  const wrong = (uci: string, reply: string, before: View) => {
    const own = wanted()!;
    const level = miss();
    if (level === 3 && bite.k !== 'line') return showMe();
    if (level === 3) slips.current.shown = true;
    const opening = bite.k === 'two' || (bite.k === 'move' && !bite.judge);
    const why = missWhy(own.fen, uci, reply) || written() || (opening ? 'Your opening plays another move here.' : notIt(own.san));
    const from = own.uci.slice(0, 2);
    setReady(false);
    setArrow([]);
    setNote(level === 1 ? { title: 'Not this one', text: why, bad: true }
      : { title: level === 2 ? pieceOn(own.fen, from) : `Play ${own.san}`, text: level === 2 ? why : own.why, bad: true });
    const tried = after(own.fen, uci);
    if (reply) later(() => { play('move'); setView(show(after(tried, reply), reply)); }, 350);
    later(() => {
      takeBack(before);
      if (level > 1) setArrow([level === 2 ? { from, color: 'blue' } : arrowFor(own.uci)]);
    }, 1300);
  };

  /** A right move that is not the one being taught here: taken back, and nothing is counted. */
  const another = (title: string, text: string, before: View, arrows: Arrow[] = []) => {
    later(() => {
      takeBack(before);
      setArrow(arrows);
      setNote({ title, text });
    }, 350);
  };

  const lineMove = async (uci: string) => {
    if (bite.k !== 'line') return;
    const own = bite.moves[step]!;
    timed();
    if (uci === own.uci) { play('move'); return advance(step); }
    const before = view;
    setReady(false);
    made(own.fen, uci);
    setArrow([]);
    setNote({ title: 'Checking that move', text: '' });
    const found = await judge(own.fen, uci, own.uci);
    if (!found) return;
    if (found.mate) return finishBite('Checkmate', 'That ends it at once.', slips.current.shown);
    if (found.good) return another('That is good too', `This lesson plays ${own.san}.`, before, [{ from: own.uci.slice(0, 2), to: own.uci.slice(2, 4) }]);
    wrong(uci, found.reply, before);
  };

  /** null when the session has been left. Without the engine, an unlisted move is just wrong. */
  const judge = async (fen: string, uci: string, main: string) => {
    const { signal } = abort.current;
    try {
      const found = await judgeMove(getEngine(), fen, uci, main, signal, early.current?.key === `${fen} ${main}` ? early.current.look : undefined);
      // The screen has changed since: the answer belongs to no other.
      return signal.aborted ? null : found;
    }
    catch (e) { return (e as Error).name === 'AbortError' ? null : { good: false, mate: false, reply: '' }; }
  };

  // The lesson's own move is looked at while you think, so that another move waits for one look and not two.
  const early = useRef<{ key: string; look: ReturnType<typeof lookAt> } | null>(null);
  const asked = bite.k === 'line' ? bite.moves[step] : bite.k === 'move' && bite.judge ? bite : undefined;
  const askedKey = asked ? `${asked.fen} ${asked.uci}` : '';
  useEffect(() => {
    if (!asked) return;
    const leave = new AbortController();
    const look = lookAt(getEngine(), asked.fen, asked.uci, leave.signal);
    // A failed look is simply taken again when it is needed.
    look.catch(() => {});
    early.current = { key: askedKey, look };
    return () => leave.abort();
  }, [at, askedKey]);

  const speedEnd = () => {
    if (bite.k !== 'speed') return;
    const good = tally.current.speedMisses <= 1;
    finishBite(good ? 'Quick and right' : 'Take them a little slower',
      `${bite.items.length - tally.current.speedMisses} of ${bite.items.length} in time.`, !good);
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
    if (ok) { play('tick'); later(next, 250); return; }
    tally.current.speedMisses++;
    play('fail');
    reveal(item.fen, item.uci);
    later(next, 900);
  };

  const onMove = async (uci: string) => {
    if (state !== 'ask' || !ready) return;
    if (bite.k === 'speed') return speedAnswer(bite.items[step]!, uci);
    if (bite.k === 'line') return lineMove(uci);
    if (bite.k === 'watch') {
      if (uci !== bite.uci) { setRev((n) => n + 1); play('fail'); return; }
      made(bite.fen, uci);
      return finishBite(bite.san, bite.why);
    }
    const before = view;
    if (bite.k === 'move') {
      timed();
      if (bite.accept.includes(uci)) {
        made(bite.fen, uci);
        const same = uci === bite.uci;
        return finishBite(same ? bite.san : `${sanOf(bite.fen, uci)} works too`, same ? bite.why : `This ${bite.judge ? 'lesson' : 'path'} plays ${bite.san}. ${bite.why}`);
      }
      made(bite.fen, uci);
      if (!bite.judge) return wrong(uci, '', before);
      setReady(false);
      setArrow([]);
      setNote({ title: 'Checking that move', text: '' });
      const found = await judge(bite.fen, uci, bite.uci);
      if (!found) return;
      if (found.mate) return finishBite('Checkmate', 'That ends it at once.');
      if (found.good) return finishBite('That is good too', `This lesson plays ${bite.san}. ${bite.why}`);
      return wrong(uci, found.reply, before);
    }
    if (bite.k === 'two') {
      const ask = step === 0 ? bite.first : bite.second;
      timed();
      made(ask.fen, uci);
      if (!ask.accept.includes(uci)) return wrong(uci, '', before);
      // The second move only follows from the first one of the pair.
      if (step === 0 && uci !== ask.uci) {
        setReady(false);
        return another('That is played too', 'This pair of moves starts another way.', before);
      }
      if (step === 1) return finishBite(`${bite.first.san}, then ${bite.second.san}`, bite.second.why);
      play('move');
      slips.current.here = 0;
      setHinted(0);
      setNote(null);
      setArrow([]);
      setStep(1);
      setUp(bite.second.fen, bite.second.prev && { fen: after(ask.fen, uci), uci: bite.second.prev.uci });
      return;
    }
    if (bite.k === 'punish') {
      timed();
      made(bite.fen, uci);
      if (bite.best.includes(uci)) return finishBite(`${sanOf(bite.fen, uci)} punishes it`, bite.why);
      setReady(false);
      setArrow([]);
      setNote({ title: 'Checking that move', text: '' });
      let strong = false;
      // The engine's answer to your move is kept, to play it out.
      let reply = '';
      const { signal } = abort.current;
      try {
        strong = await goodEnough({
          analyse: async (fen, options) => {
            const found = await getEngine().analyse(fen, options);
            if (fen !== bite.fen) reply = found.best;
            return found;
          },
        }, bite.fen, uci, signal);
      } catch (e) { if ((e as Error).name === 'AbortError') return; }
      if (signal.aborted) return;
      if (strong) return finishBite(`${sanOf(bite.fen, uci)} is strong too`, bite.why);
      return wrong(uci, reply, before);
    }
  };

  const choose = (i: number) => {
    if (bite.k !== 'choice' || state !== 'ask') return;
    setPicked(i);
    if (i === bite.answer) return finishBite('Right', bite.why);
    if (miss() === 3) return showMe();
    // Said in the heading, so that the choices keep their room.
    setStruck((list) => [...list, i]);
  };

  /** A slip that shows nothing about the answer: it is put right in words, with no red mark, and nothing is counted. */
  const mercy = (asked: { fen: string; squares: string[]; sides?: boolean }, sq: string) => {
    const words = tapRule(asked, sq);
    if (!words) return false;
    setTapped(null);
    setNote({ title: words, text: '' });
    return true;
  };

  const tap = (sq: string) => {
    if (state !== 'ask') return;
    if (bite.k === 'tap') {
      const all = wantsAll(bite);
      if (bite.squares.includes(sq)) {
        if (all) {
          if (hits.includes(sq)) return;
          const now = [...hits, sq];
          setHits(now);
          setTapped(null);
          setNote(null);
          if (now.length < bite.squares.length) return play('tick');
          return finishBite(now.length === 2 ? 'Both found' : `All ${now.length} found`, bite.why);
        }
        setTapped({ sq, ok: true });
        return finishBite('That square', bite.why);
      }
      if (mercy(bite, sq)) return;
      setTapped({ sq, ok: false });
      const level = miss();
      if (level === 3) return showMe();
      setNote({ title: level === 1 ? 'Not that one' : 'Still not it', text: tapHint(bite, sq, level as 1 | 2, hits), bad: true });
      return;
    }
    if (bite.k !== 'setup') return;
    const goal = bite.pieces[step]!;
    const name = NAMES[goal.piece.toLowerCase()];
    if (sq !== goal.to) {
      if (mercy({ fen: view.fen, squares: [goal.to] }, sq)) return;
      setTapped({ sq, ok: false });
      const level = miss();
      if (level === 3) return showMe();
      setNote({
        title: level === 1 ? 'Not that square' : 'Still not it', bad: true,
        text: level === 1 ? `Your ${name} has a better square than ${sq}.` : `It goes on the ${goal.to[0]}-file.`,
      });
      return;
    }
    setTapped({ sq, ok: true });
    setView(show(place(view.fen, goal.piece, goal.to)));
    play('move');
    setNote(null);
    slips.current.here = 0;
    if (step + 1 >= bite.pieces.length) return finishBite('All in place', bite.why);
    setStep(step + 1);
  };

  /** The one result of a play-out; playing it again afterwards changes nothing. */
  const playedOut = (ok: boolean) => {
    if (looking || scored.current === bite.id) return;
    scored.current = bite.id;
    if (counted.current === bite.id) return;
    counted.current = bite.id;
    const t = tally.current;
    t.asked++;
    if (ok) { t.right++; t.run++; t.combo = Math.max(t.combo, t.run); } else t.run = 0;
    tried();
  };

  const goBack = () => {
    if (!looking) {
      held.current = {
        place: placeNow(),
        screen: { view, step, hits, struck, hinted, here: slips.current.here, picked, tapped, note, arrow },
      };
    }
    const to = stepBack(at);
    clear(queue[to]!);
    setBack(to);
  };

  const next = () => {
    if (back !== null) {
      const to = stepForward(back, index);
      if (to === null) {
        resume.current = held.current!.place;
        returning.current = held.current!.screen;
      }
      clear(queue[to ?? index]!);
      return setBack(to);
    }
    if (bite.k === 'show' || bite.k === 'note' || bite.k === 'play') setCleared((c) => c + 1);
    if (index + 1 < queue.length) {
      clear(queue[index + 1]!);
      return setIndex(index + 1);
    }
    const t = tally.current;
    onEnd({ asked: t.asked, right: t.right, combo: t.combo, ms: t.moves ? t.ms / t.moves : 0 });
  };

  /** Never the answer: what is written for the question, then the piece (for a tap, the kind of square, then the file). */
  const hint = () => {
    const n = hinted + 1;
    setHinted(n);
    if (bite.k === 'tap') return setNote({ title: 'Hint', text: tapHint(bite, '', n as 1 | 2, hits) });
    const own = wanted()!, words = written();
    if (n === 1 && words) return setNote({ title: 'Hint', text: words });
    setArrow([{ from: own.uci.slice(0, 2), color: 'blue' }]);
    setNote({ title: pieceOn(own.fen, own.uci.slice(0, 2)), text: '' });
  };
  const hintsLeft = (bite.k === 'tap' || written() ? 2 : 1) - hinted;

  const fen = view.fen;
  const movesNow = state === 'ask' && ready && ['watch', 'move', 'two', 'punish', 'speed', 'line'].includes(bite.k);
  const watchArrow: Arrow[] = bite.k === 'watch' && state === 'ask' && ready ? [{ from: bite.uci.slice(0, 2), to: bite.uci.slice(2, 4) }] : [];
  const marks: Record<string, string> = tapped ? { [tapped.sq]: tapped.ok ? 'right' : 'wrong' } : {};
  const shownArrows: Arrow[] = bite.k !== 'show' ? [] : [
    ...bite.arrows.map((u) => ({ from: u.slice(0, 2), to: u.slice(2, 4) })), ...bite.marks.map((from) => ({ from, color: 'yellow' as const })),
  ];
  for (const s of hits) marks[s] = 'right';
  if (state === 'wrong' && bite.k === 'tap') for (const s of bite.squares) marks[s] = 'right';

  const question = bite.k === 'choice' || bite.k === 'tap' || bite.k === 'note' ? bite.ask
    : bite.k === 'punish' ? bite.ask
      : bite.k === 'setup' ? `Where does your ${NAMES[bite.pieces[step]!.piece.toLowerCase()]} belong?`
        : bite.k === 'watch' ? `Play ${bite.san}` : bite.k === 'speed' ? `${step + 1} of ${bite.items.length}`
          : bite.k === 'line' || bite.k === 'play' ? bite.ask : bite.k === 'show' ? ''
            : bite.k === 'move' && bite.ask ? bite.ask : 'From memory';
  const done = state === 'right' || state === 'wrong';
  const pop = state === 'right' && (bite.k === 'watch' || bite.k === 'move' || bite.k === 'punish' || bite.k === 'two') && view.last ? view.last[1] : null;

  /** A right move wears a tick, in a line too, until the reply is played. */
  const landed = view.last && ((state === 'right' && bite.k !== 'speed') || (bite.k === 'line' && state === 'ask' && !ready && note && !note.bad && note.text));
  const mark = landed ? { square: view.last![1], cls: 'right' as const } : null;

  const heading = state === 'ask' && struck.length ? 'Try again' : !retry && graded(bite) && bite.k !== 'play' ? 'Test, one try each'
    : bite.id.endsWith('~') ? 'Once more' : bite.k === 'move' && bite.judge ? 'Find the move'
    : bite.k === 'show' && bite.arrows.length ? 'The arrows' : bite.k === 'show' && bite.marks.length ? 'Marked squares'
      : bite.k === 'tap' && wantsAll(bite) ? 'Tap the squares' : PROMPT[bite.k];

  // Back to an earlier screen, and from the first one to the lesson before. A test has neither.
  const busy = state === 'ask' && !ready;
  const backButton = !retry ? null
    : looking ? at > 0 && <Button icon="back" label="Back a step" onClick={goBack} disabled={busy} />
      : at > 0 ? <BackStep onClick={goBack} disabled={busy} />
        : previous && <BackStep onClick={previous}>Previous lesson</BackStep>;
  // A question with choices has no other button, so the board gives up the room this one takes.
  const cramped = bite.k === 'choice' && !!backButton;

  /** `over`: Continue is showing, so there is no forward arrow. */
  const frame = (board: ComponentChildren, panel: ComponentChildren, actions: ComponentChildren, over: boolean, turn: Color) => (
    <main class={`bs bite${cramped ? ' cramped' : ''}`}>
      <header class="bs-head">
        <Button variant="ghost" icon="back" label="Leave" onClick={onBack} />
        <div class="bite-top">
          {(name || looking) && (
            <span class="bite-name">{!looking ? name : bite.id.endsWith('~') ? 'Looking back' : `Looking back: step ${at + 1} of ${bites.length}`}</span>
          )}
          <div class="bite-bar" role="progressbar" aria-valuenow={cleared} aria-valuemax={bites.length}>
            <i style={{ width: `${(cleared / bites.length) * 100}%` }} />
          </div>
        </div>
        {help && <button type="button" class="bite-help" aria-label="What this lesson teaches" onClick={() => setHelping(true)}><span aria-hidden="true">?</span></button>}
      </header>
      {help && helping && (
        <Sheet title={help.title} onClose={() => setHelping(false)}>{help.body(() => setHelping(false))}</Sheet>
      )}
      <div class="bite-head">
        <div class="bite-title"><h1>{heading}</h1><TurnChip color={turn} /></div>
        {/* The chip above says whose move it is, and one line is kept free so that it stays put. */}
        <p>{question.replace(turn === 'white' ? /^White to move\. / : /^Black to move\. /, '') || '\u00a0'}</p>
      </div>
      <div class="bs-board">{board}</div>
      <section class="bs-panel" aria-live="polite">{panel}</section>
      <footer class="bs-actions">
        {backButton}
        {actions}
        {looking && !over && <Button icon="next" label="Forward a step" onClick={next} disabled={busy} />}
      </footer>
    </main>
  );

  if (bite.k === 'play') {
    // Looked at again it starts afresh, and the attempt kept for the live one is left alone.
    return (
      <PlayStep key={looking ? `${bite.id}:back` : bite.id} keepAs={looking ? undefined : `unit:${bite.id}`} step={{ k: 'play', fen: bite.fen, goal: bite.goal, text: bite.ask }} title={PROMPT.play} sub="" explain
        maxMoves={bite.maxMoves} onBack={onBack} onNext={next}
        onResult={(ok, _, abandoned) => { if (!abandoned) playedOut(ok); }}
        finished={(ok, again) => <>
          {!ok && <Button icon="refresh" onClick={again}>Again</Button>}
          <Button variant="primary" onClick={next}>Continue</Button>
        </>}
        layout={(parts) => frame(parts.board, parts.panel, parts.actions, parts.over, parts.turn)} />
    );
  }

  const lineNote = note && (
    <div class={`bite-say${note.bad ? ' wrong' : ''}`}>
      <strong>{note.title}</strong>
      {note.text && <p>{note.text}</p>}
      {note.then && <p>{note.then}</p>}
    </div>
  );
  // A test keeps the hints it has always had.
  // In a line, once the move has been shown there is nothing left to press.
  const open = state === 'ask' && slips.current.here < 3;
  const canHint = open && (retry ? ['move', 'two', 'punish', 'line', 'tap'].includes(bite.k) : bite.k === 'line' || (bite.k === 'move' && !!bite.hint));
  const canShow = open && retry && slips.current.here > 0;
  return frame(
    <Board scene={bite.id} sync={rev} fen={fen} orientation={orientation} lastMove={view.last} arrows={[...watchArrow, ...shownArrows, ...arrow]}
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
      : bite.k === 'note' ? <div class="bite-say"><strong>{bite.answer}</strong><p>{bite.why}</p></div>
        : bite.k === 'choice' ? (
          <div class={`choices${bite.options.join('').length > 100 ? ' long' : ''}`}>
            {bite.options.map((o, i) => (
              <button type="button" key={o} class={picked === i ? 'on' : ''} disabled={struck.includes(i)} onClick={() => choose(i)}>{o}</button>
            ))}
          </div>
        ) : bite.k === 'speed' ? (
          <div class="speed-bar"><i style={{ width: `${left * 100}%` }} /></div>
        ) : note ? lineNote
          : bite.k === 'tap' && hits.length ? <p class="bite-text">{hits.length} of {bite.squares.length} found. Keep going.</p>
            // The reason for a move is read while looking at it, not only after. The stand-in for a missing one is no reason.
            : bite.k === 'watch' && bite.why !== defaultWhy(bite) ? <p class="bite-text">{bite.why}</p> : null,
    done || bite.k === 'show' || bite.k === 'note' ? <Button variant="primary" onClick={next}>Continue</Button>
      : canHint || canShow ? <>
        {canHint && <Button icon="hint" disabled={!ready || hintsLeft <= 0} onClick={hint}>Hint</Button>}
        {canShow && <Button disabled={!ready} onClick={showMe}>Show me</Button>}
      </> : null,
    done || bite.k === 'show' || bite.k === 'note',
    turnOf(fen),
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

