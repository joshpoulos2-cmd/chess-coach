import { store, useStore } from '../app';
import { setRatings, START_ELO } from '../core/rating';
import { Button } from './common';

/** Asked once of anyone who was here before. Nothing changes without the tap. */
export function ResetCard() {
  if (!useStore().data.profile.offerReset) return null;
  return (
    <section class="panel">
      <h2>{`Start your ratings at ${START_ELO}?`}</h2>
      <p>They will move quickly to your real level as you play. Your lessons, streak, history and path stay as they are.</p>
      <Button variant="primary" block onClick={() => void store.commit((tx) => setRatings(tx.profile, START_ELO))}>
        {`Start everything at ${START_ELO}`}
      </Button>
      <Button variant="ghost" block onClick={() => void store.commit((tx) => { tx.profile.offerReset = false; })}>Keep my ratings</Button>
    </section>
  );
}
