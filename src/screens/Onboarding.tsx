import { useState } from 'preact/hooks';
import { go, store } from '../app';
import { levelFor } from '../core/elo';
import { seedRatings } from '../core/rating';
import type { Experience } from '../core/types';
import { Button, List, Row } from '../ui/common';
import { Placement } from './Placement';
import { Primer } from './Primer';

const LEVELS: [Experience, string, string, number][] = [
  ['new', 'New to chess', 'Teach me how the pieces move', 500],
  ['rules', 'I know the rules', 'But I rarely win', 800],
  ['casual', 'Casual player', 'I play now and then', 1200],
  ['club', 'Club player', 'I play often and study a bit', 1600],
];

export function InstallHint({ onClose }: { onClose: () => void }) {
  return (
    <div class="welcome">
      <img class="mark" src={`${import.meta.env.BASE_URL}icons/icon-192.png`} alt="" />
      <h1>Add to your Home Screen first</h1>
      <p class="muted">The Home Screen app keeps its own progress, separate from this Safari tab. Install it before you start.</p>
      <ol>
        <li>Tap the Share button in Safari.</li>
        <li>Choose Add to Home Screen.</li>
        <li>Open Chess Coach from the new icon.</li>
      </ol>
      <div class="grow" />
      <Button variant="ghost" onClick={onClose}>Continue in Safari anyway</Button>
    </div>
  );
}

export function Onboarding() {
  const [stage, setStage] = useState<'choose' | 'primer' | 'intro' | 'placement' | 'result'>('choose');

  const choose = (experience: Experience, start: number) => {
    void store.commit((tx) => {
      tx.profile.experience = experience;
      tx.profile.elo = { puzzle: start, play: start - 100 };
    });
    setStage(experience === 'new' ? 'primer' : 'intro');
  };
  const placed = () => {
    void store.commit((tx) => { tx.profile.elo.play = Math.max(100, tx.profile.elo.puzzle - 100); });
    setStage('result');
  };
  const finish = () => {
    void store.commit((tx) => { 
      tx.profile.onboarded = true;
      tx.profile.roadmapStart = levelFor(tx.profile.elo.puzzle);
      tx.profile.tc = seedRatings(tx.profile);
    });
    go('/today', true);
  };

  if (stage === 'primer') return <Primer onDone={() => setStage('intro')} onBack={() => setStage('choose')} />;
  if (stage === 'placement') return <Placement onDone={placed} onBack={() => setStage('intro')} />;
  if (stage === 'intro') {
    return (
      <div class="welcome">
        <h1>Find your level</h1>
        <p class="muted">Ten puzzles, one try each. They get harder or easier as you go. Take your time, and it is fine to miss some.</p>
        <div class="grow" />
        <Button variant="primary" block onClick={() => setStage('placement')}>Start placement</Button>
        <Button variant="ghost" block onClick={placed}>Skip for now</Button>
      </div>
    );
  }
  if (stage === 'result') {
    return (
      <div class="welcome">
        <h1>You are set</h1>
        <div>
          <div class="big">{store.data.profile.elo.puzzle}</div>
          <p class="muted">Your starting puzzle Elo. It adjusts with every new puzzle.</p>
        </div>
        <div class="grow" />
        <Button variant="primary" block onClick={finish}>See today's plan</Button>
      </div>
    );
  }
  return (
    <div class="welcome">
      <img class="mark" src={`${import.meta.env.BASE_URL}icons/icon-192.png`} alt="" />
      <h1>How well do you play?</h1>
      <p class="muted">This sets your starting level. You can be wrong, it corrects itself.</p>
      <List>
        {LEVELS.map(([key, title, sub, start]) => <Row key={key} title={title} sub={sub} onClick={() => choose(key, start)} />)}
      </List>
    </div>
  );
}
