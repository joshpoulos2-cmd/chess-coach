import endgames, { type Endgame as EndgameData } from '#endgames';
import { useRef, useState } from 'preact/hooks';
import { back, go, store } from '../app';
import { analyseLink } from '../core/position';
import { nextAt, roadmap } from '../core/roadmap';
import { pausedAt } from '../core/paused';
import { recordEndgame, recordReview } from '../core/record';
import type { Card } from '../core/types';
import { Board } from '../ui/Board';
import { Button, Sheet } from '../ui/common';
import { usePlanStep } from '../ui/PlanNext';
import { PlayStep } from '../ui/PlayStep';
import '../styles/intro.css';

export const goalText = (e: EndgameData) =>
  e.goal === 'win' ? `Checkmate within ${e.maxMoves} moves` : `Hold the draw for ${e.maxMoves} moves`;

interface PlayProps {
  endgame: EndgameData; sub: string; onBack: () => void; onNext: () => void; nextLabel: string;
  /** Set when this is a spaced review: the first attempt grades the card. */
  card?: Card;
}

export function EndgamePlay({ endgame, sub, onBack, onNext, nextLabel, card }: PlayProps) {
  const started = useRef(Date.now());
  const graded = useRef(false);
  const plan = usePlanStep('endgame');
  const [done, setDone] = useState(false);
  // The method is read before the first move. A review asks for it from memory, and opening it then counts as help.
  // A review keeps its own attempt, apart from practice, where the method is free to read.
  const keepAs = `end:${endgame.id}${card ? ':review' : ''}`;
  const [left] = useState(() => pausedAt(store.data.profile, keepAs));
  const [first, setFirst] = useState(!card && !left && !!endgame.steps);
  const [how, setHow] = useState(false);
  const [helped, setHelped] = useState(!!left?.helped);
  const onResult = (ok: boolean, moves: number, abandoned: boolean) => {
    void recordEndgame(store, endgame.id, ok, moves, abandoned);
    if (!abandoned) setDone(true);
    if (card && !graded.current) {
      graded.current = true;
      void recordReview(store, card, { wrong: !ok, hint: helped, ms: Date.now() - started.current, moves: Math.max(1, moves) });
    }
  };
  const method = endgame.steps && (
    <div class="how">
      <p><b>{goalText(endgame)}.</b> {endgame.aim}</p>
      <ol>{endgame.steps.map((s) => <li key={s}>{s}</li>)}</ol>
      <p><b>Watch out for:</b> {endgame.slip}</p>
    </div>
  );
  // The method names squares, so the position is on the page with it.
  if (first) {
    return (
      <main class="bs intro">
        <header class="bs-head">
          <Button variant="ghost" icon="back" label="Back" onClick={onBack} />
          <div class="bs-title"><h1>{endgame.title}</h1></div>
          <div class="bs-right" />
        </header>
        <div class="intro-scroll">
          <div class="intro-board"><Board fen={endgame.fen} orientation={endgame.fen.split(' ')[1] === 'b' ? 'black' : 'white'} /></div>
          {method}
        </div>
        <footer class="bs-actions"><Button variant="primary" onClick={() => setFirst(false)}>Start</Button></footer>
      </main>
    );
  }
  return (<>
    <PlayStep step={{ k: 'play', fen: endgame.fen, goal: endgame.goal, text: endgame.idea }} title={endgame.title} sub={sub}
      more={endgame.steps && <Button onClick={() => { setHelped(true); setHow(true); }}>How to</Button>}
      tip={endgame.tip} explain keepAs={keepAs} helped={helped} maxMoves={endgame.maxMoves} onBack={onBack} onNext={onNext} onResult={onResult}
      finished={(ok, retry) => <>
        <Button icon="search" label="Analyse" onClick={() => go(analyseLink(endgame.fen))} />
        <Button icon="refresh" onClick={() => { setDone(false); retry(); }}>Again</Button>
        {done && plan.complete
          ? <Button variant="primary" onClick={plan.next}>Continue plan</Button>
          : <Button variant={ok || card ? 'primary' : 'secondary'} onClick={onNext}>{ok || card ? nextLabel : 'Leave'}</Button>}
      </>} />
    {how && <Sheet title={endgame.title} onClose={() => setHow(false)}>
      {method}
      <Button variant="primary" onClick={() => setHow(false)}>Back to the board</Button>
    </Sheet>}
  </>);
}

export function Endgame({ id }: { id: string }) {
  const endgame = endgames.find((e) => e.id === id);
  if (!endgame) { go('/learn/endgames', true); return null; }
  const leave = () => back('/learn/endgames');
  const next = () => {
    const { data } = store;
    const open = endgames.filter((e) => e.id !== id && !data.profile.endgames[e.id]?.passed);
    const following = data.profile.endgames[id]?.passed ? nextAt(open, roadmap(data).current.n) : null;
    if (following) go(`/endgame/${following.id}`, true);
    else leave();
  };
  return <EndgamePlay key={id} endgame={endgame} sub={goalText(endgame)} onBack={leave} onNext={next} nextLabel="Next endgame" />;
}
