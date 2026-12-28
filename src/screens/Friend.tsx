import { useEffect, useState } from 'preact/hooks';
import { back, go, store, useStore } from '../app';
import { setTakebacks, takebacksOf } from '../core/aids';
import { replay, START_FEN } from '../core/chess';
import { parseControl } from '../core/clock';
import { cleanName, CLOCK_RULE, CODE_LENGTH, makeCode, myColor, NAME_LENGTH, newSession, cleanSecret, readCode, readSecret, type Person, type Setup } from '../core/friend';
import { headToHead, saveFriendGame, scoreText } from '../core/friendGames';
import { clearFriend, readFriend, writeFriend } from '../core/friendStore';
import { ratingOf } from '../core/rating';
import type { Color } from '../core/types';
import { Button, List, Page, Row, Segmented, Sheet } from '../ui/common';
import { MiniBoard } from '../ui/MiniBoard';
import { ColourPick, TimeButton } from '../ui/setup';
import '../styles/friend.css';
import '../styles/library.css';

/** The stored game, once anything finished has been saved and anything done with has been cleared. */
function pending() {
  const d = readFriend();
  if (!d) return null;
  void saveFriendGame(store, d);
  const spent = d.game?.end ? d.seen : d.role === 'guest' && !d.game;
  if (spent) clearFriend();
  return spent ? null : d;
}

export function Friend({ code: linked, secret: linkedSecret }: { code?: string; secret?: string }) {
  const s = useStore();
  const [waiting, setWaiting] = useState(pending);
  const [mode, setMode] = useState<'create' | 'join'>(linked ? 'join' : 'create');
  const [name, setName] = useState(s.data.profile.friendName ?? '');
  const [time, setTime] = useState(parseControl(s.data.profile.settings.time) ? s.data.profile.settings.time : '600+0');
  const [colour, setColour] = useState<Color | 'random'>('random');
  const takebacks = takebacksOf(s.data.profile.settings).friends ? 'yes' : 'no';
  const [code, setCode] = useState((linked ?? '').toUpperCase().slice(0, CODE_LENGTH));
  /** From a followed or pasted link, and only good with its own code. */
  const [invite, setInvite] = useState({ code, secret: cleanSecret(linkedSecret?.toUpperCase()) });
  const [wrong, setWrong] = useState(false);
  const [how, setHow] = useState(false);
  // A game already under way has to be finished first.
  const busy = !!waiting?.game && !waiting.game.end;
  // Arrived by a friend's link: only the name is left to do.
  const invited = !!linked && !!readCode(linked) && !busy;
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
    void store.commit((tx) => { tx.profile.settings.lastPlay = 'friend'; });
    writeFriend(newSession('host', makeCode(), me(), setup));
    go('/friend/play');
  };
  const join = () => {
    const read = readCode(code);
    if (!read) return setWrong(true);
    void store.commit((tx) => { tx.profile.settings.lastPlay = 'friend'; });
    writeFriend(newSession('guest', read, me(), null, invite.code === read ? invite.secret : undefined));
    go('/friend/play');
  };

  return (
    <Page title="Play a friend" class="lobby friend" back={() => back('/play')}>
      <div class="lobby-scroll">
        {waiting && (
          <section class="hero">
            {waiting.game && !waiting.game.end && (
              <div class="preview"><MiniBoard fen={`${replay(START_FEN, waiting.game.moves).fens.at(-1)!.split(' ')[0]} ${myColor(waiting) === 'white' ? 'w' : 'b'}`} /></div>
            )}
            <h2>{waiting.game?.end ? 'Result not delivered' : waiting.game ? `Game with ${waiting.them!.name}` : `Your code is ${waiting.code}`}</h2>
            <p>{waiting.game?.end ? `${waiting.them!.name} has not seen how it ended. Open it while they are on their game.`
              : waiting.game ? `${waiting.game.moves.length} half moves played. It carries on where you left it.`
                : 'The code works while the game screen is open.'}</p>
            <Button variant="primary" block onClick={() => go('/friend/play')}>Open</Button>
            {/* A game nobody moved in, or a new invitation, must not be stuck behind the old one. */}
            {(!busy || !waiting.game!.moves.length || (linked && readCode(linked) !== waiting.code)) && <Button block onClick={() => { clearFriend(); setWaiting(null); }}>{waiting.game ? 'Close it' : 'Cancel this code'}</Button>}
          </section>
        )}
        {invited && (
          <section class="hero">
            <h2>You are invited to a game of chess</h2>
            <p>Type your name, then tap Join game. There is nothing to install or sign up for.</p>
          </section>
        )}
        {!busy && (
          <>
            {!invited && <Segmented label="Create or join" value={mode} onChange={setMode} options={[['create', 'Create a game'], ['join', 'Join with a code']]} />}
            <label class="setting">
              <h3>Your name (your friend sees it)</h3>
              <input type="text" value={name} maxLength={NAME_LENGTH} placeholder="Friend" autocomplete="off"
                onInput={(e) => setName(e.currentTarget.value)} />
            </label>
            {mode === 'create' ? (
              <div class="setting">
                <h3>Takebacks</h3>
                <Segmented label="Takebacks" value={takebacks}
                  onChange={(v) => void store.commit((tx) => setTakebacks(tx.profile.settings, 'friends', v === 'yes'))} options={[['yes', 'Allowed'], ['no', 'Not allowed']]} />
              </div>
            ) : !invited && (
              <label class="setting">
                <h3>Code from your friend</h3>
                <input type="text" class="code-input" value={code} placeholder="Six characters"
                  autocapitalize="characters" autocomplete="off" spellcheck={false}
                  onInput={(e) => {
                    const v = e.currentTarget.value;
                    const pasted = v.includes('/') ? readCode(v) : null;
                    if (pasted) setInvite({ code: pasted, secret: readSecret(v) });
                    setCode((pasted ?? v).toUpperCase());
                    setWrong(false);
                  }} />
                {wrong && <p class="muted small" role="alert">A code has six letters and numbers, without 0, O, 1, I or L.</p>}
              </label>
            )}
          </>
        )}
        <p class="muted small">Friend games do not change your Elo.</p>
        <Button variant="ghost" onClick={() => setHow(true)}>How it works</Button>
        {scores.length > 0 && (
          <List>{scores.map((r) => <Row key={r.name} title={`You and ${r.name}`} sub={scoreText(r)} />)}</List>
        )}
      </div>
      {!busy && (
        <div class="lobby-dock">
          {mode === 'create' && (
            <div class="dock-row">
              <ColourPick value={colour} onChange={setColour} />
              <TimeButton value={time} onPick={setTime} custom={false} />
            </div>
          )}
          <Button variant="primary" block onClick={mode === 'create' ? create : join}>{mode === 'create' ? 'Create game' : 'Join game'}</Button>
        </div>
      )}
      {how && (
        <Sheet title="How it works" onClose={() => setHow(false)}>
          <p>You can review friend games afterwards.</p>
          <p>{CLOCK_RULE}</p>
          <p>Wi-Fi and mobile data should both work. A school or work network may block it.</p>
          <h3>What the other phone can see</h3>
          <p>The two phones connect directly where they can, so each can see the other's internet address. A free public service (PeerJS) helps them find each other. Where they cannot, the game goes through a free public relay (HiveMQ or Mosquitto), which sees internet addresses but only encrypted messages. Only your name, rating and the game are sent.</p>
        </Sheet>
      )}
    </Page>
  );
}
