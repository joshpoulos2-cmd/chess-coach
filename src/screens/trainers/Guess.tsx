import games from '#games';
import { Chess } from 'chess.js';
import { useEffect, useMemo, useRef, useState } from 'preact/hooks';
import { store, useStore } from '../../app';
import { replay, sanOf, tryMove, uciOf } from '../../core/chess';
import { praise } from '../../core/classify';
import { loadEco } from '../../core/eco';
import { getEngine, type Analysis } from '../../core/engine';
import { explain } from '../../core/explain';
import { bestKey, guessPoints, lost, MAX_POINTS, percent, startPly } from '../../core/guess';
import { buildLine } from '../../core/pgn';
import { terminalEval } from '../../core/review';
import { play } from '../../core/sound';
import type { Color } from '../../core/types';
import { Board } from '../../ui/Board';
import { BoardScreen, Button, Feedback, List, Page, Row, Segmented, Sheet } from '../../ui/common';
import { leave } from '../../ui/Round';

interface Source { id: string; title: string; sub: string; side: Color; startFen: string; moves: () => string[]; length: number }

const DEPTH = 13;

const modelSources = (): Source[] => games.map((g) => ({
  id: g.id, title: g.title, sub: `${g.white} vs ${g.black}, ${g.year}`, side: g.side,
  startFen: new Chess().fen(), moves: () => buildLine(g.pgn).map((m) => m.uci), length: 99,
}));

export function GuessTrainer() {
  const { games: mine, profile } = useStore().data;
  const [tab, setTab] = useState<'models' | 'mine'>('models');
  const [picked, setPicked] = useState<Source | null>(null);
  const [run, setRun] = useState<{ source: Source; side: Color; n: number } | null>(null);
  const imported = useMemo((): Source[] => Object.values(mine)
    .filter((g) => g.source !== 'bot' && g.moves.length >= 12)
    .sort((a, b) => b.t - a.t).slice(0, 60)
    .map((g) => ({
      id: g.id, title: `${g.white} vs ${g.black}`, side: g.userColor,
      sub: `${new Date(g.t).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })}, ${g.result}`,
      startFen: g.startFen, moves: () => g.moves, length: g.moves.length,
    })), [mine]);
  const models = useMemo(modelSources, []);

  if (run) {
    return <Play key={run.n} source={run.source} side={run.side} onDone={() => setRun(null)}
      onAgain={() => setRun({ ...run, n: run.n + 1 })} />;
  }
  const best = (id: string) => {
    const w = profile.best?.[bestKey(id, 'white')], b = profile.best?.[bestKey(id, 'black')];
    return [w !== undefined && `White ${w}%`, b !== undefined && `Black ${b}%`].filter(Boolean).join(', ');
  };
  const list = tab === 'models' ? models : imported;
  return (
    <Page title="Guess the move" back={leave}>
      <p class="muted">Pick a game and a side. After the opening you choose every move for that side, and the engine marks each one.</p>
      <Segmented label="Games" value={tab} onChange={setTab} options={[['models', 'Model games'], ['mine', 'Imported games']]} />
      {list.length ? (
        <List>
          {list.map((s) => <Row key={s.id} title={s.title} sub={s.sub} trail={best(s.id) || undefined} onClick={() => setPicked(s)} />)}
        </List>
      ) : <p class="muted">No imported games yet. Import them from the You tab and they will appear here.</p>}
      {picked && (
        <Sheet title={picked.title} onClose={() => setPicked(null)}>
          <p class="muted">Which side will you play?{tab === 'models' ? ` The lessons of this game are on ${picked.side === 'white' ? "White's" : "Black's"} side.` : ''}</p>
          {(['white', 'black'] as const).map((side) => (
            <Button key={side} block variant={side === picked.side ? 'primary' : 'secondary'} onClick={() => { setRun({ source: picked, side, n: 0 }); setPicked(null); }}>
              {side === 'white' ? 'White' : 'Black'}
            </Button>
          ))}
        </Sheet>
      )}
    </Page>
  );
}

interface Judged { points: number; title: string; text: string; yours: { from: string; to: string } | null }

