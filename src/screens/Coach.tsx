/** Setting up a game against the coach: strength matched to you, and the help you want. */
import { useState } from 'preact/hooks';
import { back, useStore } from '../app';
import { BOT_LEVELS } from '../core/bot';
import { eloText } from '../core/bots';
import { parseControl } from '../core/clock';
import { describeRating } from '../core/rating';
import { Avatar } from '../ui/Avatar';
import { Button, Page } from '../ui/common';
import {
  coachOn, ColourPick, HelpChips, matchText, openingStart, pickColour, pickTime, RepertoirePick, setStrength, TimeButton,
  useStartGame, useStrength,
} from '../ui/setup';

export function Coach() {
  const p = useStore().data.profile;
  const [coachChoice, setCoach] = useState<boolean | null>(null);
  const [opening, setOpening] = useState('');
  const { start, asking } = useStartGame();
  const { elo, matched, rating, ratingName } = useStrength();
  const aids = p.settings.aids;
  const aided = Object.values(aids).some(Boolean);
  const coach = coachChoice ?? (parseControl(p.settings.time) ? false : coachOn());
  const play = () => start({
    kind: 'coach', elo, colour: p.settings.playColour ?? 'random', coach, coachChoice,
    ...(opening ? { opening: openingStart(opening) } : {}),
  });

  return (
    <Page title="Coach" class="lobby coach-setup" back={() => back('/play')}>
      <section class="chosen-bot">
        <Avatar id="coach" />
        <div>
          <h2>Coach <span>{eloText(elo)}</span></h2>
          <p class="bubble">
            {coach ? 'If you make a big mistake I will stop you, and you can take it back.'
              : aided ? 'Your aids are on. Use them to check your own ideas.' : 'No help this time. Show me what you can do.'}
          </p>
        </div>
      </section>
      <div class="lobby-scroll">
        <section class="panel">
          <h3>Strength: {matchText(elo, matched).toLowerCase()}</h3>
          <input type="range" min={BOT_LEVELS[0]} max={BOT_LEVELS.at(-1)} step={100} value={elo} aria-label="Coach Elo"
            onInput={(e) => setStrength(Number(e.currentTarget.value), matched)} />
          <p class="muted small">Your {ratingName} rating is {describeRating(rating)}.</p>
          {elo !== matched && <Button onClick={() => setStrength(matched, matched)}>Match me</Button>}
        </section>
        <section class="panel">
          <h3>Help</h3>
          <HelpChips coach={coach} onCoach={setCoach} aids={aids} />
          <p class="muted small">With any board aid, a takeback or a hint, the game does not change your Elo.</p>
        </section>
        <RepertoirePick value={opening} onChange={setOpening} />
      </div>
      <div class="lobby-dock">
        <div class="dock-row">
          <ColourPick value={p.settings.playColour ?? 'random'} onChange={pickColour} />
          <TimeButton value={p.settings.time} onPick={(k) => { pickTime(k); setCoach(null); }} />
        </div>
        <Button variant="primary" block onClick={play}>{aided || opening ? 'Start, unrated' : 'Start'}</Button>
      </div>
      {asking}
    </Page>
  );
}
