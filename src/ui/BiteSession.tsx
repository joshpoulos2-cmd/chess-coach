// Plays a queue of bites one screen at a time. The board and the feedback never move.
import { Chess, type PieceSymbol, type Square } from 'chess.js';
import { useEffect, useRef, useState } from 'preact/hooks';
import { sanOf, tryMove } from '../core/chess';
import { graded, type Ask, type Bite } from '../core/bites';
import { getEngine } from '../core/engine';
import { goodEnough } from '../core/practice';
import { play } from '../core/sound';
import type { Color } from '../core/types';
import { Board, type Arrow } from './Board';
import { Button } from './common';
import { Icon } from './icons';

export interface SessionResult { asked: number; right: number; combo: number; /** Average milliseconds per move answered. */ ms: number }

interface Props {
  bites: Bite[];
  orientation: Color;
  onBack: () => void;
  /** Called for each bite answered wrongly the first time. */
  onMiss?: (b: Bite) => void;
  onEnd: (r: SessionResult) => void;
  /** A missed bite comes back at the end. Off for a test. */
  retry?: boolean;
}

interface View { fen: string; last: [string, string] | null }
type State = 'ask' | 'checking' | 'right' | 'wrong';

const show = (fen: string, uci?: string): View => ({ fen, last: uci ? [uci.slice(0, 2), uci.slice(2, 4)] : null });
const after = (fen: string, uci: string) => { const c = new Chess(fen); tryMove(c, uci); return c.fen(); };
const turnOf = (fen: string): Color => (fen.split(' ')[1] === 'w' ? 'white' : 'black');

const PROMPT: Record<Bite['k'], string> = {
  watch: 'Watch, then play it', move: 'Play the move', two: 'Play the next two moves', choice: 'Choose one', tap: 'Tap the square',
  setup: 'Finish the setup', punish: 'Punish the mistake', speed: 'Speed round',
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
        <button type="button" key={f + r} data-square={f + r} aria-label={f + r} class={marks[f + r] ?? ''} onClick={() => onTap(f + r)} />
      )))}
    </div>
  );
}

