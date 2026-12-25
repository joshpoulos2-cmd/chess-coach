import { useState } from 'preact/hooks';
import openings from '#openings';
import { go, store, useStore } from '../app';
import { BOT_LEVELS, nearestLevel } from '../core/bot';
import { eloText, findBot, opponentName, STYLES } from '../core/bots';
import { START_FEN } from '../core/chess';
import { category, CLASSICAL, controlKey, controlLabel, newClock, parseControl, PRESETS } from '../core/clock';
import { buildLine } from '../core/pgn';
import { describeRating, ratingOf } from '../core/rating';
import { abandonGame, lossOnAbandon, newId } from '../core/record';
import { AID_NAMES, AidsSheet, anyAid } from '../ui/AidsSheet';
import { Avatar } from '../ui/Avatar';
import { Button, List, Page, Row, Segmented, Sheet } from '../ui/common';
import { Icon } from '../ui/icons';

export const coachOn = () => {
  const p = store.data.profile;
  return p.settings.coach ?? p.elo.play < 1200;
};

const CATEGORY_NAME = { none: 'untimed', bullet: 'bullet', blitz: 'blitz', rapid: 'rapid' };

export function Play() {
  const s = useStore();
  const p = s.data.profile;
  const [time, setTime] = useState(p.settings.time);
  const listed = PRESETS.some((g) => g.items.includes(time)) || time === CLASSICAL || time === 'none';
  const [custom, setCustom] = useState(!listed);
  const control = parseControl(time);
  const cat = category(control);
  const rating = ratingOf(p, cat);
  const matched = nearestLevel(rating.elo);
  const [chosen, setElo] = useState<number | null>(null);
  const bot = findBot(p.settings.bot);
  const elo = bot?.elo ?? chosen ?? matched;
  const [sheet, setSheet] = useState<'person' | null>(null);
  const [colour, setColour] = useState<'white' | 'random' | 'black'>('random');
  const [start, setStart] = useState('');
  // Coach mode stops the game, so it starts off whenever there is a clock.
  const [coachChoice, setCoach] = useState<boolean | null>(null);
  const coach = coachChoice ?? (control ? false : coachOn());
  const [confirm, setConfirm] = useState(false);
  const [aidsOpen, setAidsOpen] = useState(false);
  const aidsOn = AID_NAMES.filter(([k]) => p.settings.aids[k]).map(([, name]) => name);
  const mine = openings.filter((o) => p.repertoire.includes(o.id));
  const current = s.data.current;

  const pick = (key: string) => {
    setTime(key);
    setCustom(false);
    setCoach(null);
    void store.commit((tx) => { tx.profile.settings.time = key; });
  };
  const setCustomTime = (base: number, inc: number) => {
    const key = controlKey({ base, inc });
    setTime(key);
    void store.commit((tx) => { tx.profile.settings.time = key; });
  };

  const begin = () => {
    const [oid, li] = start.split('/');
    const opening = mine.find((o) => o.id === oid);
    const userColor = opening?.side ?? (colour === 'random' ? (Math.random() < 0.5 ? 'white' : 'black') : colour);
    const moves = opening ? buildLine(opening.lines[Number(li)]!.pgn).slice(0, 6).map((m) => m.uci) : [];
    void store.commit((tx) => {
      if (!control && coachChoice !== null)
        tx.profile.settings.coach = coach === (tx.profile.elo.play < 1200) ? null : coach;
      tx.current({
        id: newId(), startedAt: Date.now(), userColor, botElo: elo, ...(bot ? { bot: bot.id } : {}), coach, rated: !opening && !anyAid(tx.profile.settings.aids), startFen: START_FEN, moves, from: moves.length,
        ...(control ? { clock: newClock(control, moves.length) } : {}),
      });
    });
    go('/game');
  };
  const startNew = () => {
    if (current && lossOnAbandon(current)) return setConfirm(true);
    begin();
  };

  const tile = (key: string, label: string = controlLabel(key)) => (
    <button type="button" key={key} class={!custom && time === key ? 'on' : ''} aria-pressed={!custom && time === key} onClick={() => pick(key)}>
      {label}
    </button>
  );

  return (
    <Page title="Play" class="play">
      {current && (
        <section class="hero">
          <h2>Game in progress</h2>
          <p>You have {current.userColor} against {opponentName(current)}. {current.moves.length} half moves played.</p>
          <Button variant="primary" block onClick={() => go('/game')}>Resume game</Button>
        </section>
      )}
      <List>
        <Row title="Play a friend" sub="Phone to phone, with a code" lead={<Icon name="you" />} onClick={() => go('/friend')} />
      </List>
      <section class="times" aria-label="Time control">
        {PRESETS.map((g) => (
          <div key={g.name} class="time-group">
            <h3>{g.name}</h3>
            <div class="tiles">{g.items.map((k) => tile(k))}</div>
          </div>
        ))}
        <div class="time-group">
          <h3>Classical and more</h3>
          <div class="tiles">
            {tile(CLASSICAL)}
            {tile('none')}
            <button type="button" class={custom ? 'on' : ''} aria-pressed={custom}
              onClick={() => { setCustom(true); setCoach(null); if (!control) setCustomTime(600, 5); }}>Custom</button>
          </div>
        </div>
        {custom && control && (
          <div class="panel">
            <label class="setting">
              <h3>Minutes each: {control.base / 60}</h3>
              <input type="range" min={1} max={90} value={control.base / 60}
                onInput={(e) => setCustomTime(Number(e.currentTarget.value) * 60, control.inc)} />
            </label>
            <label class="setting">
              <h3>Seconds added per move: {control.inc}</h3>
              <input type="range" min={0} max={30} value={control.inc}
                onInput={(e) => setCustomTime(control.base, Number(e.currentTarget.value))} />
            </label>
          </div>
        )}
        {control && <p class="muted small">The clock pauses when you leave the game or the app.</p>}
      </section>
      <section class="panel">
        <div class="setting">
          <button type="button" class="opponent" onClick={() => go('/play/bots')}>
            {bot && <Avatar id={bot.id} />}
            <span><b>{bot?.name ?? 'Coach'}, {eloText(elo)}</b><small>{bot ? `${STYLES[bot.style].label}. ${bot.blurb}` : 'Any strength you like, with no particular habits.'}</small></span>
            <em>Change</em>
          </button>
          <p class="muted small">
            {elo === matched ? 'Matched to you' : elo > matched ? 'Stronger than you' : 'Easier than you'}. Your {CATEGORY_NAME[cat]} rating is {describeRating(rating)}.
          </p>
          {!bot && <input type="range" min={BOT_LEVELS[0]} max={BOT_LEVELS.at(-1)} step={100} value={elo} aria-label="Opponent Elo"
            onInput={(e) => setElo(Number(e.currentTarget.value))} />}
        </div>
        <div class="setting">
          <h3>Your colour</h3>
          <Segmented label="Your colour" value={colour} onChange={setColour} options={[['white', 'White'], ['random', 'Random'], ['black', 'Black']]} />
        </div>
        {mine.length > 0 && (
          <label class="setting">
            <h3>Start from your repertoire (unrated)</h3>
            <select value={start} onChange={(e) => setStart(e.currentTarget.value)}>
              <option value="">Normal start</option>
              {mine.flatMap((o) => o.lines.map((l, i) => <option key={o.id + i} value={`${o.id}/${i}`}>{o.name}: {l.name}</option>))}
            </select>
          </label>
        )}
        <div class="setting">
          <h3>Coach mode</h3>
          <Segmented label="Coach mode" value={coach ? 'on' : 'off'} onChange={(v) => setCoach(v === 'on')} options={[['on', 'On'], ['off', 'Off']]} />
          <p class="muted small">Stops you after a big mistake and offers a takeback. A takeback or hint makes the game unrated.</p>
        </div>
      </section>
      <List>
        <Row title={`Aids: ${aidsOn.length ? `${aidsOn.length} on` : 'off'}`} sub={aidsOn.length ? `${aidsOn.join(', ')}. The next game is unrated.` : 'Evaluation, arrows and move feedback'}
          lead={<Icon name="aids" />} onClick={() => setAidsOpen(true)} />
        <Row title="Odds and positions" sub="Openings, endgames, piece odds. Unrated" lead={<Icon name="target" />} onClick={() => go('/play/odds')} />
        <Row title="Analysis board" sub="Any position, FEN or PGN" lead={<Icon name="search" />} onClick={() => go('/board')} />
        <Row title="Review your own games" sub="Import from chess.com, Lichess or PGN" lead={<Icon name="import" />} onClick={() => go('/import')} />
        <Row title="Play a person" sub="On chess.com or Lichess" lead={<Icon name="you" />} onClick={() => setSheet('person')} />
      </List>
      <div class="play-go">
        <Button variant="primary" block onClick={startNew}>{`${current ? 'New game' : 'Play'}${control ? ` ${controlLabel(time)}` : ''}`}</Button>
      </div>
      {sheet === 'person' && (
        <Sheet title="Play a person" onClose={() => setSheet(null)}>
          <p class="muted">Play there, then import the game here to review it.</p>
          <Button onClick={() => window.open('https://www.chess.com/play/online', '_blank', 'noopener')}>Open chess.com</Button>
          <Button onClick={() => window.open('https://lichess.org/', '_blank', 'noopener')}>Open Lichess</Button>
        </Sheet>
      )}
      {aidsOpen && (
        <AidsSheet aids={p.settings.aids} onClose={() => setAidsOpen(false)}
          onChange={(next) => void store.commit((tx) => { tx.profile.settings.aids = next; })} />
      )}
      {confirm && (
        <Sheet title="Abandon the current game?" onClose={() => setConfirm(false)}>
          <p class="muted">It is rated and under way, so it counts as a loss.</p>
          <Button variant="danger" onClick={() => { setConfirm(false); void abandonGame(store); begin(); }}>Take the loss and start</Button>
          <Button onClick={() => setConfirm(false)}>Keep the game</Button>
        </Sheet>
      )}
    </Page>
  );
}
