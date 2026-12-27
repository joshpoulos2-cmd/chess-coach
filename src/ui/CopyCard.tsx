// Progress lives only on the phone: Home says so when no copy has been saved for a while.
import { useState } from 'preact/hooks';
import { store } from '../app';
import { BACKUP_LATER } from '../core/home';
import { Button } from './common';
import { saveCopy } from './saveCopy';

export function CopyCard() {
  const [error, setError] = useState('');
  const save = () => { setError(''); saveCopy().catch((e: Error) => setError(e.message)); };
  return (
    <section class="panel copy-card">
      <p>Keep a copy of your progress. It lives only on this phone.</p>
      {error && <p class="muted small">{error}</p>}
      <div>
        <Button variant="primary" onClick={save}>Save a copy</Button>
        <Button variant="ghost" onClick={() => void store.commit((tx) => { tx.profile.backupLater = Date.now() + BACKUP_LATER; })}>Later</Button>
      </div>
    </section>
  );
}
