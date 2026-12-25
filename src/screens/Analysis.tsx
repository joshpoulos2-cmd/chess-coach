import { useEffect, useMemo, useRef, useState } from 'preact/hooks';
import { openingNote, pathOpenings } from '../core/path';
import { Mistakes } from '../ui/Mistakes';
import { back, go, store, useStore } from '../app';
import { isMine } from '../core/mistakes';
import { Chess } from 'chess.js';
import { replay, tryMove, uciOf } from '../core/chess';
import { getEngine } from '../core/engine';
import { acceptedMoves, decided, overallAccuracy } from '../core/review';
import { does, swapSides, toldBefore } from '../core/coach';
import { CLASS_NAME, CLASS_ORDER, isError, isSlip, phaseOf, PHASES } from '../core/classify';
import { moveSound, play } from '../core/sound';
import { gameStory } from '../core/story';
import type { Color, Game, GameReview, MoveClass } from '../core/types';
import { AidsSheet } from '../ui/AidsSheet';
import { ClassIcon } from '../ui/badges';
import { EvalBar } from '../ui/EvalBar';
import { Explorer } from '../ui/Explorer';
import { analyseLink } from '../core/position';
import { Overlay } from '../ui/Overlay';
import { Story } from '../ui/Story';
import { marks, useLive } from '../ui/useLive';
import { Board } from '../ui/Board';
import { Button, Feedback, Page, Progress } from '../ui/common';
import { EvalGraph } from '../ui/EvalGraph';
import { BarButton, Bubble, GameFrame, Portrait, useOpening } from '../ui/GameFrame';
import { analyseOnly, dropReview, reviewJob, saveReview } from '../ui/reviewJob';
import { Spoken } from '../ui/Speak';
import { useReviewTools } from '../ui/reviewTools';

export async function runReview(game: Game, progress: (f: number) => void, signal: AbortSignal, deepMs?: number) {
  await saveReview(game, await analyseOnly(game, progress, signal, deepMs), progress, signal);
}

/** Counts of each grade and accuracy by phase, for both players. No Elo: accuracy barely separates levels. */
function Summary({ game, review, fens }: { game: Game; review: GameReview; fens: string[] }) {
  const sides = game.userColor === 'white' ? (['w', 'b'] as const) : (['b', 'w'] as const);
  const movesOf = (side: 'w' | 'b', phase?: string) => review.moves.filter((_, i) =>
    fens[i]!.split(' ')[1] === side && (!phase || phaseOf(fens[i]!) === phase));
  const over = (phase: string) => decided(review.evals, review.moves.flatMap((_, i) => (phaseOf(fens[i]!) === phase ? [i] : [])));
  const byPhase = (side: 'w' | 'b', phase: string) => {
    const mine = movesOf(side, phase);
    if (mine.length < 5) return 'Short';
    return over(phase) ? 'Already decided' : `${overallAccuracy(mine.map((m) => m.accuracy))}%`;
  };
  const judged = (ph: string) => sides.some((s) => movesOf(s, ph).length >= 5);
  const note = openingNote(game, pathOpenings(useStore().data.profile));
  return (
    <>
      {note && <p class="muted small">{note}</p>}
      <table class="counts">
        <thead><tr><th>{game.white} vs {game.black}</th>{isMine(game) ? <><th>You</th><th>Them</th></> : sides.map((s) => <th key={s}>{s === 'w' ? game.white : game.black}</th>)}</tr></thead>
        <tbody>
          {CLASS_ORDER.filter((c) => review.moves.some((m) => m.cls === c)).map((c) => (
            <tr key={c}>
              <th><span><ClassIcon cls={c} size={16} />{CLASS_NAME[c]}</span></th>
              {sides.map((s) => <td key={s}>{movesOf(s).filter((m) => m.cls === c).length}</td>)}
            </tr>
          ))}
          {PHASES.filter((ph) => review.moves.some((_, i) => phaseOf(fens[i]!) === ph)).map((ph) => (
            <tr key={ph}><th>{ph[0]!.toUpperCase() + ph.slice(1)} play</th>{sides.map((s) => <td key={s}>{byPhase(s, ph)}</td>)}</tr>
          ))}
        </tbody>
      </table>
      {PHASES.some((ph) => judged(ph) && over(ph))
        ? <p class="muted small">Already decided: one side was far ahead all through, so accuracy there says little.</p>
        : PHASES.some(judged)
          ? <p class="muted small">Phase figures are how accurate those moves were, not a rating.</p>
          : <p class="muted small">Short means too few moves in that part of the game to judge.</p>}
    </>
  );
}

