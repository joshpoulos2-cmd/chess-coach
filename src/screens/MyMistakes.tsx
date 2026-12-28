import { Chess } from 'chess.js';
import { useEffect, useMemo, useRef, useState } from 'preact/hooks';
import { back, go, store, useStore } from '../app';
import { lineSan, sanOf, tryMove } from '../core/chess';
import { CLASS_NAME, PHASES } from '../core/classify';
import { getEngine } from '../core/engine';
import {
  addedToday, ALL_MISTAKES, collectMistakes, filterMistakes, inOrder, KIND_NAME, NEW_A_DAY, recordMistake,
  type Filed, type Mistake, type MistakeFilters,
} from '../core/mistakes';
import { goodEnough } from '../core/practice';
import { acceptedMoves, terminalEval } from '../core/review';
import { play } from '../core/sound';
import { Backfill } from '../ui/Backfill';
import { Board } from '../ui/Board';
import { BoardScreen, Button, Feedback, List, Page, Row } from '../ui/common';
import '../styles/mygames.css';

const PAGE = 30;
// Kept while the app is open, so coming back keeps your choice.
let filters: MistakeFilters = ALL_MISTAKES;
let round: Mistake[] = [];

const moveNo = (fen: string) => `${fen.split(' ')[5]}${fen.split(' ')[1] === 'w' ? '.' : '...'}`;
const cap = (s: string) => s[0]!.toUpperCase() + s.slice(1);
const SPEED = { bullet: 'Bullet', blitz: 'Blitz', rapid: 'Rapid', none: 'No clock' } as const;

export function MyMistakes() {
  const { data: { games, profile, cards }, version } = useStore();
  const [f, setF] = useState(filters);
  const [shown, setShown] = useState(PAGE);
  const all = useMemo(() => collectMistakes(games), [version]);
  const list = filterMistakes(all, f);
  const set = (next: Partial<MistakeFilters>) => { setF((filters = { ...f, ...next })); setShown(PAGE); };
  const tries = profile.mistakeTries ?? {};
  const openings = [...new Set(all.flatMap((m) => (m.opening ? [m.opening] : [])))].sort();
  const select = <K extends keyof MistakeFilters>(key: K, label: string, options: [string, string][]) => (
    <select aria-label={label} value={f[key]} onChange={(e) => set({ [key]: e.currentTarget.value })}>
      {options.map(([v, name]) => <option key={v} value={v}>{name}</option>)}
    </select>
  );
  const start = (from: Mistake[]) => { round = from; go('/mymistakes/solve'); };
  const added = addedToday(cards);

  return (
    <Page title="My mistakes" back={() => back('/you')}>
      <Backfill />
      {!all.length ? (
        <section class="panel">
          <p>Mistakes and blunders from your reviewed games appear here as positions to solve. None yet.</p>
          <Button onClick={() => go('/import')}>Import games</Button>
        </section>
      ) : <>
        <div class="filters">
          {select('kind', 'Kind', [['all', 'Every kind'], ...Object.entries(KIND_NAME)])}
          {select('phase', 'Phase', [['all', 'Any phase'], ...PHASES.map((p): [string, string] => [p, cap(p)])])}
          {select('opening', 'Opening', [['all', 'Any opening'], ...openings.map((o): [string, string] => [o, o])])}
          {select('speed', 'Time control', [['all', 'Any clock'], ...Object.entries(SPEED)])}
        </div>
        <p class="muted small">
          {list.length} {list.length === 1 ? 'position' : 'positions'}, {list.filter((m) => tries[m.id]?.ok).length} solved.
          {' '}Missed ones join your reviews, up to {NEW_A_DAY} new a day ({added} today).
        </p>
        <Button variant="primary" block disabled={!list.length} onClick={() => start(inOrder(list, tries))}>Solve them</Button>
        <List>
          {list.slice(0, shown).map((m) => (
            <Row key={m.id} title={`${moveNo(m.fen)} ${m.playedSan}: ${KIND_NAME[m.kind].toLowerCase()}`}
              sub={`${m.opening ?? cap(m.phase)}, ${new Date(m.t).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })}`}
              trail={tries[m.id] ? (tries[m.id]!.ok ? 'Solved' : 'Missed') : undefined}
              onClick={() => start([m, ...inOrder(list, tries).filter((x) => x.id !== m.id)])} />
          ))}
          {list.length > shown && <Row title="Show more" onClick={() => setShown(shown + PAGE)} />}
        </List>
      </>}
    </Page>
  );
}

