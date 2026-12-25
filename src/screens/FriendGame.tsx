import { useEffect, useRef, useState } from 'preact/hooks';
import { back, go, store } from '../app';
import { replay, START_FEN } from '../core/chess';
import { category, controlLabel } from '../core/clock';
import { loadEco, openingName } from '../core/eco';
import { colorAt, FriendSession, gameId, myColor, other, PHRASES, type End, type SessionData } from '../core/friend';
import { headToHead, saveFriendGame, scoreText } from '../core/friendGames';
import { openLink, type Link, type Problem } from '../core/friendLink';
import { clearFriend, readFriend, writeFriend } from '../core/friendStore';
import { play } from '../core/sound';
import type { Color } from '../core/types';
import { Board } from '../ui/Board';
import { BoardScreen, Button, Feedback, Page, Sheet } from '../ui/common';
import { MoveStrip } from '../ui/MoveStrip';
import { captures, PlayerRow } from '../ui/PlayerRow';
import '../styles/friend.css';

const PROBLEMS: Record<Exclude<Problem, null>, [string, string]> = {
  broker: ['Cannot reach the connection service', 'The free service that introduces the two phones did not answer. Check your internet, then try again.'],
  'no-game': ['No game with that code', 'Check the six characters. If they are right, ask your friend to open their game.'],
  'not-there': ['Your friend is not there', 'The code is right, but their phone does not answer. Ask them to open Chess Coach on their game.'],
  network: ['The network blocked the line', 'The phones found each other but could not connect. Try other Wi-Fi or mobile data.'],
};

const REFUSED: Record<NonNullable<SessionData['refused']>, [string, string]> = {
  full: ['That game is taken', 'Someone has already joined with this code. Ask your friend for a new one.'],
  'old-me': ['Update the app', 'Your friend has a newer version. Close Chess Coach, open it again and take the update.'],
  'old-them': ['Your friend needs to update the app', 'Ask them to close Chess Coach, open it again and take the update.'],
};

function endText(end: End, me: Color, name: string): { title: string; text: string; tone: 'good' | 'bad' | 'info' } {
  const won = end.result === (me === 'white' ? '1-0' : '0-1');
  const drawn = end.result === '1/2-1/2';
  const loser = won ? name : 'You';
  const text = {
    mate: 'Checkmate.', stalemate: 'Stalemate.', repetition: 'Threefold repetition.', material: 'Not enough material to mate.',
    fifty: 'Fifty move rule.', agreed: 'Draw agreed.', resign: `${loser} resigned.`,
    flag: drawn ? 'Time ran out, but there is not enough material to mate.' : `${loser} ran out of time.`,
    claim: won ? `${name} did not come back.` : 'You were away too long.', unfinished: 'Saved without a result.',
  }[end.reason];
  if (end.result === '*') return { title: 'Game stopped', text, tone: 'info' };
  return { title: drawn ? 'Draw' : won ? 'You won' : 'You lost', text, tone: drawn ? 'info' : won ? 'good' : 'bad' };
}

/** One session and its line, for as long as this screen is open. */
function useFriend() {
  const [, redraw] = useState(0);
  const [problem, setProblem] = useState<Problem>(null);
  const ref = useRef<{ session: FriendSession; link: Link | null } | null | undefined>(undefined);
  if (ref.current === undefined) {
    const data = readFriend();
    // Either app may have been updated since it was turned away, so ask again.
    if (data) data.refused = null;
    ref.current = data && {
      link: null,
      session: new FriendSession(data, { send: () => {}, close: () => {} }, () => {
        const d = ref.current?.session.data;
        if (!d) return;
        writeFriend(d);
        void saveOnce(d);
        redraw((n) => n + 1);
      }),
    };
  }
  useEffect(() => {
    const f = ref.current;
    if (!f) return;
    if (import.meta.env.DEV) Object.assign(window, { __friend: f.session });
    void saveOnce(f.session.data);
    f.link = openLink(f.session, setProblem);
    // The waiting time and the offline state change with no message to say so.
    const t = setInterval(() => redraw((n) => n + 1), 1000);
    return () => { clearInterval(t); f.link?.close(); };
  }, []);
  return { session: ref.current?.session ?? null, problem, retry: () => ref.current?.link?.retry() };
}