type Mode = 'summary' | 'key' | 'all';

const toneOf = (c: MoveClass) => (isError(c) ? 'bad' : c === 'inaccuracy' ? 'warn' : 'good');

function Viewer({ game, review }: { game: Game; review: GameReview }) {
  const [practice, setPractice] = useState(false);
  const { fens, sans } = useMemo(() => replay(game.startFen, game.moves), [game.id]);
  const [mode, setMode] = useState<Mode>('summary');
  const [at, setAt] = useState(0);
  const black = game.startFen.split(' ')[1] === 'b' ? 1 : 0;
  const [showBest, setShowBest] = useState(false);
  const [aidsOpen, setAidsOpen] = useState(false);
  const [explore, setExplore] = useState(false);
  /** Trying a better move: what was played on the board, if anything, and whether it holds. */
  const [retry, setRetry] = useState<{ n: number; uci?: string; ok?: boolean; checking?: boolean } | null>(null);
  const attempt = useRef(new AbortController());
  const aids = useStore().data.profile.settings.studyAids;
  const list = useRef<HTMLDivElement>(null);
  const move = at > 0 ? review.moves[at - 1] : null;
  const me = game.userColor[0];
  const own = isMine(game);
  const mineAt = (ply: number) => ply > 0 && fens[ply - 1]!.split(' ')[1] === me;
  const stopRetry = () => { attempt.current.abort(); setRetry(null); };
  const pick = (i: number) => { stopRetry(); setAt(Math.max(0, Math.min(sans.length, i))); setShowBest(false); };
  useEffect(() => () => attempt.current.abort(), []);
  useEffect(() => {
    const on = list.current?.querySelector<HTMLElement>('.on');
    if (list.current) list.current.scrollLeft = on ? on.offsetLeft - list.current.clientWidth / 2 : 0;
  }, [at, mode]);

  // The walk: the moments that decided it, and every slip of yours.
  const keys = useMemo(() => [...new Set([
    ...gameStory(game, review, fens).moments.map((m) => m.ply),
    ...review.moves.flatMap((m, i) => (isError(m.cls) && (!own || fens[i]!.split(' ')[1] === me) ? [i + 1] : [])),
  ])].sort((a, b) => a - b), [game.id, review]);
  const nextKey = keys.find((k) => k > at);

  const better = move && move.uci !== move.best && move.best;
  const trying = retry && move;
  const viewingBest = !trying && showBest && better;
  const uci = at > 0 ? game.moves[at - 1]! : null;
  const tried = trying && retry.ok ? replay(fens[at - 1]!, [retry.uci!]).fens[1] : undefined;
  const shown = trying ? tried ?? fens[at - 1]! : viewingBest ? fens[at - 1]! : fens[at]!;
  // Lines, follow-up, time and drawing belong to every move and the summary, never the walk.
  const tools = useReviewTools({ game, review, fens, at, shown, mode, run: runReview,
    pick: (ply) => { pick(ply); setMode('all'); setExplore(false); } });
  const live = useLive((viewingBest && !tools.lines) || trying || mode === 'summary' || tools.busy || tools.player.line ? null : shown,
    tools.lines ? { ...aids, bar: true } : aids);
  // The walk shows the move and the better one, nothing else.
  const extras = mode === 'all';
  const opening = useOpening(fens);
  const acc = review.accuracy[game.userColor];
  const count = review.moves.filter((m, i) => isError(m.cls) && (!own || fens[i]!.split(' ')[1] === me)).length;

  // Your slips worth a second look, in the order they happened.
  const slips = review.moves.flatMap((m, i) => (isSlip(m.cls) && (!own || fens[i]!.split(' ')[1] === me) ? [i + 1] : []));
  const nextSlip = slips.find((i) => i > at) ?? slips[0];

  const onTry = async (played: string) => {
    const before = fens[at - 1]!;
    const m = tryMove(new Chess(before), played);
    if (!m || !retry) return;
    play(moveSound(m.san));
    const n = retry.n + 1;
    const settle = (ok: boolean) => {
      // A wrong try gets a fresh board; a right one stays.
      setRetry({ n, uci: uciOf(m), ok });
      play(ok ? 'success' : 'fail');
    };
    if (uciOf(m) === move!.best) return settle(true);
    attempt.current = new AbortController();
    setRetry({ ...retry, checking: true });
    try {
      settle((await acceptedMoves(getEngine(), before, attempt.current.signal)).includes(uciOf(m)));
    } catch { /* left the move */ }
  };

  if (practice) return <Mistakes game={game} review={review} onBack={() => setPractice(false)} />;

  const sideName = (color: Color) => (color === 'white' ? game.white : game.black);
  if (mode === 'summary') {
    const sides: Color[] = game.userColor === 'white' ? ['white', 'black'] : ['black', 'white'];
    return (
      <Page title="Game review" class="review-summary" back={() => back('/you')}>
        {opening && <p class="muted small">{opening}</p>}
        <div class="sum-faces">
          {sides.map((c) => (
            <div key={c}>
              <Portrait id={own && c === game.userColor ? 'you' : game.bot ?? (game.source === 'bot' ? 'coach' : sideName(c))} />
              <span>{sideName(c)}</span>
              <b>{review.accuracy[c]}%</b>
              <small>accuracy</small>
            </div>
          ))}
        </div>
        <Button variant="primary" block onClick={() => { pick(keys[0] ?? 0); setMode(keys.length ? 'key' : 'all'); }}>Start review</Button>
        <Summary game={game} review={review} fens={fens} />
        {tools.summary}
        <Story game={game} review={review} fens={fens} onPick={(ply) => { pick(ply); setMode('key'); }} />
        {own && count > 0 && <Button onClick={() => setPractice(true)}>Learn from your mistakes</Button>}
        <Button onClick={() => { pick(0); setMode('all'); }}>Every move</Button>
        <Button onClick={() => go(`/board/game/${encodeURIComponent(game.id)}/0`)}>Analyse</Button>
      </Page>
    );
  }

  const number = at > 0 ? `${Math.floor((at - 1 + black) / 2) + 1}${(at - 1 + black) % 2 ? '...' : '.'} ` : '';
  /** The review's note speaks to the mover, so the opponent's slips are told from your side. */
  const note = () => {
    if (!move) return '';
    if (!(isError(move.cls) || move.cls === 'inaccuracy')) {
      // Reviews saved before praise needed a reason.
      const said = / is (the best move|nearly as good as anything)\.$/.test(move.note) ? does(fens[at - 1]!, move.uci, false, toldBefore(game.startFen, game.moves, at - 1)) : move.note;
      return own && !mineAt(at) ? swapSides(said) : said;
    }
    if (!own || mineAt(at)) return move.note;
    const reply = review.moves[at];
    if (!reply) return 'The game ended here.';
    return isSlip(reply.cls) ? `A chance for you. ${reply.bestSan} would have made use of it.` : `You answered with ${reply.san}.`;
  };
  const stripMoves = (
    <div class="movestrip" ref={list}>
      {sans.map((san, i) => (
        <>
          {((i + black) % 2 === 0 || i === 0) && <span>{Math.floor((i + black) / 2) + 1}{(i + black) % 2 ? '...' : '.'}</span>}
          <button type="button" class={at === i + 1 ? 'on' : ''} aria-label={`${san}, ${CLASS_NAME[review.moves[i]!.cls]}`} onClick={() => pick(i + 1)}>
            <i class={`dot ${review.moves[i]!.cls}`} />{san}{STRIP_MARK[review.moves[i]!.cls]}{mode === 'all' && tools.time(i)}
          </button>
        </>
      ))}
    </div>
  );
  const arrows = trying ? [] : viewingBest ? [{ from: move.best.slice(0, 2), to: move.best.slice(2, 4) }]
    : mode === 'key' && better ? [{ from: move.best.slice(0, 2), to: move.best.slice(2, 4) }] : [];
  const bubble = !move
    ? <Bubble who="coach" title="The start">Step through with the arrows.</Bubble>
    : trying ? <Bubble who="coach" tone={retry.ok === undefined ? undefined : retry.ok ? 'good' : 'bad'}
        title={retry.checking ? 'Checking' : retry.ok ? 'That works' : retry.ok === false ? 'Not that one' : 'Find a better move'}>
        {retry.ok ? `${move.bestSan} was the engine's first choice.` : retry.ok === false ? 'Have another go, or show the answer.' : `Play something better than ${sans[at - 1]}.`}
      </Bubble>
    : <Bubble who="coach" tone={toneOf(move.cls)} title={<><ClassIcon cls={move.cls} />{number}{sans[at - 1]}: {CLASS_NAME[move.cls]}</>}
        action={mode === 'all' && better
          ? <Button onClick={() => setShowBest(!showBest)}>{showBest ? 'Back to the game' : `Show ${move.bestSan}`}</Button> : undefined}>
        {viewingBest ? `${move.bestSan} from the position before.` : <>{note()}{mode === 'all' ? tools.took : ''}</>}
      </Bubble>;
  const canRetry = !!move && isSlip(move.cls) && mineAt(at) && !!better;

  return (
    <>
      <GameFrame compact talk={mode === 'key'}
        title={opening || 'Game review'} sub={`${!own ? `${review.accuracy.white}% and ${review.accuracy.black}%` : mode === 'all' ? `${acc}% accuracy` : `Your accuracy ${acc}%`}, ${count} ${count === 1 ? 'mistake' : 'mistakes'}`}
        onBack={() => { stopRetry(); setMode('summary'); }}
        right={<><span class={explore ? 'head-on' : ''}><Button variant="ghost" icon="learn" label="Explorer" onClick={() => { setExplore(!explore); setMode('all'); stopRetry(); tools.close(); }} /></span>
          {mode === 'all' && tools.buttons(() => setExplore(false))}</>}
        strip={stripMoves}
        top={<div class="review-graph"><EvalGraph evals={review.evals} at={at} onPick={pick} /></div>}
        board={<>
          {aids.bar && <div class="gf-eval"><EvalBar value={tools.player.line ?? live.a ?? review.evals[at]!} orientation={game.userColor} on /></div>}
          <Board key={retry ? retry.n : 'view'} fen={tools.player.fen ?? shown} orientation={game.userColor}
            lastMove={tools.player.line ? tools.player.lastMove : !viewingBest && !trying && uci ? [uci.slice(0, 2), uci.slice(2, 4)] : null}
            arrows={tools.player.line ? [] : arrows} movable={trying && !retry.ok && !retry.checking ? game.userColor : false} onMove={(u) => void onTry(u)}>
            {!viewingBest && !trying && !tools.player.line && <Overlay orientation={game.userColor} {...(extras ? marks(shown, game.userColor, aids, live.a, live.threat) : {})}
              badge={(mode === 'key' || aids.feedback) && move && uci ? { square: uci.slice(2, 4), cls: move.cls } : null} />}
            {mode === 'all' && tools.layer}
          </Board>
        </>}
        message={explore ? <Explorer startFen={game.startFen} moves={game.moves.slice(0, viewingBest ? at - 1 : at)}
          onPlay={(u) => {
            if (!viewingBest && u === game.moves[at]) return pick(at + 1);
            const after = new Chess(shown);
            tryMove(after, u);
            go(analyseLink(after.fen()));
          }} /> : (mode === 'all' && tools.panel(live.a)) || <>{bubble}<Spoken text={move ? `${sans[at - 1]}. ${note()}` : ''} />
          {mode === 'all' && <>{tools.follow}{tools.underGraph}</>}</>}
        bar={mode === 'key' ? <>
          <BarButton icon="info" label="Summary" onClick={() => { stopRetry(); setMode('summary'); }} />
          <BarButton icon="back" label="Previous" disabled={!keys.some((k) => k < at)} onClick={() => pick([...keys].reverse().find((k) => k < at)!)} />
          {canRetry && (trying
            ? <BarButton icon="eye" label="Show" onClick={() => { stopRetry(); setShowBest(true); }} />
            : <BarButton icon="undo" label="Retry" onClick={() => { setShowBest(false); setRetry({ n: 0 }); }} />)}
          <BarButton icon="menu" label="All moves" onClick={() => { stopRetry(); setMode('all'); }} />
          <BarButton icon={nextKey ? 'next' : 'check'} label={nextKey ? 'Next' : 'Done'} accent
            onClick={() => { if (nextKey) return pick(nextKey); stopRetry(); setMode('summary'); }} />
        </> : <>
          <BarButton icon="aids" label="Aids" onClick={() => setAidsOpen(true)} />
          <BarButton icon="back" label="Back" name="Previous move" disabled={at === 0} onClick={() => pick(at - 1)} />
          <BarButton icon="next" label="Forward" name="Next move" disabled={at === sans.length} onClick={() => pick(at + 1)} />
          <BarButton icon="search" label="Analyse" onClick={() => go(`/board/game/${encodeURIComponent(game.id)}/${at}`)} />
          {nextSlip && <BarButton icon="arrow" label="Next slip" accent onClick={() => pick(nextSlip)} />}
        </>}
      />
      {aidsOpen && <AidsSheet aids={aids} onClose={() => setAidsOpen(false)}
        onChange={(next) => void store.commit((tx) => { tx.profile.settings.studyAids = next; })} />}
    </>
  );
}

