import { useRef, useState } from 'preact/hooks';
import { go, store } from '../app';
import { readBackup } from '../core/backup';
import { applyExtras } from '../core/extras';
import { levelFor } from '../core/elo';
import { stepsDone, unpause } from '../core/paused';
import { puzzleMargin, RATINGS_VERSION, RD_NEW, RD_PLAY_NEW, seedRatings, START_ELO } from '../core/rating';
import type { Experience } from '../core/types';
import { Button, List, Row } from '../ui/common';
import { COUNT, Placement, PLACEMENT } from './Placement';
import { Primer } from './Primer';

const LEVELS: [Experience, string, string][] = [
  ['new', 'New to chess', 'Teach me how the pieces move'],
  ['rules', 'I know the rules', 'But I rarely win'],
  ['casual', 'Casual player', 'I play now and then'],
  ['club', 'Club player', 'I play often and study a bit'],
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
  /** Level test puzzles answered before the app was left. */
  const answered = () => stepsDone(store.data.profile, PLACEMENT, COUNT);
  const [stage, setStage] = useState<'choose' | 'primer' | 'intro' | 'placement' | 'result'>(() => (answered() ? 'intro' : 'choose'));
  const [problem, setProblem] = useState('');
  const file = useRef<HTMLInputElement>(null);

  /** Someone who reinstalled the app starts from their backup file, not from nothing. */
  const restore = async (f: File | undefined) => {
    setProblem('');
    if (!f) return;
    try {
      const { data, extras } = readBackup(await f.text());
      await store.replace(data);
      applyExtras(extras);
      go('/home', true);
    } catch (e) { setProblem((e as Error).message); }
    if (file.current) file.current.value = '';
  };

  const choose = (experience: Experience) => {
    void unpause(store, PLACEMENT);
    void store.commit((tx) => {
      tx.profile.experience = experience;
      tx.profile.elo = { puzzle: START_ELO, play: START_ELO };
      tx.profile.puzzleRd = RD_NEW;
      tx.profile.rd = RD_PLAY_NEW;
      tx.profile.ratingsVersion = RATINGS_VERSION;
    });
    setStage(experience === 'new' ? 'primer' : 'intro');
  };
  const placed = (finished: boolean) => {
    // Game ratings usually sit well below puzzle ratings. Without placement both stay where they started.
    if (finished) void store.commit((tx) => { tx.profile.elo.play = Math.max(100, tx.profile.elo.puzzle - 250); });
    void unpause(store, PLACEMENT);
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
        {answered() > 0 && <p>You have done {answered()} of {COUNT}.</p>}
        <div class="grow" />
        <Button variant="primary" block onClick={() => (answered() >= COUNT ? placed(true) : setStage('placement'))}>{answered() ? 'Continue' : 'Start placement'}</Button>
        <Button variant="ghost" block onClick={() => placed(false)}>Skip for now</Button>
      </div>
    );
  }
  if (stage === 'result') {
    return (
      <div class="welcome">
        <h1>You are set</h1>
        <div>
          <div class="big">{store.data.profile.elo.puzzle}</div>
          <p class="muted">Your starting puzzle rating. It adjusts with every new mixed puzzle.</p>
          {puzzleMargin(store.data.profile) && <p class="muted">It is only a first guess, so expect big steps at the start.</p>}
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
      <p class="muted">Everyone starts at {START_ELO}. Your rating moves quickly to your real level.</p>
      <List>
        {LEVELS.map(([key, title, sub]) => <Row key={key} title={title} sub={sub} onClick={() => choose(key)} />)}
      </List>
      <div class="grow" />
      {problem && <p class="muted" role="alert">{problem}</p>}
      <Button variant="ghost" block onClick={() => file.current?.click()}>I have a backup file</Button>
      <input ref={file} type="file" accept="application/json,.json" hidden onChange={(e) => void restore(e.currentTarget.files?.[0])} />
    </div>
  );
}
