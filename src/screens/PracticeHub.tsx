import { back, go, useStore } from '../app';
import { trainerDef, TRAINERS, type TrainerId } from '../core/trainers';
import { List, Page, Row } from '../ui/common';
import { Place, type PlaceName } from '../ui/Place';
import { resultText } from '../ui/Round';
import { ClockTrainer } from './trainers/Clock';
import { CountTrainer } from './trainers/Count';
import { EvaluateTrainer } from './trainers/Evaluate';
import { ForcingTrainer } from './trainers/Forcing';
import { GuessTrainer } from './trainers/Guess';
import { HoldoutTrainer } from './trainers/Holdout';
import { KnightTrainer } from './trainers/Knight';
import { MemoryTrainer } from './trainers/Memory';
import { NameSquareTrainer, ReadMoveTrainer } from './trainers/Notation';
import { QuickTrainer } from './trainers/Quick';
import { SafeTrainer } from './trainers/Safe';
import { SquaresTrainer } from './trainers/Squares';
import { VisualiseTrainer } from './trainers/Visualise';

export function PracticeRoute({ id }: { id: string }) {
  if (id === 'guess') return <GuessTrainer />;
  if (!trainerDef(id)) return <PracticeHub />;
  switch (trainerDef(id)!.id) {
    case 'safe': return <SafeTrainer />;
    case 'clock': return <ClockTrainer />;
    case 'naming': return <NameSquareTrainer />;
    case 'read': return <ReadMoveTrainer />;
    case 'checks': return <ForcingTrainer />;
    case 'count': return <CountTrainer />;
    case 'convert': return <HoldoutTrainer key={id} mode="convert" />;
    case 'defend': return <HoldoutTrainer key={id} mode="defend" />;
    case 'visualise': return <VisualiseTrainer />;
    case 'evaluate': return <EvaluateTrainer />;
    case 'quick': return <QuickTrainer />;
    case 'memory': return <MemoryTrainer />;
    case 'knight': return <KnightTrainer />;
    case 'squares': return <SquaresTrainer />;
  }
}

const PICTURE: Record<TrainerId, PlaceName> = {
  safe: 'safe', checks: 'mistakes', count: 'judge', convert: 'win', defend: 'safe', visualise: 'eye', evaluate: 'judge',
  quick: 'quick', clock: 'clock', memory: 'cards', knight: 'knight', squares: 'squares', naming: 'glossary', read: 'glossary',
};

function PracticeHub() {
  const stats = useStore().data.profile.trainers ?? {};
  const groups = [...new Set(TRAINERS.map((t) => t.group))];
  return (
    <Page title="Trainers" back={() => back('/puzzles')}>
      <p class="muted">Rounds take 1 to 3 minutes and get harder.</p>
      {groups.map((g) => (
        <section class="section" key={g}>
          <h3>{g}</h3>
          <List>
            {TRAINERS.filter((t) => t.group === g).map((t) => {
              const s = stats[t.id];
              const holdout = t.id === 'convert' || t.id === 'defend';
              return (
                <Row key={t.id} title={t.title} lead={<Place name={PICTURE[t.id]} />} sub={s?.best && (!holdout || s.best.score > 0) ? `Best: ${resultText(s.best, holdout)}` : t.sub}
                  trail={s ? `Level ${Math.min(s.level, t.max)}` : 'New'} onClick={() => go(`/practice/${t.id}`)} />
              );
            })}
            {g === 'Judgement' && <Row title="Guess the move" sub="Play through a whole game, move by move" lead={<Place name="model" />} onClick={() => go('/practice/guess')} />}
            {g === 'Notation' && <Row title="Coordinates" sub="Find the square in 30 seconds" lead={<Place name="coords" />} onClick={() => go('/puzzles/coords')} />}
          </List>
        </section>
      ))}
      <List>
        <Row title="Custom puzzle sets" sub="Choose theme and number, then beat your time" lead={<Place name="sets" />} onClick={() => go('/puzzles/sets')} />
      </List>
      <section class="section">
        <h3>In a game</h3>
        <List>
          <Row title="Blindfold" sub="Start a game, then choose Blindfold in the game menu" lead={<Place name="eye" />} onClick={() => go('/play')} />
        </List>
      </section>
    </Page>
  );
}
