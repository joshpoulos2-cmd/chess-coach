import { useState } from 'preact/hooks';
import openings from '#openings';
import { go, store, useStore } from '../app';
import { BOT_LEVELS, nearestLevel } from '../core/bot';
import { START_FEN } from '../core/chess';
import { buildLine } from '../core/pgn';
import { newId } from '../core/record';
import { Button, List, Page, Row, Segmented } from '../ui/common';
import { Icon } from '../ui/icons';

export const coachOn = () => {
  const p = store.data.profile;
  return p.settings.coach ?? p.elo.play < 1200;
};

export function Play() {
  const s = useStore();
  const p = s.data.profile;
  const matched = nearestLevel(p.elo.play);
  const [elo, setElo] = useState(matched);
  const [colour, setColour] = useState<'white' | 'random' | 'black'>('random');
  const [start, setStart] = useState('');
  const [coach, setCoach] = useState(coachOn);
  const mine = openings.filter((o) => p.repertoire.includes(o.id));
  const current = s.data.current;

  const begin = () => {
    const [oid, li] = start.split('/');
    const opening = mine.find((o) => o.id === oid);
    const userColor = opening?.side ?? (colour === 'random' ? (Math.random() < 0.5 ? 'white' : 'black') : colour);
    const moves = opening ? buildLine(opening.lines[Number(li)]!.pgn).slice(0, 6).map((m) => m.uci) : [];
    void store.commit((tx) => {
      tx.profile.settings.coach = coach === (tx.profile.elo.play < 1200) ? null : coach;
      tx.current({ id: newId(), startedAt: Date.now(), userColor, botElo: elo, coach, rated: !opening, startFen: START_FEN, moves });
    });
    go('/game');
  };

  return (
    <Page title="Play">
      {current && (
        <section class="hero">
          <h2>Game in progress</h2>
          <p>You have {current.userColor} against {current.botElo}. {current.moves.length} half moves played.</p>
          <Button variant="primary" block onClick={() => go('/game')}>Resume game</Button>
        </section>
      )}
      <section class="panel">
        <div class="setting">
          <h2>Opponent: {elo}</h2>
          <p class="muted small">{elo === matched ? 'Matched to you' : elo > matched ? 'Stronger than you' : 'Easier than you'}</p>
          <input type="range" min={BOT_LEVELS[0]} max={BOT_LEVELS.at(-1)} step={100} value={elo} aria-label="Opponent Elo"
            onInput={(e) => setElo(Number(e.currentTarget.value))} />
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
      <Button variant={current ? 'secondary' : 'primary'} block onClick={begin}>{current ? 'Start a new game instead' : 'Play'}</Button>
      <List>
        <Row title="Review your own games" sub="Import from chess.com, Lichess or PGN" lead={<Icon name="import" />} onClick={() => go('/import')} />
      </List>
    </Page>
  );
}