async function saveOnce(d: SessionData) {
  const saved = saveFriendGame(store, d);
  if (!saved) return;
  const id = gameId(d);
  const name = openingName(await loadEco(), replay(START_FEN, d.game!.moves).fens);
  const game = store.data.games[id];
  if (name && game) await store.commit((tx) => tx.game({ ...game, opening: name }));
}

export function FriendGame() {
  const { session, problem, retry } = useFriend();
  useEffect(() => { if (!session) go('/friend', true); }, []);
  if (!session) return null;
  const d = session.data;
  if (d.game && !d.refused) return <Table session={session} problem={problem} retry={retry} />;
  return <Lobby session={session} problem={problem} retry={retry} />;
}

interface Props { session: FriendSession; problem: Problem; retry: () => void }

/** Before the two phones have met. */
function Lobby({ session, problem, retry }: Props) {
  const d = session.data;
  const [copied, setCopied] = useState('');
  const host = d.role === 'host';
  const leave = () => back('/friend');
  const drop = () => { clearFriend(); go('/friend', true); };
  const share = async () => {
    const link = `${location.origin}${location.pathname}#/friend/${d.code}`;
    const text = `Play chess with me. Open Chess Coach, then Play, then Play a friend, and enter ${d.code}. Or open ${link}`;
    try {
      if (navigator.share) await navigator.share({ text });
      else { await navigator.clipboard.writeText(text); setCopied('Copied. Paste it in a message to your friend.'); }
    } catch (e) {
      if ((e as Error).name !== 'AbortError') setCopied('Could not share. Read the code out to your friend.');
    }
  };
  const shown = d.refused ? REFUSED[d.refused] : !navigator.onLine ? ['You are offline', 'Playing a friend needs the internet.']
    : problem ? PROBLEMS[problem] : null;
  const setup = d.setup;

  return (
    <Page title={host ? 'Your game' : 'Joining'} class="friend" back={leave}>
      <section class="hero">
        <h2 class="friend-status">{host ? 'Send this code to your friend' : 'Code'}</h2>
        <p class="friend-code">{d.code}</p>
        {host && setup && (
          <p class="friend-status">{controlLabel(setup.base ? `${setup.base}+${setup.inc}` : 'none')}, you play {setup.hostColor === 'white' ? 'White' : 'Black'}, takebacks {setup.takebacks ? 'allowed' : 'off'}.</p>
        )}
        {host && <Button variant="primary" icon="share" onClick={() => void share()}>Share</Button>}
        {copied && <p class="friend-status" role="status">{copied}</p>}
      </section>
      <div class="friend-status" aria-live="polite">
        {shown ? <Feedback tone="warn" title={shown[0]!}>{shown[1]}</Feedback>
          : <Feedback title={host ? 'Waiting for your friend' : 'Looking for your friend'}>
            {host ? 'Keep this screen open. If you leave to send the code, come straight back.' : 'This takes a few seconds.'}
          </Feedback>}
      </div>
      {!d.refused && problem && <Button onClick={retry}>Try again</Button>}
      {!d.game && <Button onClick={drop}>{host ? 'Cancel this game' : 'Change the code'}</Button>}
    </Page>
  );
}