/** The marks chess books put after a move, so that a grade is not told by colour alone. */
const STRIP_MARK: Partial<Record<MoveClass, string>> = { brilliant: '!!', great: '!', inaccuracy: '?!', mistake: '?', miss: ' ✕', blunder: '??' };

export function Analysis({ id }: { id: string }) {
  const game = useStore().data.games[id];
  const [progress, setProgress] = useState(0);
  const [error, setError] = useState('');
  const [run, setRun] = useState(0);
  const needs = !!game && !game.review;

  useEffect(() => {
    if (!needs) return;
    // The result card may already have this run under way.
    const current = store.data.games[id]!;
    const job = reviewJob(current);
    setError('');
    setProgress(job.progress);
    job.listen = setProgress;
    job.done.then((r) => saveReview(current, r, setProgress, job.abort.signal))
      .catch((e: Error) => { if (e.name !== 'AbortError') setError(e.message); });
    return () => dropReview();
  }, [id, run]);

  if (!game) { go('/you', true); return null; }
  if (game.review) return <Viewer key={id} game={game} review={game.review} />;
  const fens = replay(game.startFen, game.moves).fens;
  return (
    <GameFrame compact title="Game review" sub={`${game.white} vs ${game.black}`} onBack={() => back('/you')}
      strip={<span class="strip-name">{game.opening ?? ''}</span>}
      board={<Board fen={fens[fens.length - 1]!} orientation={game.userColor} />}
      message={error
        ? <Feedback tone="warn" title="Review failed">{error}</Feedback>
        : <><Feedback title="Analysing your game">{Math.round(progress * 100)}% done</Feedback><Progress value={progress} /></>}
      bar={error
        ? <BarButton icon="refresh" label="Try again" accent onClick={() => setRun(run + 1)} />
        : <BarButton icon="close" label="Cancel" onClick={() => back('/you')} />} />
  );
}
