import games, { type ModelGame } from '#games';
import { Chess } from 'chess.js';
import { useEffect, useMemo, useRef, useState } from 'preact/hooks';
import { back, go, store } from '../app';
import { START_FEN, tryMove, uciOf } from '../core/chess';
import { getEngine } from '../core/engine';
import { acceptedMoves, equallyGood, scoreMove } from '../core/models';
import { modelPlace, pause, pausedAt, unpause } from '../core/paused';
import { buildLine } from '../core/pgn';
import { analyseLink } from '../core/position';
import { recordModel, recordQuestion } from '../core/record';
import { play } from '../core/sound';
import { Board, type Arrow } from '../ui/Board';
import { BoardScreen, Button, Feedback } from '../ui/common';
import { usePlanStep } from '../ui/PlanNext';

const MAX_MISSES = 3;
type Note = { tone: 'info' | 'good' | 'bad' | 'warn'; title: string; text: string };

function Viewer({ game, onRestart }: { game: ModelGame; onRestart: () => void }) {
  const line = useMemo(() => buildLine(game.pgn), [game]);
  const asked = useMemo(() => line.filter((m) => m.ask).length, [line]);
  /** Plies on the board now, and the furthest reached. */
  const keepAs = `model:${game.id}`;
  const [from] = useState(() => modelPlace(pausedAt(store.data.profile, keepAs), line) ?? { pos: 0, far: 0, found: 0 });
  const [pos, setPos] = useState(from.pos);
  const [far, setFar] = useState(from.far);
  const [found, setFound] = useState(from.found);
  const [note, setNote] = useState<Note | null>(null);
  const [misses, setMisses] = useState(0);
  const [hinted, setHinted] = useState(false);
  const [checking, setChecking] = useState(false);
  const [tried, setTried] = useState<{ fen: string; from: string; to: string } | null>(null);
  const [rev, setRev] = useState(0);
  const abort = useRef(new AbortController());
  const saved = useRef(false);
  const strip = useRef<HTMLDivElement>(null);
  const plan = usePlanStep('model');
  useEffect(() => () => abort.current.abort(), []);

  const end = pos === line.length;
  const last = pos ? line[pos - 1]! : null;
  const coming = line[pos];
  const question = pos === far ? coming?.ask : undefined;
  const fen = tried?.fen ?? last?.after ?? START_FEN;
  const turn = fen.split(' ')[1] === 'w' ? 'white' : 'black';

  useEffect(() => {
    if (far < line.length || saved.current) return;
    saved.current = true;
    play('success');
    void recordModel(store, game.id, found, asked);
    void unpause(store, keepAs);
  }, [far]);

  useEffect(() => {
    if (!far || far >= line.length) return;
    // Nothing to write on coming back to it.
    const at = modelPlace(pausedAt(store.data.profile, keepAs), line);
    if (at && at.pos === pos && at.far === far && at.found === found) return;
    void pause(store, keepAs, { fen: START_FEN, moves: line.slice(0, far).map((m) => m.uci), n: pos, found });
  }, [pos, far, found]);

  useEffect(() => {
    const el = strip.current;
    const on = el?.querySelector<HTMLElement>('.on');
    if (el && on) el.scrollLeft = on.offsetLeft - el.offsetLeft - el.clientWidth / 2;
  }, [pos]);

  const show = (n: number) => {
    setPos(n);
    setFar((f) => Math.max(f, n));
    setTried(null);
    setNote(null);
  };
  const step = () => {
    const m = line[pos]!;
    play(m.san.includes('x') ? 'capture' : 'move');
    show(pos + 1);
  };
  /** Play the game's move after a question has been settled. */
  const settle = (result: Note) => {
    step();
    setNote(result);
    setMisses(0);
    setHinted(false);
  };

  /** A missed question comes back in reviews, accepting whatever is as good as the game move. */
  const remember = () => {
    const m = line[pos]!;
    const id = `q:${game.id}:${pos}`;
    const data = {
      kind: 'mistake' as const, source: 'model' as const, gameId: game.id, fen: m.before, best: m.uci, accept: [m.uci],
      note: m.comment || `In ${game.white} against ${game.black} the move was ${m.san}.`,
    };
    if (store.data.cards[id]) return;
    void recordQuestion(store, id, data);
    acceptedMoves(getEngine(), m.before, m.uci)
      .then((accept) => recordQuestion(store, id, { ...data, accept }))
      .catch(() => { /* the game move alone is still a fair card */ });
  };

  const miss = (text: string) => {
    const m = line[pos]!;
    play('fail');
    if (!misses) remember();
    if (misses + 1 >= MAX_MISSES) {
      settle({ tone: 'bad', title: `The move was ${m.san}`, text: m.comment });
      return;
    }
    setMisses(misses + 1);
    setNote({ tone: 'bad', title: misses ? 'Still not it' : 'Not that one', text });
    setTried(null);
    setRev((n) => n + 1);
  };

  const onMove = async (uci: string) => {
    const m = line[pos]!;
    const c = new Chess(m.before);
    const mine = tryMove(c, uci);
    if (!mine) return;
    const right = () => setFound((n) => n + 1);
    if (uciOf(mine) === m.uci) {
      right();
      settle({ tone: 'good', title: `${m.san} is right`, text: m.comment });
      return;
    }
    setTried({ fen: c.fen(), from: mine.from, to: mine.to });
    setChecking(true);
    setNote(null);
    try {
      const engine = getEngine();
      const signal = abort.current.signal;
      const target = await scoreMove(engine, m.before, m.uci, signal);
      const score = await scoreMove(engine, m.before, uci, signal);
      if (equallyGood(score, target)) {
        right();
        settle({ tone: 'good', title: 'Also good', text: `${mine.san} works too. The game went ${m.san}. ${m.comment}` });
      } else miss(`${mine.san} is not as strong. Look again.`);
    } catch (e) {
      if ((e as Error).name === 'AbortError') return;
      // Unchecked moves are never counted as wrong.
      setTried(null);
      setRev((n) => n + 1);
      setNote({ tone: 'warn', title: 'Could not check that move', text: 'Try again, or use the hint.' });
    } finally {
      setChecking(false);
    }
  };

  const reveal = () => {
    const m = line[pos]!;
    if (!misses) remember();
    settle({ tone: 'info', title: `The move was ${m.san}`, text: m.comment });
  };

  const arrows: Arrow[] = question && hinted && coming ? [{ from: coming.from, color: 'blue' }] : [];
  const moveName = (i: number) => `${i % 2 === 0 ? `${i / 2 + 1}. ` : ''}${line[i]!.san}`;
  const score = asked ? `You found ${found} of ${asked}` : 'Game finished';

  let body;
  if (checking) body = <Feedback title="Checking">Comparing your move with the game.</Feedback>;
  else if (end && far === line.length) {
    body = (
      <div class="feedback good">
        <strong>{score}</strong>
        {game.remember
          ? <p>Remember: {game.remember}</p>
          : <ul class="takeaways">{game.lessons.map((t) => <li key={t}>{t}</li>)}</ul>}
      </div>
    );
  } else if (question) {
    // A miss or a failed check replaces the question; anything else is about the move before.
    const retry = note && (misses > 0 || note.tone === 'warn') ? note : null;
    const before = retry ? question : note ? `${note.title}. ${note.text}` : last?.comment;
    body = <>
      <Feedback tone={retry?.tone ?? 'info'} title={retry?.title ?? `Find ${turn === 'white' ? "White's" : "Black's"} move`}>
        {retry?.text ?? question}
      </Feedback>
      {before && <p class="muted small">{before}</p>}
    </>;
  } else if (note) {
    body = <Feedback tone={note.tone} title={note.title}>{note.text}</Feedback>;
  } else if (last) {
    body = <Feedback title={`${Math.ceil(pos / 2)}${pos % 2 ? '.' : '...'} ${last.san}`}>{last.comment}</Feedback>;
  } else {
    body = <Feedback title={`${game.white} vs ${game.black}`}>{game.idea}</Feedback>;
  }

  return (
    <BoardScreen
      title={game.title} sub={`${game.white} vs ${game.black}, ${game.place ? `${game.place} ` : ''}${game.year}`} onBack={() => back('/learn/games')}
      board={<Board key={rev} fen={fen} orientation={game.side}
        lastMove={tried ? [tried.from, tried.to] : last ? [last.from, last.to] : null}
        movable={question && !checking ? turn : false} onMove={(u) => void onMove(u)} arrows={arrows} />}
      panel={<>
        {far > 0 && !(end && far === line.length) && (
          <div class="strip" ref={strip}>
            {line.slice(0, far).map((_, i) => (
              <button type="button" key={i} class={i === pos - 1 ? 'on' : ''} disabled={checking} onClick={() => show(i + 1)}>{moveName(i)}</button>
            ))}
          </div>
        )}
        {body}
      </>}
      actions={end ? <>
        <Button icon="back" label="Previous move" onClick={() => show(pos - 1)} />
        <Button icon="search" label="Analyse" onClick={() => go(analyseLink(START_FEN, line.map((m) => m.uci)))} />
        <Button icon="refresh" onClick={onRestart}>Again</Button>
        {plan.complete
          ? <Button variant="primary" onClick={plan.next}>Continue plan</Button>
          : <Button variant="primary" onClick={() => back('/learn/games')}>Done</Button>}
      </> : <>
        <Button icon="back" label="Previous move" disabled={!pos || checking} onClick={() => show(pos - 1)} />
        {question ? <>
          {hinted
            ? <Button onClick={reveal} disabled={checking}>Show move</Button>
            : <Button icon="hint" onClick={() => setHinted(true)} disabled={checking}>Hint</Button>}
        </> : <Button variant="primary" onClick={step}>Next</Button>}
      </>}
    />
  );
}

export function Model({ id }: { id: string }) {
  const [run, setRun] = useState(0);
  const game = games.find((g) => g.id === id);
  if (!game) { go('/learn/games', true); return null; }
  // Forgotten first, so that the new board does not read the old place.
  return <Viewer key={`${id}/${run}`} game={game} onRestart={() => { void unpause(store, `model:${id}`); setRun(run + 1); }} />;
}
