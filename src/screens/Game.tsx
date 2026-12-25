import { useEffect, useMemo, useRef, useState } from 'preact/hooks';
import { back, go, store, useStore } from '../app';
import { botMove } from '../core/bot';
import { replay, tryMove, uciOf } from '../core/chess';
import { getEngine, type Analysis } from '../core/engine';
import { loadEco, openingName } from '../core/eco';
import { explain } from '../core/explain';
import { recordGame } from '../core/record';
import { winDrop } from '../core/review';
import { play } from '../core/sound';
import type { CurrentGame, Game as GameRecord, Result } from '../core/types';
import { Board, type Arrow } from '../ui/Board';
import { BoardScreen, Button, Feedback, Sheet } from '../ui/common';
import { usePlanStep } from '../ui/PlanNext';

interface Ending { title: string; text: string; tone: 'good' | 'bad' | 'info'; gameId: string }

function movesText(sans: string[]) {
  return sans.map((s, i) => (i % 2 === 0 ? `${i / 2 + 1}. ${s}` : s)).slice(-10).join(' ');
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
  const [ending, setEnding] = useState<Ending | null>(null);
  const [warning, setWarning] = useState<string | null>(null);
  const [checking, setChecking] = useState(false);
  const [hint, setHint] = useState<Arrow | null>(null);
  const [error, setError] = useState('');
  const [retry, setRetry] = useState(0);
  const [confirm, setConfirm] = useState(false);
  const abort = useRef(new AbortController());
  const baseline = useRef<{ fen: string; a: Promise<Analysis> } | null>(null);
  const plan = usePlanStep('game');
  const gameMoves = (chess.history({ verbose: true }) as { from: string; to: string }[]);
  const lastMove = gameMoves.at(-1);

  useEffect(() => () => abort.current.abort(), []);

  const save = (patch: Partial<CurrentGame>) => store.commit((tx) => {
    const c = tx.data.current;
    if (c?.id === game.id) tx.current({ ...c, ...patch });
  });

  const finish = async (result: Result, text: string) => {
    const g = store.data.current;
    if (!g || g.id !== game.id) return;
    abort.current.abort();
    const score = result === '1/2-1/2' ? 0.5 : (result === '1-0') === (g.userColor === 'white') ? 1 : 0;
    const before = store.data.profile.elo.play;
    const record: GameRecord = {
      id: g.id, t: Date.now(), source: 'bot', userColor: g.userColor, startFen: g.startFen, moves: g.moves,
      white: g.userColor === 'white' ? 'You' : `Coach ${g.botElo}`,
      black: g.userColor === 'black' ? 'You' : `Coach ${g.botElo}`,
      result, botElo: g.botElo, rated: g.rated,
    };
    void recordGame(store, record, g.rated ? score : null);
    const now = store.data.profile.elo.play;
    const delta = now - before;
    setEnding({
      gameId: g.id,
      tone: score === 1 ? 'good' : score === 0 ? 'bad' : 'info',
      title: score === 1 ? 'You won' : score === 0 ? 'You lost' : 'Draw',
      text: `${text} ${g.rated ? `Play Elo ${now} (${delta >= 0 ? '+' : ''}${delta}).` : 'Unrated game.'}`,
    });
    play(score === 0 ? 'fail' : 'success');
    const name = openingName(await loadEco(), replay(g.startFen, g.moves).fens);
    const saved = store.data.games[g.id];
    if (name && saved) void store.commit((tx) => tx.game({ ...saved, opening: name }));
  };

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
      if (game.coach && baseline.current?.fen !== fen) {
        const a = getEngine().analyse(fen, { movetime: 400, signal });
        a.catch(() => {});
        baseline.current = { fen, a };
      }
      return;
    }
    const thinking = new AbortController();
    const stop = () => thinking.abort();
    signal.addEventListener('abort', stop);
    botMove(getEngine(), fen, game.botElo, thinking.signal).then(
      (uci) => {
        if (thinking.signal.aborted) return;
        const m = tryMove(replay(game.startFen, game.moves).chess, uci);
        if (!m) return;
        play(m.captured ? 'capture' : 'move');
        void save({ moves: [...game.moves, uciOf(m)] });
      },
      (e: Error) => { if (e.name !== 'AbortError') setError(e.message); },
    );
    return () => { signal.removeEventListener('abort', stop); thinking.abort(); };
  }, [fen, warning, checking, retry]);

  const onMove = async (uci: string) => {
    const probe = replay(game.startFen, game.moves).chess;
    const m = tryMove(probe, uci);
    if (!m) return;
    const base = game.coach && baseline.current?.fen === fen ? baseline.current.a : null;
    setHint(null);
    setError('');
    play(m.captured ? 'capture' : 'move');
    const coachCheck = base && !probe.isGameOver();
    if (coachCheck) setChecking(true);
    void save({ moves: [...game.moves, uciOf(m)] });
    if (!coachCheck) return;
    try {
      const before = await base;
      const after = await getEngine().analyse(probe.fen(), { movetime: 400, signal: abort.current.signal });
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
    void save({ moves, rated: false });
  };

  const askHint = async () => {
    void save({ rated: false });
    try {
      const a = await getEngine().analyse(fen, { movetime: 700, signal: abort.current.signal });
      setHint({ from: a.best.slice(0, 2), color: 'blue' });
    } catch (e) {
      if ((e as Error).name !== 'AbortError') setError((e as Error).message);
    }
  };

  const played = game.moves.some((_, i) => (i % 2 === 0) === (game.startFen.split(' ')[1] === me));
  const resign = () => {
    setConfirm(false);
    if (played) void finish(me === 'w' ? '0-1' : '1-0', 'You resigned.');
    else {
      abort.current.abort();
      void store.commit((tx) => tx.current(null));
      go('/play', true);
    }
  };

  const panel = ending ? <Feedback tone={ending.tone} title={ending.title}>{ending.text}</Feedback>
    : error ? <Feedback tone="warn" title="Engine problem">{error}</Feedback>
    : warning ? <Feedback tone="warn" title="Take it back?">{warning}</Feedback>
    : <>
      <Feedback title={checking ? 'Checking your move' : myTurn ? (chess.inCheck() ? 'You are in check' : 'Your move') : 'Thinking'}>
        {sans.length ? movesText(sans) : 'Start by taking the centre.'}
      </Feedback>
    </>;

  const canTakeBack = played && myTurn && !checking;
  const actions = ending ? <>
    <Button onClick={() => go(`/analysis/${ending.gameId}`, true)}>Review game</Button>
    <Button variant="primary" onClick={plan.complete ? plan.next : () => go('/play', true)}>{plan.complete ? 'Continue plan' : 'New game'}</Button>
  </> : warning ? <>
    <Button onClick={() => setWarning(null)}>Keep it</Button>
    <Button variant="primary" onClick={takeback}>Take it back</Button>
  </> : error ? <Button onClick={() => { setError(''); setRetry(retry + 1); }}>Try again</Button> : <>
    <Button icon="undo" onClick={takeback} disabled={!canTakeBack}>Undo</Button>
    <Button icon="hint" onClick={() => void askHint()} disabled={!myTurn || checking}>Hint</Button>
    <Button icon="flag" onClick={() => setConfirm(true)}>Resign</Button>
  </>;

  return (
    <>
      <BoardScreen
        title={`Coach ${game.botElo}`} sub={`${game.rated ? 'Rated' : 'Unrated'}${game.coach ? ', coach mode' : ''}`}
        onBack={() => back('/play')}
        board={<Board fen={fen} orientation={game.userColor} lastMove={lastMove ? [lastMove.from, lastMove.to] : null}
          arrows={hint ? [hint] : []} movable={!ending && !warning && !checking && myTurn ? game.userColor : false}
          onMove={(u) => void onMove(u)} />}
        panel={panel} actions={actions}
      />
      {confirm && (
        <Sheet title={played ? 'Resign this game?' : 'Leave this game?'} onClose={() => setConfirm(false)}>
          <p class="muted">{played ? (game.rated ? 'It counts as a loss.' : 'This game is unrated.') : 'You have not moved yet, so nothing is recorded.'}</p>
          <Button variant="danger" onClick={resign}>{played ? 'Resign' : 'Leave'}</Button>
          <Button onClick={() => setConfirm(false)}>Keep playing</Button>
        </Sheet>
      )}
    </>
  );
}
