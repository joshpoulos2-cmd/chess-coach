import { useAwake } from '../ui/useAwake';
import { useEffect, useMemo, useRef, useState } from 'preact/hooks';
import { back, go, store, useStore } from '../app';
import { replay, START_FEN } from '../core/chess';
import { category, controlLabel, formatClock } from '../core/clock';
import { loadEco, openingName } from '../core/eco';
import { colorAt, FriendSession, gameId, myColor, other, PHRASES, type End, type SessionData } from '../core/friend';
import { headToHead, saveFriendGame, scoreText } from '../core/friendGames';
import { openLink, type Link, type Problem } from '../core/friendLink';
import { clearFriend, readFriend, writeFriend } from '../core/friendStore';
import { qrMatrix, qrPath } from '../core/qr';
import { moveSound, play } from '../core/sound';
import type { Color } from '../core/types';
import { Board } from '../ui/Board';
import { Button, Feedback, Page, Sheet } from '../ui/common';
import { BarButton, Bubble, GameBar, GameFrame, Status, Strip, useOpening } from '../ui/GameFrame';
import { GameOptions } from '../ui/GameOptions';
import { GameOver } from '../ui/GameOver';
import { captures } from '../ui/PlayerRow';
import { ConfirmBar } from '../ui/ConfirmBar';
import { useConfirm } from '../ui/useConfirm';
import { dropReview } from '../ui/reviewJob';
import '../styles/friend.css';

const PROBLEMS: Record<Exclude<Problem, null>, [string, string]> = {
  broker: ['Cannot reach the connection service', 'The free service that introduces the two phones did not answer, so the relay is being tried. Check your internet. If nothing happens, try later, or play on one phone.'],
  'no-game': ['No game with that code', 'Check the six characters. If they are right, ask your friend to open their game. A code stops working once that game is closed.'],
  'not-there': ['Your friend is not there', 'The code is right, but their phone does not answer. Ask them to open Chess Coach on their game.'],
  network: ['Cannot connect the two phones', 'Neither a direct line nor the relay has got through. Ask your friend to update the app and keep their game open. A VPN or a school or work network can block both: try another network.'],
};

const REFUSED: Record<NonNullable<SessionData['refused']>, [string, string]> = {
  full: ['That game is taken', 'Someone has already joined with this code. Ask your friend for a new one.'],
  'old-me': ['Update the app', 'Your friend has a newer version. Close Chess Coach, open it again and take the update.'],
  'old-them': ['Your friend needs to update the app', 'Ask them to close Chess Coach, open it again and take the update.'],
};

