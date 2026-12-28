import { useState } from 'preact/hooks';
import { back, store, useStore } from '../app';
import { describeRating, puzzleText, ratingOf, setRatings, START_ELO } from '../core/rating';
import { Button, Page, Sheet } from '../ui/common';
import { RealRating } from './RealRating';

const CHOICES = Array.from({ length: 17 }, (_, i) => 400 + i * 100);
const PLAY = [['rapid', 'Play, rapid'], ['blitz', 'Play, blitz'], ['bullet', 'Play, bullet'], ['none', 'Play, no clock']] as const;

export function Ratings() {
  const p = useStore().data.profile;
  const [to, setTo] = useState(START_ELO);
  const [asking, setAsking] = useState(false);
  const [done, setDone] = useState(false);
  const [plusMinus, setPlusMinus] = useState(false);

  return (
    <Page title="Your ratings" back={() => back('/you')}>
      <RealRating />
      <section class="panel">
        <h2>In this app</h2>
        <dl class="ratings">
          <div><dt>Puzzles</dt><dd>{puzzleText(p)}</dd></div>
          {PLAY.map(([cat, label]) => <div key={cat}><dt>{label}</dt><dd>{describeRating(ratingOf(p, cat))}</dd></div>)}
        </dl>
        <Button variant="ghost" onClick={() => setPlusMinus(true)}>What does ± mean?</Button>
      </section>

      <section class="panel">
        <h2>Set my ratings</h2>
        <p class="muted small">Puts puzzle, play and theme ratings on one number. Your lessons, streak, history and path stay as they are.</p>
        <select aria-label="Rating to start from" value={to} onChange={(e) => { setTo(Number(e.currentTarget.value)); setDone(false); }}>
          {CHOICES.map((n) => <option key={n} value={n}>{n}</option>)}
        </select>
        <Button onClick={() => setAsking(true)}>Set my ratings</Button>
        {done && <p class="small" role="status">{`Your ratings now start at ${to}.`}</p>}
      </section>

      <section class="panel">
        <h2>What these numbers mean</h2>
        <p class="small">Puzzle ratings use Lichess's difficulty scale. They usually sit well above game ratings, because in a puzzle you know there is something to find.</p>
        <p class="small">Only mixed puzzles and placement change your puzzle rating. Themed practice does not, because you know what to look for.</p>
        <p class="small">Each bot is set to go wrong about as often as chess.com players with that rapid rating. So your play rating should land near a chess.com rapid rating, though it is still an estimate.</p>
        <p class="small">The best measure of your level is rated games against people. If you play on chess.com or Lichess, link your name above and compare.</p>
      </section>

      {plusMinus && (
        <Sheet title="What does ± mean?" onClose={() => setPlusMinus(false)}>
          <p>A number after ± shows how unsure the app still is. 1000 ± 200 means your level on that scale is very likely between 800 and 1200. The range narrows as you solve and play, and widens after a long break. In puzzles and games a question mark, as in 1000?, says the same.</p>
        </Sheet>
      )}

      {asking && (
        <Sheet title={`Set every rating to ${to}?`} onClose={() => setAsking(false)}>
          <p>Your ratings will move quickly to your real level as you play.</p>
          <Button variant="primary" onClick={() => { void store.commit((tx) => setRatings(tx.profile, to)); setAsking(false); setDone(true); }}>
            {`Set them to ${to}`}
          </Button>
          <Button onClick={() => setAsking(false)}>Cancel</Button>
        </Sheet>
      )}
    </Page>
  );
}
