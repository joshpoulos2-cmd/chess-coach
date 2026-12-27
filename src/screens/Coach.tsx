/** Setting up a game with the coach: a lesson while you play, or a quiet coach in a rated game. */
import { useState } from 'preact/hooks';
import { back, store, useStore } from '../app';
import { takebacksOf } from '../core/aids';
import { BOT_LEVELS } from '../core/bot';
import { eloText } from '../core/bots';
import { coachElo, coachLabel, TALK } from '../core/coach';
import { parseControl } from '../core/clock';
import { ratingOf } from '../core/rating';
import { canSpeak } from '../core/speech';
import type { Settings } from '../core/types';
import { Avatar } from '../ui/Avatar';
import { Button, Page, Segmented } from '../ui/common';
import { ColourPick, matchText, openingStart, pickColour, pickTime, RepertoirePick, setStrength, TimeButton, useStartGame, useStrength } from '../ui/setup';
import { setReadAloud } from '../ui/Speak';

const change = (fn: (s: Settings) => void) => void store.commit((tx) => fn(tx.profile.settings));

export function Coach() {
  const p = useStore().data.profile;
  const [opening, setOpening] = useState('');
  const { start, asking } = useStartGame();
  const strength = useStrength();
  const s = p.settings;
  const quiet = !!s.quietCoach;
  const talk = s.coachTalk ?? 'key';
  // A lesson has no clock, so it follows your untimed rating and your recent results with the coach.
  const rating = quiet ? strength.rating : ratingOf(p, 'none');
  const matched = quiet ? strength.matched : coachElo(rating.elo, p.coachRun);
  const elo = s.strength ?? matched;
  const rated = quiet && !opening;
  const play = () => start({
    kind: 'coach', elo, colour: s.playColour ?? 'random', coach: true,
    ...(opening ? { opening: openingStart(opening) } : {}),
  });
  const toggle = (label: string, note: string, on: boolean, set: (on: boolean) => void) => (
    <button type="button" role="switch" aria-checked={on} class="opt-row" onClick={() => set(!on)}>
      <span>{label}<small class="muted">{note}</small></span><i class={on ? 'switch on' : 'switch'} />
    </button>
  );

  return (
    <Page title="Coach" class="lobby coach-setup" back={() => back('/play')}>
      <section class="chosen-bot">
        <Avatar id="coach" />
        <div>
          <h2>Coach <span>{eloText(elo)}</span></h2>
          <p class="bubble">
            {quiet ? 'I will stay out of the way and only stop you after a big mistake.'
              : takebacksOf(s).coach ? 'We play, and I talk. You can take a mistake back and try again.'
                : 'We play, and I talk. After a mistake I show you the better move.'}
          </p>
        </div>
      </section>
      <div class="lobby-scroll">
        {!quiet && (
          <section class="panel">
            <h3>How often I speak</h3>
            <Segmented label="How often the coach speaks" value={talk} options={TALK} onChange={(v) => change((x) => { x.coachTalk = v; })} />
          </section>
        )}
        <section class="panel">
          <h3>Strength: {(quiet ? matchText(elo, matched) : coachLabel(elo, matched, p.coachRun)).toLowerCase()}</h3>
          <input type="range" min={BOT_LEVELS[0]} max={BOT_LEVELS.at(-1)} step={100} value={elo} aria-label="Coach Elo"
            onInput={(e) => setStrength(Number(e.currentTarget.value), matched)} />
          <p class="muted small">
            Your {quiet ? strength.ratingName : 'untimed'} rating is {rating.elo}.
            {!quiet && ' Two wins in a row make me 100 stronger, two losses 100 weaker.'}
          </p>
          {elo !== matched && <Button onClick={() => setStrength(matched, matched)}>Match me</Button>}
        </section>
        <section class="panel">
          {toggle('Rated game, quiet coach', quiet ? 'No help on the board. The result counts.' : 'Off now: help is on and your Elo does not change.',
            quiet, (v) => change((x) => { x.quietCoach = v; }))}
          {canSpeak() && toggle('Read aloud', 'The coach speaks with your phone’s voice.', !!s.readAloud, setReadAloud)}
        </section>
        <RepertoirePick value={opening} onChange={setOpening} />
      </div>
      <div class="lobby-dock">
        <div class="dock-row">
          <ColourPick value={s.playColour ?? 'random'} onChange={pickColour} />
          {quiet ? <TimeButton value={s.time} onPick={pickTime} /> : <span class="muted small">No clock. Take your time.</span>}
        </div>
        <Button variant="primary" block onClick={play}>
          {rated ? `Start rated${parseControl(s.time) ? ' with a clock' : ''}` : 'Start the lesson'}
        </Button>
      </div>
      {asking}
    </Page>
  );
}
