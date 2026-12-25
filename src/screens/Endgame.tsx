import endgames, { type Endgame as EndgameData } from '#endgames';
import { useRef, useState } from 'preact/hooks';
import { back, go, store } from '../app';
import { analyseLink } from '../core/position';
import { nextAt, roadmap } from '../core/roadmap';
import { recordEndgame, recordReview } from '../core/record';
import type { Card } from '../core/types';
import { Button } from '../ui/common';
import { usePlanStep } from '../ui/PlanNext';
import { PlayStep } from '../ui/PlayStep';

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
  const onResult = (ok: boolean, moves: number, abandoned: boolean) => {
    void recordEndgame(store, endgame.id, ok, moves, abandoned);
    if (!abandoned) setDone(true);
    if (card && !graded.current) {
      graded.current = true;
      void recordReview(store, card, { wrong: !ok, hint: false, ms: Date.now() - started.current, moves: Math.max(1, moves) });
    }
  };
  return (
    <PlayStep step={{ k: 'play', fen: endgame.fen, goal: endgame.goal, text: endgame.idea }} title={endgame.title} sub={sub}
      tip={endgame.tip} explain maxMoves={endgame.maxMoves} onBack={onBack} onNext={onNext} onResult={onResult}
      finished={(ok, retry) => <>
        <Button icon="search" label="Analyse" onClick={() => go(analyseLink(endgame.fen))} />
        <Button icon="refresh" onClick={() => { setDone(false); retry(); }}>Again</Button>
        {done && plan.complete
          ? <Button variant="primary" onClick={plan.next}>Continue plan</Button>
          : <Button variant={ok || card ? 'primary' : 'secondary'} onClick={onNext}>{ok || card ? nextLabel : 'Leave'}</Button>}
      </>} />
  );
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