export function BiteSession({ bites, orientation, onBack, onMiss, onEnd, retry = true }: Props) {
  const [queue, setQueue] = useState(bites);
  const [index, setIndex] = useState(0);
  const [cleared, setCleared] = useState(0);
  const [state, setState] = useState<State>('ask');
  const [view, setView] = useState<View>({ fen: bites[0] ? startFen(bites[0]) : new Chess().fen(), last: null });
  const [ready, setReady] = useState(false);
  const [step, setStep] = useState(0);
  const [picked, setPicked] = useState<number | null>(null);
  const [tapped, setTapped] = useState<{ sq: string; ok: boolean } | null>(null);
  const [said, setSaid] = useState({ title: '', text: '' });
  const [arrow, setArrow] = useState<Arrow[]>([]);
  const [rev, setRev] = useState(0);
  const [left, setLeft] = useState(1);
  const tally = useRef({ asked: 0, right: 0, run: 0, combo: 0, ms: 0, moves: 0, speedMisses: 0 });
  const shownAt = useRef(Date.now());
  /** A bite is scored once, however many times an answer arrives. */
  const scored = useRef('');
  const timers = useRef<number[]>([]);
  const later = (fn: () => void, ms: number) => timers.current.push(window.setTimeout(fn, ms));
  const stop = () => { timers.current.forEach(clearTimeout); timers.current = []; };
  const abort = useRef(new AbortController());
  useEffect(() => () => { stop(); abort.current.abort(); }, []);
  const bite = queue[index]!;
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
    setState('ask'); setStep(0); setPicked(null); setTapped(null); setArrow([]); setLeft(1); setRev((n) => n + 1);
    tally.current.speedMisses = 0;
    if (bite.k === 'watch' || bite.k === 'move') setUp(bite.fen, bite.prev);
    else if (bite.k === 'two') setUp(bite.first.fen, bite.first.prev);
    else if (bite.k === 'punish') setUp(bite.fen, bite.before);
    else if (bite.k === 'speed') setUp(bite.items[0]!.fen, bite.items[0]!.prev);
    else { setView(show(bite.fen)); setReady(true); shownAt.current = Date.now(); }
  }, [index]);

  // The speed round runs against the clock.
  useEffect(() => {
    if (bite.k !== 'speed' || state !== 'ask' || !ready) return;
    const end = Date.now() + bite.seconds * 1000;
    const t = setInterval(() => {
      const rest = (end - Date.now()) / (bite.seconds * 1000);
      setLeft(Math.max(0, rest));
      if (rest <= 0) { clearInterval(t); speedAnswer(bite.items[step]!, null); }
    }, 100);
    return () => clearInterval(t);
  }, [index, step, ready, state]);

  const finishBite = (ok: boolean, title: string, text: string) => {
    if (scored.current === bite.id) return;
    scored.current = bite.id;
    const t = tally.current;
    const firstTry = !bite.id.endsWith('~');
    if (graded(bite) && firstTry) {
      t.asked++;
      if (ok) { t.right++; t.run++; t.combo = Math.max(t.combo, t.run); }
      else { t.run = 0; onMiss?.(bite); }
    }
    if (ok || !retry || !firstTry) setCleared((c) => c + 1);
    else setQueue((q) => [...q, { ...bite, id: `${bite.id}~` }]);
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

  const speedAnswer = (item: Ask, uci: string | null) => {
    if (bite.k !== 'speed') return;
    const ok = !!uci && item.accept.includes(uci);
    if (uci && ok) made(item.fen, uci);
    const next = () => {
      const n = step + 1;
      if (n >= bite.items.length) {
        const good = tally.current.speedMisses <= 1;
        return finishBite(good, good ? 'Quick and right' : 'Take them a little slower',
          `${bite.items.length - tally.current.speedMisses} of ${bite.items.length} in time.`);
      }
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
        return finishBite(true, same ? bite.san : `${sanOf(bite.fen, uci)} works too`, same ? bite.why : `This path plays ${bite.san}. ${bite.why}`);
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
    finishBite(ok, ok ? 'Right' : bite.options[bite.answer]!, bite.why);
  };

  const tap = (sq: string) => {
    if (state !== 'ask') return;
    if (bite.k === 'tap') {
      const ok = bite.squares.includes(sq);
      setTapped({ sq, ok });
      return finishBite(ok, ok ? 'That square' : `It was ${bite.squares.join(' or ')}`, bite.why);
    }
    if (bite.k !== 'setup') return;
    const goal = bite.pieces[step]!;
    if (sq !== goal.to) {
      setTapped({ sq, ok: false });
      play('fail');
      // Two wrong tries show the square.
      tally.current.speedMisses++;
      if (tally.current.speedMisses >= 2) return finishBite(false, `The ${NAMES[goal.piece.toLowerCase()]} goes to ${goal.to}`, bite.why);
      return;
    }
    setTapped({ sq, ok: true });
    setView(show(place(view.fen, goal.piece, goal.to)));
    play('move');
    if (step + 1 >= bite.pieces.length) return finishBite(tally.current.speedMisses === 0, 'All in place', bite.why);
    setStep(step + 1);
  };

  const next = () => {
    if (index + 1 < queue.length) return setIndex(index + 1);
    const t = tally.current;
    onEnd({ asked: t.asked, right: t.right, combo: t.combo, ms: t.moves ? t.ms / t.moves : 0 });
  };

  const fen = view.fen;
  const movesNow = state === 'ask' && ready && ['watch', 'move', 'two', 'punish', 'speed'].includes(bite.k);
  const watchArrow: Arrow[] = bite.k === 'watch' && state === 'ask' && ready ? [{ from: bite.uci.slice(0, 2), to: bite.uci.slice(2, 4) }] : [];
  const marks: Record<string, string> = tapped ? { [tapped.sq]: tapped.ok ? 'right' : 'wrong' } : {};
  if (state === 'wrong' && bite.k === 'tap') for (const s of bite.squares) marks[s] = 'right';

  const question = bite.k === 'choice' || bite.k === 'tap' ? bite.ask
    : bite.k === 'punish' ? bite.ask
      : bite.k === 'setup' ? `Where does your ${NAMES[bite.pieces[step]!.piece.toLowerCase()]} belong?`
        : bite.k === 'watch' ? `Play ${bite.san}` : bite.k === 'speed' ? `${step + 1} of ${bite.items.length}` : 'From memory';
  const done = state === 'right' || state === 'wrong';
  const pop = state === 'right' && (bite.k === 'watch' || bite.k === 'move' || bite.k === 'punish' || bite.k === 'two') && view.last ? view.last[1] : null;

  return (
    <main class="bs bite">
      <header class="bs-head">
        <Button variant="ghost" icon="back" label="Leave" onClick={onBack} />
        <div class="bite-bar" role="progressbar" aria-valuenow={cleared} aria-valuemax={bites.length}>
          <i style={{ width: `${(cleared / bites.length) * 100}%` }} />
        </div>
      </header>
      <div class="bite-head"><h1>{PROMPT[bite.k]}</h1><p>{question}</p></div>
      <div class="bs-board">
        <Board key={rev} fen={fen} orientation={orientation} lastMove={view.last} arrows={[...watchArrow, ...arrow]}
          movable={movesNow ? turnOf(fen) : false} onMove={(u) => void onMove(u)}>
          {(bite.k === 'tap' || bite.k === 'setup') && <Taps orientation={orientation} onTap={tap} marks={marks} />}
          {pop && <Pop square={pop} orientation={orientation} />}
        </Board>
      </div>
      <section class="bs-panel" aria-live="polite">
        {done ? (
          <div class={`bite-say ${state}`} key={`${bite.id}${state}`}>
            <strong><Icon name={state === 'right' ? 'check' : 'close'} size={20} />{said.title}</strong>
            <p>{said.text}</p>
          </div>
        ) : bite.k === 'choice' ? (
          <div class="choices">
            {bite.options.map((o, i) => (
              <button type="button" key={o} class={picked === i ? 'on' : ''} onClick={() => choose(i)}>{o}</button>
            ))}
          </div>
        ) : bite.k === 'speed' ? (
          <div class="speed-bar"><i style={{ width: `${left * 100}%` }} /></div>
        ) : state === 'checking' ? <p class="muted">Checking that move.</p> : null}
      </section>
      <footer class="bs-actions">
        {done && <Button variant="primary" onClick={next}>Continue</Button>}
      </footer>
    </main>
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

