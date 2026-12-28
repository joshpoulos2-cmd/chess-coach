// Shown in place of everything when the progress cannot be read, or is gone, and a copy of it is still here.
import { useState } from 'preact/hooks';
import { store } from '../app';
import { applyExtras } from '../core/extras';
import { dropRuns } from '../core/resume';
import { dayOf, type Copy } from '../core/snapshots';
import { Button } from './common';

export function Recover({ copy, onFresh }: { copy: Copy; /** Not given where nothing new could be saved either. */ onFresh?: () => void }) {
  const [error, setError] = useState('');
  const day = new Date(`${dayOf(copy.day)}T12:00`).toLocaleDateString('en-GB', { weekday: 'long' });
  const bring = async () => {
    setError('');
    try {
      await store.replace(copy.data);
      dropRuns();
      applyExtras(copy.extras);
    } catch (e) { setError((e as Error).message); }
  };
  return (
    <main class="page">
      <h1>Your progress could not be read. Bring back {day}'s copy?</h1>
      <p class="muted">{copy.summary}</p>
      <Button variant="primary" block onClick={() => void bring()}>Bring it back</Button>
      {onFresh && <Button variant="ghost" onClick={onFresh}>Start from the beginning</Button>}
      {error && <p role="alert">That did not work. {error}</p>}
    </main>
  );
}