function Table({ session, problem, retry }: Props) {
  const d = session.data;
  const game = d.game!;
  const name = d.them!.name;
  const me = myColor(d);
  const { chess, fens, sans } = replay(START_FEN, game.moves);
  const ply = game.moves.length;
  const turn = colorAt(ply);
  const up = session.up();
  const end = game.end;
  const [view, setView] = useState<number | null>(null);
  const [sheet, setSheet] = useState<'menu' | 'say' | 'resign' | null>(null);
  const [flipped, setFlipped] = useState(false);
  const at = view === null ? ply : Math.min(view, ply);
  const look = (n: number) => setView(n >= ply ? null : Math.max(0, n));

  // A sound for each move and for the end, from either side.
  const heard = useRef({ n: game.n, ply, ended: !!end });
  useEffect(() => {
    const was = heard.current;
    heard.current = { n: game.n, ply, ended: !!end };
    if (was.n !== game.n) return setView(null);
    if (ply > was.ply) play(chess.history({ verbose: true }).at(-1)?.captured ? 'capture' : 'move');
    if (ply !== was.ply) setView(null);
    if (end && !was.ended) play(end.result === (me === 'white' ? '1-0' : '0-1') ? 'success' : end.result === '*' ? 'move' : 'fail');
  }, [game.n, ply, !!end]);

  // Ten seconds left: one tick.
  const low = !!game.clock && !end && turn === me && session.left(me) <= 10_000 && game.clock.base > 10_000;
  useEffect(() => { if (low) play('tick'); }, [low]);

  // The latest phrase from either side, for a few seconds.
  const theirSay = d.theirs.say;
  const mySay = d.mine.say;
  const said = useRef({ theirs: theirSay?.k ?? 0, mine: mySay?.k ?? 0, text: '', until: 0 });
  if (theirSay && theirSay.k !== said.current.theirs) Object.assign(said.current, { theirs: theirSay.k, text: `${name}: ${PHRASES[theirSay.i]}`, until: Date.now() + 6000 });
  if (mySay && mySay.k !== said.current.mine) Object.assign(said.current, { mine: mySay.k, text: `You: ${PHRASES[mySay.i]}`, until: Date.now() + 4000 });
  const phrase = Date.now() < said.current.until ? said.current.text : '';

  const claimable = session.claimable() && navigator.onLine;
  const offered = session.drawOffered() ? 'draw' : session.takebackOffered() ? 'takeback' : null;
  const answer = (yes: boolean) => (offered === 'draw' ? session.answerDraw(yes) : session.answerTakeback(yes));

  let status;
  if (end) {
    const t = endText(end, me, name);
    const score = headToHead(Object.values(store.data.games)).find((r) => r.name === name);
    status = (
      <Feedback tone={t.tone} title={phrase || t.title}>
        {t.text} {session.rematchOffered() ? `${name} wants a rematch.` : session.rematchPending() ? 'Rematch asked.' : score ? `You and ${name}: ${scoreText(score)}.` : 'Unrated game.'}
      </Feedback>
    );
  } else if (d.conflict) {
    status = <Feedback tone="warn" title="The two phones disagree">Their copy of the game has different moves. Use theirs, or stop without a result.</Feedback>;
  } else if (!up) {
    const trouble = !navigator.onLine ? 'You are offline.' : problem === 'network' || problem === 'broker' ? `${PROBLEMS[problem][0]}.` : '';
    status = (
      <Feedback tone="warn" title={trouble ? 'Connection lost' : 'Waiting for your friend to come back'}>
        {trouble} {game.clock ? 'Both clocks are stopped. ' : ''}{claimable ? 'They have been gone for five minutes.' : ''}
      </Feedback>
    );
  } else if (offered) {
    status = <Feedback title={offered === 'draw' ? `${name} offers a draw` : `${name} asks to take back`}>{offered === 'draw' ? '' : 'Their last move would be undone.'}</Feedback>;
  } else {
    status = (
      <Feedback title={phrase || (turn === me ? (chess.inCheck() ? 'You are in check' : 'Your move') : `${name} to move`)}>
        {session.drawPending() ? 'Draw offered.' : session.takebackPending() ? 'Takeback asked.'
          : ply < 2 && game.clock ? 'Clocks start after both first moves.' : ''}
      </Feedback>
    );
  }

  const done = () => { if (d.seen) clearFriend(); go('/play', true); };
  const actions = end ? <>
    <Button onClick={() => go(`/analysis/${gameId(d)}`)} disabled={!ply}>Review</Button>
    <Button onClick={() => session.rematch()} disabled={!up || session.rematchPending()}>{session.rematchOffered() ? 'Accept' : 'Rematch'}</Button>
    <Button icon="chat" label="Say something" onClick={() => setSheet('say')} disabled={!up} />
    <Button variant="primary" onClick={done}>Done</Button>
  </> : d.conflict ? <>
    <Button onClick={() => session.saveUnfinished()}>Stop the game</Button>
    <Button variant="primary" onClick={() => session.adopt()}>Use theirs</Button>
  </> : !up && claimable ? <>
    <Button onClick={() => session.saveUnfinished()}>Save unfinished</Button>
    {ply >= 2 && <Button variant="primary" onClick={() => session.claim()}>Claim the win</Button>}
  </> : offered ? <>
    <Button onClick={() => answer(false)}>Decline</Button>
    <Button variant="primary" onClick={() => answer(true)}>Accept</Button>
  </> : <>
    <Button icon="chat" label="Say something" onClick={() => setSheet('say')} disabled={!up} />
    <Button icon="back" label="Previous move" disabled={at === 0} onClick={() => look(at - 1)} />
    <Button icon="next" label="Next move" disabled={at === ply} onClick={() => look(at + 1)} />
    {d.setup!.takebacks && <Button icon="undo" label="Ask to take back" disabled={!up || !session.canAskTakeback()} onClick={() => session.askTakeback()} />}
    {!up && problem && <Button icon="refresh" label="Try again" onClick={retry} />}
    <Button icon="menu" label="Game menu" onClick={() => setSheet('menu')} />
  </>;

  const canMove = !end && up && !d.conflict && at === ply;
  const orientation: Color = flipped ? other(me) : me;
  const top: Color = other(orientation);
  const material = captures(START_FEN, game.moves.slice(0, at));
  const kind = category(d.setup!.base ? { base: d.setup!.base, inc: d.setup!.inc } : null);
  const rating = kind === 'blitz' || kind === 'bullet' ? `Blitz ${d.them!.blitz}` : `Rapid ${d.them!.rapid}`;
  const row = (side: Color) => (
    <PlayerRow name={side === me ? 'You' : name} color={side} taken={material.taken[side]} lead={material.lead[side]}
      ms={game.clock ? session.left(side) : undefined} active={session.running() && turn === side} />
  );
  const last = at ? game.moves[at - 1]! : null;
  return (
    <>
      <BoardScreen
        title={name} sub={`${rating}. Unrated game`} onBack={() => back('/friend')}
        above={row(top)}
        board={<Board key={game.n} fen={fens[at]!} orientation={orientation} lastMove={last ? [last.slice(0, 2), last.slice(2, 4)] : null}
          movable={canMove ? me : false} premove={at === ply} onMove={(u) => session.move(u)} />}
        below={row(other(top))}
        panel={<>{sans.length > 0 && <MoveStrip startFen={START_FEN} sans={sans} at={at} onPick={look} />}{status}</>}
        actions={actions}
      />
      {sheet === 'say' && (
        <Sheet title="Say something" onClose={() => setSheet(null)}>
          <div class="phrases">
            {PHRASES.map((p, i) => <Button key={p} onClick={() => { session.say(i); setSheet(null); }}>{p}</Button>)}
          </div>
        </Sheet>
      )}
      {sheet === 'menu' && (
        <Sheet title="Game" onClose={() => setSheet(null)}>
          <Button onClick={() => { setFlipped(!flipped); setSheet(null); }}>Flip board</Button>
          <Button disabled={!up || !session.canOfferDraw()} onClick={() => { session.offerDraw(); setSheet(null); }}>Offer draw</Button>
          <Button variant="danger" onClick={() => setSheet('resign')}>Resign</Button>
        </Sheet>
      )}
      {sheet === 'resign' && !end && (
        <Sheet title="Resign this game?" onClose={() => setSheet(null)}>
          <p class="muted">{name} wins. Your Elo does not change.</p>
          <Button variant="danger" onClick={() => { setSheet(null); session.resign(); }}>Resign</Button>
          <Button onClick={() => setSheet(null)}>Keep playing</Button>
        </Sheet>
      )}
    </>
  );
}