const FILED: Record<Filed, string> = {
  added: 'It will come back in your reviews.',
  already: 'It is already in your reviews.',
  full: `${NEW_A_DAY} new review cards today already, so this one stays here for another day.`,
  none: '',
};

type State = { k: 'try' } | { k: 'checking' | 'right' | 'wrong'; uci: string } | { k: 'shown' } | { k: 'error' };
/** The engine's lines: after the game move, and from the position. */
interface Lines { reply: string[]; best: string[] }

function Solve({ m, n, of, onNext }: { m: Mistake; n: number; of: number; onNext: () => void }) {
  const [state, setState] = useState<State>({ k: 'try' });
  const [view, setView] = useState<'answer' | 'game' | 'best'>('answer');
  const [lines, setLines] = useState<Lines | null>(null);
  const [filed, setFiled] = useState<Filed>('none');
  const counted = useRef(false);
  const abort = useRef(new AbortController());
  useEffect(() => () => abort.current.abort(), []);

  const afterGame = useMemo(() => { const c = new Chess(m.fen); tryMove(c, m.played); return c.fen(); }, [m.id]);
  const done = state.k === 'right' || state.k === 'shown';

  // Only the first go counts.
  const record = async (ok: boolean) => {
    if (counted.current) return;
    counted.current = true;
    let accept: string[] = [];
    if (!ok) {
      accept = await acceptedMoves(getEngine(), m.fen, abort.current.signal).catch(() => [m.best]);
      accept = accept.filter((u) => u !== m.played);
      if (!accept.length) accept = [m.best];
    }
    let out: Filed = 'none';
    await store.commit((tx) => { out = recordMistake(tx, m, ok, accept); });
    setFiled(out);
  };

  const explainLines = async () => {
    const engine = getEngine();
    const signal = abort.current.signal;
    try {
      const reply = terminalEval(afterGame) ? [] : (await engine.analyse(afterGame, { movetime: 600, signal })).lines[0]?.pv ?? [];
      const best = (await engine.analyse(m.fen, { movetime: 600, signal })).lines[0]?.pv ?? [];
      setLines({ reply, best: best[0] === m.best ? best : [m.best] });
    } catch { /* the note already says what was wrong */ }
  };

  const onMove = async (uci: string) => {
    setState({ k: 'checking', uci });
    try {
      const ok = uci !== m.played && (uci === m.best || await goodEnough(getEngine(), m.fen, uci, abort.current.signal));
      play(ok ? 'success' : 'fail');
      setState({ k: ok ? 'right' : 'wrong', uci });
      await record(ok);
      if (ok) await explainLines();
    } catch (e) {
      if ((e as Error).name !== 'AbortError') setState({ k: 'error' });
    }
  };
  const show = async () => {
    setState({ k: 'shown' });
    await record(false);
    await explainLines();
  };

  const uci = 'uci' in state ? state.uci : null;
  const board = new Chess(m.fen);
  const tried = uci ? tryMove(board, uci) : null;
  const arrow = (u: string | undefined, color: 'green' | 'red') => (u ? [{ from: u.slice(0, 2), to: u.slice(2, 4), color }] : []);
  const shownFen = view === 'game' ? afterGame : view === 'best' ? m.fen : tried ? board.fen() : m.fen;

  return (
    <BoardScreen
      title="My mistakes" sub={`${n} of ${of}. You had ${m.color}.`} onBack={() => back('/mymistakes')} turn={state.k === 'try' && view === 'answer' ? m.color : undefined}
      board={<Board fen={shownFen} orientation={m.color}
        lastMove={view === 'game' ? [m.played.slice(0, 2), m.played.slice(2, 4)] : view === 'answer' && tried ? [tried.from, tried.to] : null}
        arrows={view === 'game' ? arrow(lines?.reply[0], 'red') : view === 'best' ? arrow(m.best, 'green') : []}
        movable={state.k === 'try' ? m.color : false} onMove={(u) => void onMove(u)} />}
      panel={<>
        {view === 'game' ? (
          <Feedback tone="bad" title={`${m.playedSan}: ${CLASS_NAME[m.cls]}`}>
            {m.note}{lines?.reply.length ? ` The best answer to it: ${lineSan(afterGame, lines.reply, 5)}.` : ''}
          </Feedback>
        ) : view === 'best' ? (
          <Feedback tone="good" title={`${m.bestSan} was the move`}>
            {lines && lines.best.length > 1 ? `The line goes ${lineSan(m.fen, lines.best, 5)}.` : 'The arrow shows it.'}
          </Feedback>
        ) : state.k === 'checking' ? <Feedback title={`Checking ${tried?.san ?? ''}`}>One moment.</Feedback>
          : state.k === 'right' ? <Feedback tone="good" title={`${tried!.san} is good`}>You played {m.playedSan} in the game.{tried!.san !== m.bestSan ? ` The engine likes ${m.bestSan} best.` : ''}</Feedback>
          : state.k === 'wrong' ? <Feedback tone="bad" title="Not this one">{uci === m.played ? 'That is the move from the game. ' : `${sanOf(m.fen, uci!)} is not strong enough. `}{FILED[filed]}</Feedback>
          : state.k === 'shown' ? <Feedback title={`${m.bestSan} was stronger`}>{m.note} {FILED[filed]}</Feedback>
          : state.k === 'error' ? <Feedback tone="warn" title="Could not check that">Try the move again.</Feedback>
          : <Feedback title="Find a better move">You played {m.playedSan} here, which was graded “{CLASS_NAME[m.cls]}”.</Feedback>}
        {done && (
          <div class="mine-links">
            <Button variant={view === 'game' ? 'primary' : 'secondary'} onClick={() => setView(view === 'game' ? 'answer' : 'game')}>Why {m.playedSan} failed</Button>
            <Button variant={view === 'best' ? 'primary' : 'secondary'} onClick={() => setView(view === 'best' ? 'answer' : 'best')}>What was right</Button>
            {m.theme && <Button onClick={() => go(`/puzzles/train/${m.theme}`)}>Practise this pattern</Button>}
            <Button variant="ghost" onClick={() => go(`/analysis/${encodeURIComponent(m.gameId)}`)}>See the game</Button>
          </div>
        )}
      </>}
      actions={<>
        {(state.k === 'wrong' || state.k === 'error') && <Button onClick={() => setState({ k: 'try' })}>Try again</Button>}
        {!done && <Button icon="eye" disabled={state.k === 'checking'} onClick={() => void show()}>Show it</Button>}
        {done && <Button variant="primary" onClick={onNext}>{n === of ? 'Finish' : 'Next'}</Button>}
      </>}
    />
  );
}

export function SolveMistakes() {
  const [list] = useState(() => (round.length ? round
    : inOrder(filterMistakes(collectMistakes(store.data.games), filters), store.data.profile.mistakeTries)));
  const [n, setN] = useState(0);
  const m = list[n];
  if (!m) { go('/mymistakes', true); return null; }
  return <Solve key={m.id} m={m} n={n + 1} of={list.length}
    onNext={() => (n + 1 < list.length ? setN(n + 1) : back('/mymistakes'))} />;
}
