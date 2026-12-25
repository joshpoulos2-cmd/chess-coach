import { useState } from 'preact/hooks';
import { back, go, store, useStore } from '../app';
import { recordReview } from '../core/record';
import { dueCards } from '../core/srs';
import { Button, Feedback, BoardScreen } from '../ui/common';
import { CardDrill } from '../ui/CardDrill';
import { MiniBoard } from '../ui/MiniBoard';
import { START_FEN } from '../core/chess';
import { usePlanStep } from '../ui/PlanNext';

export function Review() {
  const s = useStore();
  const [queue, setQueue] = useState(() => dueCards(s.data.cards).map((c) => c.id));
  const [i, setI] = useState(0);
  const plan = usePlanStep('review');
  const card = s.data.cards[queue[i] ?? ''];
  const leave = () => back('/today');
  const restart = () => { setQueue(dueCards(store.data.cards).map((c) => c.id)); setI(0); };

  if (!card) {
    const more = dueCards(s.data.cards).length;
    return (
      <BoardScreen title="Review" onBack={leave} board={<div class="board still"><MiniBoard fen={START_FEN} /></div>}
        panel={<Feedback tone="good" title={queue.length ? 'Reviews done' : 'Nothing due'}>
          {more ? `${more} ${more === 1 ? 'position is' : 'positions are'} ready to see again.` : 'Missed puzzles, game mistakes and opening moves come back here when you are about to forget them.'}
        </Feedback>}
        actions={<>
          {more > 0 ? <Button onClick={restart}>Review again</Button> : <Button onClick={() => go('/cards')}>My cards</Button>}
          <Button variant="primary" onClick={plan.complete ? plan.next : () => go('/today')}>{plan.complete ? 'Continue plan' : 'Done'}</Button>
        </>} />
    );
  }
  return (
    <CardDrill key={card.id + i} card={card} title={card.data.kind === 'puzzle' || card.data.kind === 'pattern' ? 'Review' : undefined}
      sub={`${i + 1} of ${queue.length}`} onBack={leave} onNext={() => (plan.complete ? plan.next() : setI(i + 1))}
      // Endgames grade their own card when the game ends.
      onResult={(r) => void recordReview(store, card, r)} />
  );
}