function Play({ source, side, onDone, onAgain }: { source: Source; side: Color; onDone: () => void; onAgain: () => void }) {
  const moves = useMemo(source.moves, [source.id]);
  const { fens, sans } = useMemo(() => replay(source.startFen, moves), [moves]);
  const end = sans.length;
  const [pos, setPos] = useState<number | null>(null);
  const [judged, setJudged] = useState<Judged | null>(null);
  const [checking, setChecking] = useState(false);
  const [failed, setFailed] = useState(false);
  const [tally, setTally] = useState({ points: 0, moves: 0, best: 0 });
  const [rev, setRev] = useState(0);
  const [tried, setTried] = useState<string | null>(null);
  const abort = useRef(new AbortController());
  const ready = useRef<{ pos: number; job: Promise<Analysis> } | null>(null);
  const [before] = useState(() => store.data.profile.best?.[bestKey(source.id, side)]);
  useEffect(() => () => abort.current.abort(), []);

  const myTurn = (n: number) => fens[n]!.split(' ')[1] === side[0];
  /** The first of your turns at or after a ply, or the end. */
  const nextTurn = (n: number) => (n < end && !myTurn(n) ? n + 1 : n);

  useEffect(() => {
    void loadEco().then((eco) => setPos(nextTurn(startPly(eco, fens))));
  }, []);

  const over = pos !== null && pos >= end;
  const analyse = (fen: string) => getEngine().analyse(fen, { depth: DEPTH, signal: abort.current.signal });
  const think = (n: number) => {
    if (ready.current?.pos !== n) {
      const job = analyse(fens[n]!);
      job.catch(() => { if (ready.current?.pos === n) ready.current = null; });
      ready.current = { pos: n, job };
    }
    return ready.current.job;
  };
  // Start on the position while you do.
  useEffect(() => { if (pos !== null && pos < end && !judged) void think(pos).catch(() => {}); }, [pos]);

  useEffect(() => {
    if (!over || !tally.moves) return;
    play('success');
    const key = bestKey(source.id, side), value = percent(tally.points, tally.moves);
    void store.commit((tx) => {
      if (value >= (tx.profile.best?.[key] ?? 0)) tx.profile.best = { ...tx.profile.best, [key]: value };
    });
  }, [over]);

  const evaluate = async (fen: string) => {
    const done = terminalEval(fen);
    return done ? { ...done, best: '', lines: [] } : analyse(fen);
  };

  const guess = async (uci: string) => {
    const n = pos!;
    const fen = fens[n]!;
    const c = new Chess(fen);
    const mine = tryMove(c, uci);
    if (!mine) return;
    const game = moves[n]!;
    const same = uciOf(mine) === game;
    setTried(c.fen());
    setChecking(true);
    setFailed(false);
    try {
      const at = await think(n);
      const yours = await evaluate(c.fen());
      const theirs = same ? yours : await evaluate(fens[n + 1]!);
      const sign = side === 'white' ? 1 : -1;
      const best = at.cp * sign;
      // The engine's own choice is worth exactly the best, whatever a second look says.
      const value = (u: string, cp: number) => (u === at.best ? best : cp * sign);
      const g = { best, game: value(game, theirs.cp), yours: value(uci, yours.cp), same };
      const points = guessPoints(g);
      const gameSan = sans[n]!;
      const drop = lost(best, g.yours);
      const why = drop > 5 && uci !== at.best
        ? explain({ fen, played: uci, before: at, after: yours, bestPv: at.lines[0]?.pv ?? [at.best], replyPv: yours.lines[0]?.pv ?? [] }).text
        : uci === at.best ? praise('best', mine.san, fen, at.best) : praise('excellent', mine.san, fen, at.best);
      const about = same ? `That is the move from the game.` : `The game went ${gameSan}.`;
      const better = at.best !== game && at.best !== uci && lost(best, g.game) > 5 ? ` The engine prefers ${sanOf(fen, at.best)} to the game move.` : '';
      setTally((t) => ({ points: t.points + points, moves: t.moves + 1, best: t.best + Number(uci === at.best) }));
      setJudged({ points, title: `${mine.san}: ${points} of ${MAX_POINTS}`, text: `${about} ${why}${better}`, yours: same ? null : { from: mine.from, to: mine.to } });
      play(points >= 2 ? 'success' : points ? 'tick' : 'fail');
    } catch (e) {
      if ((e as Error).name === 'AbortError') return;
      // A move that could not be checked is neither scored nor lost.
      setFailed(true);
      setRev((r) => r + 1);
    } finally {
      setChecking(false);
      setTried(null);
    }
  };

  const next = () => {
    setJudged(null);
    setPos(nextTurn(pos! + 1));
  };

  const at = pos ?? 0;
  const shown = judged ? at + 1 : at;
  const last = shown ? moves[shown - 1]! : null;
  const moveName = (i: number) => {
    const f = fens[i]!.split(' ');
    return `${f[5]}${f[1] === 'w' ? '.' : '...'} ${sans[i]}`;
  };
  const score = percent(tally.points, tally.moves);
  const turn = side === 'white' ? 'White' : 'Black';

  return (
    <BoardScreen
      title={source.title} sub={`Guessing for ${turn}`} onBack={onDone} right={pos === null ? undefined : `${tally.points} pts`}
      turn={pos !== null && !over && !judged && !checking ? side : undefined}
      board={<Board sync={rev} fen={tried ?? fens[shown]!} orientation={side}
        lastMove={tried || !last ? null : [last.slice(0, 2), last.slice(2, 4)]}
        arrows={judged?.yours ? [{ ...judged.yours, color: 'blue' }] : []}
        movable={pos !== null && !over && !judged && !checking ? side : false} onMove={(u) => void guess(u)} />}
      panel={pos === null ? <Feedback title="Setting up the game">Playing through the opening.</Feedback>
        : over ? (tally.moves
          ? <Feedback tone={score >= 50 ? 'good' : 'info'} title={`${tally.points} of ${tally.moves * MAX_POINTS} points, ${score}%`}>
            {tally.best} of your {tally.moves} moves were the engine's first choice. {before === undefined ? 'This is your first score for this game and side.' : score > before ? `A new best. It was ${before}%.` : `Your best is ${before}%.`}
          </Feedback>
          : <Feedback title="Nothing to guess">This game is too short for this side.</Feedback>)
          : checking ? <Feedback title="Checking">Comparing your move with the game and the engine.</Feedback>
            : judged ? <Feedback tone={judged.points >= 2 ? 'good' : judged.points ? 'info' : 'bad'} title={judged.title}>{judged.text}</Feedback>
              : <Feedback tone={failed ? 'warn' : 'info'} title={failed ? 'Could not check that move' : undefined}>
                {failed ? 'Play it again.' : at ? `The last move was ${moveName(at - 1)}. What comes next?` : 'What is the first move?'}
              </Feedback>}
      actions={over ? <>
        <Button onClick={onDone}>Other games</Button>
        <Button variant="primary" onClick={onAgain}>Again</Button>
      </> : judged ? <Button variant="primary" onClick={next}>{nextTurn(at + 1) >= end ? 'See score' : 'Next'}</Button> : null}
    />
  );
}
