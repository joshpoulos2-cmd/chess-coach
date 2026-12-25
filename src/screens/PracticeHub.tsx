import { back, go, useStore } from '../app';
import { trainerDef, TRAINERS } from '../core/trainers';
import { List, Page, Row } from '../ui/common';
import { Icon } from '../ui/icons';
import { resultText } from '../ui/Round';
import { CountTrainer } from './trainers/Count';
import { EvaluateTrainer } from './trainers/Evaluate';
import { ForcingTrainer } from './trainers/Forcing';
import { HoldoutTrainer } from './trainers/Holdout';
import { KnightTrainer } from './trainers/Knight';
import { MemoryTrainer } from './trainers/Memory';
import { QuickTrainer } from './trainers/Quick';
import { SquaresTrainer } from './trainers/Squares';
import { VisualiseTrainer } from './trainers/Visualise';

export function PracticeRoute({ id }: { id: string }) {
  if (!trainerDef(id)) return <PracticeHub />;
  switch (trainerDef(id)!.id) {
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

function PracticeHub() {
  const stats = useStore().data.profile.trainers ?? {};
  const groups = [...new Set(TRAINERS.map((t) => t.group))];
  return (
    <Page title="Practice" back={() => back('/puzzles')}>
      <p class="muted">Short rounds, one to three minutes. Each one gets harder as you do.</p>
      <List>
        <Row title="Custom puzzle sets" sub="Choose theme and number, then beat your time" lead={<Icon name="puzzle" />} onClick={() => go('/puzzles/sets')} />
      </List>
      {groups.map((g) => (
        <section class="section" key={g}>
          <h3>{g}</h3>
          <List>
            {TRAINERS.filter((t) => t.group === g).map((t) => {
              const s = stats[t.id];
              const holdout = t.id === 'convert' || t.id === 'defend';
              return (
                <Row key={t.id} title={t.title} sub={s?.best && (!holdout || s.best.score > 0) ? `Best: ${resultText(s.best, holdout)}` : t.sub}
                  trail={s ? `Level ${Math.min(s.level, t.max)}` : 'New'} onClick={() => go(`/practice/${t.id}`)} />
              );
            })}
          </List>
        </section>
      ))}
      <section class="section">
        <h3>In a game</h3>
        <List>
          <Row title="Blindfold" sub="Start a game, then choose Blindfold in the game menu" lead={<Icon name="eye" />} onClick={() => go('/play')} />
        </List>
      </section>
    </Page>
  );
}