/** How the game ended, as it reads under "You won". */
function howItEnded(end: End, me: Color, name: string): string {
  const won = end.result === (me === 'white' ? '1-0' : '0-1');
  return {
    mate: 'by checkmate', stalemate: 'by stalemate', repetition: 'by threefold repetition', material: 'not enough material to mate',
    fifty: 'by the fifty move rule', agreed: 'by agreement', resign: 'by resignation',
    flag: end.result === '1/2-1/2' ? 'time ran out, but there is not enough material to mate' : 'on time',
    claim: won ? `${name} did not come back` : 'you were away too long', unfinished: 'saved without a result',
  }[end.reason];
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
  const link = `${location.origin}${location.pathname}#/friend/${d.code}${d.secret ? `/${d.secret}` : ''}`;
  const qr = useMemo(() => (host ? qrPath(qrMatrix(link)) : null), [link]);
  const share = async () => {
    const text = `Play chess with me. Tap ${link} then type your name and tap Join game. If you already have Chess Coach, you can open Play, Play a friend, and enter ${d.code}.`;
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
        <h2 class="friend-status">{host ? 'Your friend can scan this' : 'Code'}</h2>
        {qr && (
          <svg class="friend-qr" viewBox={`0 0 ${qr.size} ${qr.size}`} shape-rendering="crispEdges" role="img" aria-label="QR code of the invitation link">
            <rect width={qr.size} height={qr.size} fill="#fff" />
            <path d={qr.path} fill="#000" />
          </svg>
        )}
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
  const [sheet, setSheet] = useState<'options' | 'say' | 'resign' | null>(null);
  const [flipped, setFlipped] = useState(false);
  const [card, setCard] = useState(true);
  // A move the session would not take must not stay on the board.
  const [refused, setRefused] = useState(0);
  useAwake(!end);
  const { games, profile } = useStore().data;
  const sound = profile.settings.sound;
  const at = view === null ? ply : Math.min(view, ply);
  const look = (n: number) => setView(n >= ply ? null : Math.max(0, n));

  // A sound for each move and for the end, from either side.
  const heard = useRef({ n: game.n, ply, ended: !!end });
  useEffect(() => {
    const was = heard.current;
    heard.current = { n: game.n, ply, ended: !!end };
    if (was.n !== game.n) { setCard(true); dropReview(); return setView(null); }
    if (ply > was.ply) play(moveSound(sans[ply - 1]!));
    if (ply !== was.ply) setView(null);
    if (end && !was.ended) {
      setSheet(null);
      play(end.result === (me === 'white' ? '1-0' : '0-1') ? 'success' : end.result === '*' || end.result === '1/2-1/2' ? 'end' : 'fail');
    }
  }, [game.n, ply, !!end]);
  // The review carries on only if its own screen is what comes next.
  useEffect(() => () => { if (!location.hash.startsWith('#/analysis/')) dropReview(); }, []);

  // Ten seconds left: one tick.
  const low = !!game.clock && !end && turn === me && session.left(me) <= 10_000 && game.clock.base > 10_000;
  useEffect(() => { if (low) play('tick'); }, [low]);

  // The latest phrase from either side, for a few seconds.
  const theirSay = d.theirs.say;
  const mySay = d.mine.say;
  const said = useRef({ theirs: theirSay?.k ?? 0, mine: mySay?.k ?? 0, text: '', own: false, until: 0 });
  if (theirSay && theirSay.k !== said.current.theirs) Object.assign(said.current, { theirs: theirSay.k, text: PHRASES[theirSay.i], own: false, until: Date.now() + 6000 });
  if (mySay && mySay.k !== said.current.mine) Object.assign(said.current, { mine: mySay.k, text: PHRASES[mySay.i], own: true, until: Date.now() + 4000 });
  const phrase = Date.now() < said.current.until ? said.current : null;

  const claimable = session.claimable() && navigator.onLine;
  const offered = session.drawOffered() ? 'draw' : session.takebackOffered() ? 'takeback' : null;
  const answer = (yes: boolean) => (offered === 'draw' ? session.answerDraw(yes) : session.answerTakeback(yes));
  const score = end ? headToHead(Object.values(games)).find((r) => r.name === name) : undefined;
  const rematchNote = session.rematchOffered() ? `${name} wants a rematch.` : session.rematchPending() ? 'Rematch asked.' : '';
  const openingHere = useOpening(fens.slice(0, at + 1));
  const title = !end ? '' : end.result === '*' ? 'Game stopped' : end.result === '1/2-1/2' ? 'Draw'
    : end.result === (me === 'white' ? '1-0' : '0-1') ? 'You won' : 'You lost';

  const bubble = phrase && (phrase.own ? <Status title={`You: ${phrase.text}`} /> : <Bubble who={name}>{phrase.text}</Bubble>);
  const showResult = <Button onClick={() => setCard(true)}>Result</Button>;
  const message = () => {
    if (end) {
      return bubble || <Bubble who={name} title={`${title} ${howItEnded(end, me, name)}`} action={showResult}>
        {rematchNote || (score ? `You and ${name}: ${scoreText(score)}.` : 'Unrated game.')}
      </Bubble>;
    }
    if (d.conflict) return <Status title="The two phones disagree" text="Use their copy of the moves, or stop without a result." />;
    if (!up) {
      const trouble = !navigator.onLine ? 'You are offline. ' : problem === 'network' ? 'Try another network. ' : problem === 'broker' ? `${PROBLEMS[problem][0]}. ` : '';
      return (
        <div class="gf-offer plain">
          <Status title={trouble ? 'Connection lost' : 'Waiting for your friend'}
            text={`${trouble}${claimable ? 'They have been gone for five minutes.' : turn === me ? 'You can still move. It is sent when the line is back.' : 'Waiting for them to come back.'}`} />
          {!claimable && problem && <Button onClick={retry}>Try again</Button>}
        </div>
      );
    }
    if (offered) {
      return (
        <div class="gf-offer" role="alert">
          <p>{offered === 'draw' ? `${name} offers a draw` : `${name} asks to take back`}</p>
          <Button onClick={() => answer(false)}>Decline</Button>
          <Button variant="primary" onClick={() => answer(true)}>Accept</Button>
        </div>
      );
    }
    return <>
      {bubble}
      <Status title={turn === me ? (chess.inCheck() ? 'You are in check' : 'Your move') : `${name} to move`}
        text={session.drawPending() ? 'Draw offered.' : session.takebackPending() ? 'Takeback asked.'
          : ply < 2 && game.clock ? 'Clocks start after both first moves.' : bubble ? '' : openingHere} />
    </>;
  };

  const done = () => { dropReview(); if (d.seen) clearFriend(); go('/play', true); };
  const rematch = () => session.rematch();
  const rematchOff = !up || session.rematchPending();
  const review = () => go(`/analysis/${gameId(d)}`);

  const options = <BarButton icon="menu" label="Options" onClick={() => setSheet('options')} />;
  const chat = <BarButton icon="chat" label="Chat" disabled={!up} onClick={() => setSheet('say')} />;
  const steps = <>
    <BarButton icon="back" label="Back" name="Previous move" disabled={at === 0} onClick={() => look(at - 1)} />
    <BarButton icon="next" label="Forward" name="Next move" disabled={at === ply} onClick={() => look(at + 1)} />
  </>;
  const bar = end ? <>
    <BarButton icon="search" label="Review" accent disabled={!ply} onClick={review} />
    <BarButton icon="refresh" label={session.rematchOffered() ? 'Accept' : 'Rematch'} disabled={rematchOff} onClick={rematch} />
    {chat}
    {steps}
  </> : d.conflict ? <>
    {options}
    <BarButton icon="close" label="Stop game" onClick={() => session.saveUnfinished()} />
    <BarButton icon="check" label="Use theirs" accent onClick={() => session.adopt()} />
  </> : !up && claimable ? <>
    {options}
    <BarButton icon="close" label="Save unfinished" onClick={() => session.saveUnfinished()} />
    {ply >= 2 && <BarButton icon="flag" label="Claim the win" accent onClick={() => session.claim()} />}
    {steps}
  </> : <>
    {options}
    {chat}
    {d.setup!.takebacks && <BarButton icon="undo" label="Takeback" name="Ask to take back"
      disabled={!up || !session.canAskTakeback()} onClick={() => session.askTakeback()} />}
    {steps}
  </>;

  const canMove = !end && !d.conflict && at === ply;
  const held = useConfirm(fens[ply]!, canMove && turn === me, (u) => { if (!session.move(u)) setRefused((n) => n + 1); });
  const orientation: Color = flipped ? other(me) : me;
  const top: Color = other(orientation);
  const material = captures(START_FEN, game.moves.slice(0, at));
  const kind = category(d.setup!.base ? { base: d.setup!.base, inc: d.setup!.inc } : null);
  const fast = kind === 'blitz' || kind === 'bullet';
  const row = (side: Color) => (
    <GameBar who={side === me ? 'you' : name} name={side === me ? 'You' : name} rating={side === me ? (fast ? d.me.blitz : d.me.rapid) : fast ? d.them!.blitz : d.them!.rapid}
      color={side} taken={material.taken[side]} lead={material.lead[side]} online={side === me ? undefined : up}
      ms={game.clock ? session.left(side) : undefined} active={session.running() && turn === side} />
  );
  const last = at ? game.moves[at - 1]! : null;
  const lead = captures(START_FEN, game.moves).lead[me];
  return (
    <>
      <GameFrame talk
        title={name} sub="Unrated game" onBack={() => back('/friend')}
        right={<Button variant="ghost" icon={sound ? 'speaker' : 'mute'} label={sound ? 'Turn sound off' : 'Turn sound on'}
          onClick={() => void store.commit((tx) => { tx.profile.settings.sound = !sound; })} />}
        strip={<Strip startFen={START_FEN} sans={sans} at={at} onPick={look} opening={openingHere} />}
        top={row(top)}
        board={<Board game key={`${game.n}-${refused}`} fen={held.preview ?? fens[at]!} orientation={orientation}
          lastMove={held.uci ? [held.uci.slice(0, 2), held.uci.slice(2, 4)] : last ? [last.slice(0, 2), last.slice(2, 4)] : null}
          movable={canMove && !held.uci ? me : false} premove={at === ply && !held.uci} onMove={held.onMove} />}
        bottom={row(other(top))}
        message={message()}
        bar={held.uci ? <ConfirmBar onConfirm={held.confirm} onUndo={held.undo} /> : bar}
        over={end && card && (
          <GameOver game={games[gameId(d)]} onClose={() => setCard(false)}
            over={{
              result: end.result, me, how: howItEnded(end, me, name), rating: null,
              facts: [['Moves', String(Math.ceil(ply / 2))], ['Material', lead > 0 ? `+${lead}` : lead < 0 ? `${lead}` : 'Level'],
                game.clock ? ['Time left', formatClock(session.left(me))] : ['Pieces taken', String(captures(START_FEN, game.moves).taken[me].length)]],
              note: rematchNote || (score ? `You and ${name}: ${scoreText(score)}.` : undefined),
            }}
            me={{ who: 'you', name: 'You' }} them={{ who: name, name }}
            onReview={review} onRematch={rematch} rematchOff={rematchOff}
            rematch={session.rematchOffered() ? 'Accept rematch' : 'Rematch'} onNew={done} />
        )}
      />
      {sheet === 'say' && (
        <Sheet title="Say something" onClose={() => setSheet(null)}>
          <div class="phrases">
            {PHRASES.map((p, i) => <Button key={p} onClick={() => { session.say(i); setSheet(null); }}>{p}</Button>)}
          </div>
        </Sheet>
      )}
      {sheet === 'options' && (
        <GameOptions onClose={() => setSheet(null)} onFlip={() => setFlipped(!flipped)} defaults={!game.clock && !end}
          draw={end ? undefined : { off: !up || !session.canOfferDraw(), go: () => session.offerDraw() }}
          end={end ? undefined : { label: 'Resign', go: () => setSheet('resign') }}
          onNew={end ? done : undefined} />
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
