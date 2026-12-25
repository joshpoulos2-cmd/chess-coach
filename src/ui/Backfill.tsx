import { useStore } from '../app';
import { waitingGames } from '../core/reviewQueue';
import { Button, Progress } from './common';
import { reviewing, useReviewing } from './reviewing';
import '../styles/mygames.css';

/** "Review all my games": start, pause and watch it. The work goes on when you leave. */
export function Backfill() {
  const { games, profile } = useStore().data;
  const { part, running, error } = useReviewing();
  const waiting = waitingGames(games).length;
  const all = profile.reviewAll;
  // Worked out here, so games added mid-run count at once.
  const total = (all?.done ?? 0) + waiting;
  const paused = !!all && !all.on && all.done > 0;
  if (!waiting && !running) {
    return all?.done ? <section class="panel"><p>All your games are reviewed.</p></section> : null;
  }
  const minutes = Math.ceil(waiting * 0.6);
  return (
    <section class="panel backfill">
      <h2>Review all my games</h2>
      {running && all ? <>
        <p>Reviewing {Math.min(all.done + 1, total)} of {total}. Use the app as usual: this waits while you play or use the engine, and carries on next time you open the app.</p>
        <Progress value={(all.done + part) / (total || 1)} />
        <Button onClick={() => reviewing.pause()}>Pause</Button>
      </> : <>
        <p>{paused ? `Paused at ${all!.done} of ${total}.` : `${waiting} ${waiting === 1 ? 'game is' : 'games are'} not reviewed yet.`}
          {' '}It takes about half a minute a game, so about {minutes >= 90 ? `${Math.round(minutes / 60)} hours` : minutes === 1 ? '1 minute' : `${minutes} minutes`} while the app is open.</p>
        {error && <p class="muted small" role="alert">It stopped: {error}</p>}
        <Button variant="primary" onClick={() => reviewing.start()}>{paused ? 'Carry on' : 'Review all'}</Button>
      </>}
    </section>
  );
}
