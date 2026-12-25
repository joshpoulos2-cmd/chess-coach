import { useEffect, useState } from 'preact/hooks';
import { back, go, store, useStore } from '../app';
import { CLASSICAL, controlLabel, parseControl, PRESETS } from '../core/clock';
import { cleanName, CODE_LENGTH, makeCode, NAME_LENGTH, newSession, readCode, type Person, type Setup } from '../core/friend';
import { headToHead, saveFriendGame, scoreText } from '../core/friendGames';
import { clearFriend, readFriend, writeFriend } from '../core/friendStore';
import { ratingOf } from '../core/rating';
import type { Color } from '../core/types';
import { Button, List, Page, Row, Segmented } from '../ui/common';
import '../styles/friend.css';

const TILES = [...PRESETS.flatMap((g) => g.items), CLASSICAL, 'none'];

/** The stored game, once anything finished has been saved and anything done with has been cleared. */
function pending() {
  const d = readFriend();
  if (!d) return null;
  void saveFriendGame(store, d);
  const spent = d.game?.end ? d.seen : d.role === 'guest' && !d.game;
  if (spent) clearFriend();
  return spent ? null : d;
}

export function Friend({ code: linked }: { code?: string }) {
  const s = useStore();
  const [waiting, setWaiting] = useState(pending);
  const [mode, setMode] = useState<'create' | 'join'>(linked ? 'join' : 'create');
  const [name, setName] = useState(s.data.profile.friendName ?? '');
  const [time, setTime] = useState(parseControl(s.data.profile.settings.time) ? s.data.profile.settings.time : '600+0');
  const [colour, setColour] = useState<Color | 'random'>('random');
  const [takebacks, setTakebacks] = useState<'yes' | 'no'>('yes');
  const [code, setCode] = useState((linked ?? '').toUpperCase().slice(0, CODE_LENGTH));
  const [wrong, setWrong] = useState(false);
  // A game already under way has to be finished first.
  const busy = !!waiting?.game && !waiting.game.end;
  const scores = headToHead(Object.values(s.data.games));

  // The link to the game you are already in just opens it.
  useEffect(() => { if (linked && waiting && readCode(linked) === waiting.code) go('/friend/play', true); }, []);

  const me = (): Person => {
    const typed = name.trim() ? cleanName(name) : '';
    void store.commit((tx) => { tx.profile.friendName = typed; });
    const p = s.data.profile;
    return { name: cleanName(typed), blitz: ratingOf(p, 'blitz').elo, rapid: ratingOf(p, 'rapid').elo };
  };

  const create = () => {
    const c = parseControl(time);
    const setup: Setup = {
      base: c?.base ?? 0, inc: c?.inc ?? 0, takebacks: takebacks === 'yes',
      hostColor: colour === 'random' ? (Math.random() < 0.5 ? 'white' : 'black') : colour,
    };
    writeFriend(newSession('host', makeCode(), me(), setup));
    go('/friend/play');
  };
  const join = () => {
    const read = readCode(code);
    if (!read) return setWrong(true);
    writeFriend(newSession('guest', read, me()));
    go('/friend/play');
  };

  return (
    <Page title="Play a friend" class="friend" back={() => back('/play')}>
      {waiting && (
        <section class="hero">
          <h2>{waiting.game?.end ? 'Result not delivered' : waiting.game ? `Game with ${waiting.them!.name}` : `Your code is ${waiting.code}`}</h2>
          <p>{waiting.game?.end ? `${waiting.them!.name} has not seen how it ended. Open it while they are on their game.`
            : waiting.game ? `${waiting.game.moves.length} half moves played. It carries on where you left it.`
              : 'The code works while the game screen is open.'}</p>
          <Button variant="primary" block onClick={() => go('/friend/play')}>Open</Button>
          {!busy && <Button block onClick={() => { clearFriend(); setWaiting(null); }}>{waiting.game ? 'Close it' : 'Cancel this code'}</Button>}
        </section>
      )}
      {!busy && (
        <>
          <Segmented label="Create or join" value={mode} onChange={setMode} options={[['create', 'Create a game'], ['join', 'Join with a code']]} />
          <label class="setting">
            <h3>Your name (your friend sees it)</h3>
            <input type="text" value={name} maxLength={NAME_LENGTH} placeholder="Friend" autocomplete="off"
              onInput={(e) => setName(e.currentTarget.value)} />
          </label>
          {mode === 'create' ? (
            <>
              <div class="setting">
                <h3>Clock</h3>
                <div class="times">
                  {[TILES.slice(0, 3), TILES.slice(3, 7), TILES.slice(7, 10), TILES.slice(10)].map((row) => (
                    <div class="tiles" key={row[0]}>
                      {row.map((k) => (
                        <button type="button" key={k} class={time === k ? 'on' : ''} aria-pressed={time === k} onClick={() => setTime(k)}>{controlLabel(k)}</button>
                      ))}
                    </div>
                  ))}
                </div>
              </div>
              <div class="setting">
                <h3>Your colour</h3>
                <Segmented label="Your colour" value={colour} onChange={setColour} options={[['white', 'White'], ['random', 'Random'], ['black', 'Black']]} />
              </div>
              <div class="setting">
                <h3>Takebacks</h3>
                <Segmented label="Takebacks" value={takebacks} onChange={setTakebacks} options={[['yes', 'Allowed'], ['no', 'Not allowed']]} />
              </div>
            </>
          ) : (
            <label class="setting">
              <h3>Code from your friend</h3>
              <input type="text" class="code-input" value={code} maxLength={CODE_LENGTH + 2} placeholder="Six characters"
                autocapitalize="characters" autocomplete="off" spellcheck={false}
                onInput={(e) => { setCode(e.currentTarget.value.toUpperCase()); setWrong(false); }} />
              {wrong && <p class="muted small" role="alert">A code has six letters and numbers, without 0, O, 1, I or L.</p>}
            </label>
          )}
        </>
      )}
      <p class="muted small">Friend games are unrated, so your Elo stays honest. You can review them afterwards.</p>
      <p class="muted small">The two phones connect directly, so each can see the other's internet address. A free public service (PeerJS) helps them find each other, and passes the game along, encrypted, when no direct line is possible. Only your name, rating and the game are sent.</p>
      {scores.length > 0 && (
        <List>{scores.map((r) => <Row key={r.name} title={`You and ${r.name}`} sub={scoreText(r)} />)}</List>
      )}
      {!busy && (
        <div class="play-go">
          <Button variant="primary" block onClick={mode === 'create' ? create : join}>{mode === 'create' ? 'Create game' : 'Join game'}</Button>
        </div>
      )}
    </Page>
  );
}
