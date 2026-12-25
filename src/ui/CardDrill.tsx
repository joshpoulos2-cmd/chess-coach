import endgames from '#endgames';
import games from '#games';
import openings from '#openings';
import { findPattern } from '../core/patterns';
import { trackName } from '../core/tracks';
import type { Attempt } from '../core/srs';
import type { Card } from '../core/types';
import { EndgamePlay, goalText } from '../screens/Endgame';
import { BoardScreen, Button, Feedback } from './common';
import { PatternSolve } from './PatternSolve';
import { PositionDrill } from './PositionDrill';
import { PuzzleSolver } from './PuzzleSolver';

interface Props {
  card: Card;
  title?: string;
  sub: string;
  onBack: () => void;
  onNext: () => void;
  nextLabel?: string;
  onResult: (a: Attempt) => void;
  /** Endgames grade their own card. False leaves the schedule alone. */
  scored?: boolean;
}

/** Plays one review card, whatever kind it is. */
export function CardDrill({ card, title, sub, onBack, onNext, nextLabel = 'Next', onResult, scored = true }: Props) {
  const d = card.data;
  const gone = (words: string) => (
    <BoardScreen title={title ?? 'Card'} sub={sub} onBack={onBack} board={<div class="board" />}
      panel={<Feedback title="No longer available">{words}</Feedback>}
      actions={<Button variant="primary" onClick={onNext}>{nextLabel}</Button>} />
  );
  if (d.kind === 'puzzle') {
    return <PuzzleSolver puzzle={d.puzzle} title={title ?? 'Puzzle'} sub={sub} onBack={onBack} gradeAtEnd nextLabel={nextLabel}
      onResult={onResult} onNext={onNext} />;
  }
  if (d.kind === 'pattern') {
    const pattern = findPattern(d.patternId);
    return pattern
      ? <PatternSolve pattern={pattern} title={title ?? 'Mate pattern'} sub={sub} onBack={onBack} onResult={onResult} onNext={onNext} />
      : gone('This pattern was removed from the app.');
  }
  if (d.kind === 'endgame') {
    const endgame = endgames.find((e) => e.id === d.endgameId);
    return endgame
      ? <EndgamePlay endgame={endgame} card={scored ? card : undefined} sub={`${sub}. ${goalText(endgame)}`} onBack={onBack}
          onNext={onNext} nextLabel={nextLabel} />
      : gone('This endgame was removed from the app.');
  }
  const fromModel = d.kind === 'mistake' && d.source === 'model';
  const model = d.kind === 'mistake' && d.source === 'model' ? games.find((g) => g.id === d.gameId) : null;
  const opening = d.kind === 'opening' ? openings.find((o) => o.id === d.openingId) : null;
  const track = d.kind === 'opening' && d.openingId.startsWith('track:') ? trackName(d.openingId.slice(6)) : null;
  const own = fromModel ? model?.title ?? 'Model game' : d.kind === 'mistake' ? 'Your game'
    : track ?? opening?.name ?? (d.kind === 'opening' && d.openingId.startsWith('study:') ? 'Your study' : 'Opening');
  return (
    <PositionDrill title={own} sub={sub} onBack={onBack}
      fen={d.fen} accept={d.accept} best={d.kind === 'mistake' ? d.best : d.main}
      prompt={fromModel ? 'Find the move from the model game.' : d.kind === 'mistake' ? 'Find the better move than the one you played.' : d.ask ?? 'What is the move in your opening?'}
      explain={d.kind === 'mistake' ? d.note : d.comment || 'This is the line you learned.'}
      onResult={onResult} onNext={onNext} />
  );
}
