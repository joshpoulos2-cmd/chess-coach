import { useState } from 'preact/hooks';
import { back, go, store, useStore } from '../app';
import endgames from '#endgames';
import games from '#games';
import openings from '#openings';
import { recordReview } from '../core/record';
import { dueCards } from '../core/srs';
import { trackName } from '../core/tracks';
import { Button, Feedback, BoardScreen } from '../ui/common';
import { usePlanStep } from '../ui/PlanNext';
import { PositionDrill } from '../ui/PositionDrill';
import { PuzzleSolver } from '../ui/PuzzleSolver';
import { findPattern } from '../core/patterns';
import { PatternSolve } from '../ui/PatternSolve';
import { EndgamePlay, goalText } from './Endgame';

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
      <BoardScreen title="Review" onBack={leave} board={<div class="board" />}
        panel={<Feedback tone="good" title={queue.length ? 'Reviews done' : 'Nothing due'}>
          {more ? `${more} ${more === 1 ? 'position is' : 'positions are'} ready to see again.` : 'Missed puzzles, game mistakes and opening moves come back here when you are about to forget them.'}
        </Feedback>}
        actions={<>
          {more > 0 && <Button onClick={restart}>Review again</Button>}
          <Button variant="primary" onClick={plan.complete ? plan.next : () => go('/today')}>{plan.complete ? 'Continue plan' : 'Done'}</Button>
        </>} />
    );
  }
  const sub = `${i + 1} of ${queue.length}`;
  const next = () => (plan.complete ? plan.next() : setI(i + 1));
  const d = card.data;
  if (d.kind === 'puzzle') {
    return (
      <PuzzleSolver key={card.id + i} puzzle={d.puzzle} title="Review" sub={sub} onBack={leave} gradeAtEnd nextLabel="Next"
        onResult={(r) => void recordReview(store, card, r)} onNext={next} />
    );
  }
  if (d.kind === 'pattern') {
    const pattern = findPattern(d.patternId);
    if (!pattern) {
      return (
        <BoardScreen title="Review" sub={sub} onBack={leave} board={<div class="board" />}
          panel={<Feedback title="No longer available">This pattern was removed from the app.</Feedback>}
          actions={<Button variant="primary" onClick={next}>Next</Button>} />
      );
    }
    return (
      <PatternSolve key={card.id + i} pattern={pattern} title="Review" sub={sub} onBack={leave}
        onResult={(a) => void recordReview(store, card, a)} onNext={next} />
    );
  }
  if (d.kind === 'endgame') {
    const endgame = endgames.find((e) => e.id === d.endgameId);
    if (!endgame) {
      return (
        <BoardScreen title="Review" sub={sub} onBack={leave} board={<div class="board" />}
          panel={<Feedback title="No longer available">This endgame was removed from the app.</Feedback>}
          actions={<Button variant="primary" onClick={next}>Next</Button>} />
      );
    }
    return (
      <EndgamePlay key={card.id + i} endgame={endgame} card={card} sub={`${sub}. ${goalText(endgame)}`} onBack={leave}
        onNext={next} nextLabel="Next" />
    );
  }
  const model = d.kind === 'mistake' && d.source === 'model' ? games.find((g) => g.id === d.gameId) : null;
  const fromModel = d.kind === 'mistake' && d.source === 'model';
  const opening = d.kind === 'opening' ? openings.find((o) => o.id === d.openingId) : null;
  const track = d.kind === 'opening' && d.openingId.startsWith('track:') ? trackName(d.openingId.slice(6)) : null;
  return (
    <PositionDrill key={card.id + i} title={fromModel ? model?.title ?? 'Model game' : d.kind === 'mistake' ? 'Your game' : track ?? opening?.name ?? (d.kind === 'opening' && d.openingId.startsWith('study:') ? 'Your study' : 'Opening')} sub={sub} onBack={leave}
      fen={d.fen} accept={d.accept} best={d.kind === 'mistake' ? d.best : d.main}
      prompt={fromModel ? 'Find the move from the model game.' : d.kind === 'mistake' ? 'Find the better move than the one you played.' : d.ask ?? 'What is the move in your opening?'}
      explain={d.kind === 'mistake' ? d.note : d.comment || 'This is the line you learned.'}
      onResult={(r) => void recordReview(store, card, r)} onNext={next} />
  );
}
