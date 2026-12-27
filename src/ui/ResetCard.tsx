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

/** Said once to anyone who played the bots while they were weaker than their numbers. */
export function BotsNote() {
  if (!useStore().data.profile.botsNote) return null;
  return (
    <section class="panel">
      <h2>The bots play to their rating now</h2>
      <p>The easier ones used to play well below their number. Now each goes wrong about as often as a real player with that rating.</p>
      <p>Your play rating may drop over your next few games. That is the number getting honest, not you getting worse.</p>
      <Button block onClick={() => void store.commit((tx) => { delete tx.profile.botsNote; })}>OK</Button>
    </section>
  );
}
