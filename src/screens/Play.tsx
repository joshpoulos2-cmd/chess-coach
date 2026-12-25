import type { ComponentChildren } from 'preact';
import { useState } from 'preact/hooks';
import { go, useStore } from '../app';
import { eloText, findBot, opponentName } from '../core/bots';
import { coachElo, coachLabel } from '../core/coach';
import { ratingOf } from '../core/rating';
import { parseControl } from '../core/clock';
import { replay, START_FEN } from '../core/chess';
import { myColor } from '../core/friend';
import { readFriend } from '../core/friendStore';
import { nameOf, readTable, turnOf } from '../core/local';
import type { Color } from '../core/types';
import { Avatar } from '../ui/Avatar';
import { Button, Sheet } from '../ui/common';
import { Icon, type IconName } from '../ui/icons';
import { MiniBoard } from '../ui/MiniBoard';
import { coachOn, pickTime, TimeButton, useStartGame, useStrength } from '../ui/setup';
import '../styles/library.css';

export { coachOn };

/** The position seen from your side. */
const Mine = ({ fen, side }: { fen: string; side: Color }) => <MiniBoard fen={`${fen.split(' ')[0]} ${side === 'white' ? 'w' : 'b'}`} />;

function Resume({ title, sub, fen, side, onClick }: { title: string; sub: string; fen: string; side: Color; onClick: () => void }) {
  return (
    <button type="button" class="resume" onClick={onClick}>
      <Mine fen={fen} side={side} />
      <span><b>{title}</b><small>{sub}</small><em>Resume</em></span>
    </button>
  );
}

function Entry({ title, sub, lead, onClick }: { title: string; sub: string; lead: ComponentChildren; onClick: () => void }) {
  return (
    <button type="button" class="entry" onClick={onClick}>
      <span class="entry-lead">{lead}</span>
      <span class="entry-main"><b>{title}</b><small>{sub}</small></span>
      <Icon name="next" size={18} />
    </button>
  );
}

const Extra = ({ label, icon, onClick }: { label: string; icon: IconName; onClick: () => void }) => (
  <button type="button" onClick={onClick}><Icon name={icon} />{label}</button>
);

export function Play() {
  const p = useStore().data.profile;
  const current = useStore().data.current;
  const [person, setPerson] = useState(false);
  const [friends, setFriends] = useState(false);
  const table = readTable();
  const tableGame = table && !table.end && table.moves.length ? table : null;
  const { start, asking } = useStartGame();
  const strength = useStrength();
  // The coach's own strength follows your untimed rating and your recent results with it.
  const coachMatched = coachElo(ratingOf(p, 'none').elo, p.coachRun);
  const coaching = (p.settings.lastPlay ?? 'bot') === 'coach' && !p.settings.quietCoach;
  const matched = coaching ? coachMatched : strength.matched;
  const freeElo = coaching ? p.settings.strength ?? coachMatched : strength.elo;
  const friend = readFriend();
  const friendGame = friend?.game && !friend.game.end ? friend : null;
  const bot = findBot(p.settings.bot);
  const kind = p.settings.lastPlay ?? 'bot';
  const time = p.settings.time;
  const moveCount = (n: number) => { const m = Math.ceil(n / 2); return `${m} ${m === 1 ? 'move' : 'moves'}`; };

  const opponent = kind === 'coach' ? { name: 'Coach', elo: freeElo }
    : { name: bot?.name ?? 'Coach', elo: bot?.elo ?? freeElo };
  const unrated = Object.values(p.settings.aids).some(Boolean);
  const helped = unrated || (!parseControl(time) && coachOn());
  const quick = () => {
    if (kind === 'friend') return setFriends(true);
    const plain = kind === 'coach' || !bot;
    start({
      kind, elo: kind === 'coach' ? freeElo : opponent.elo, ...(plain ? {} : { bot: bot.id }),
      colour: p.settings.playColour ?? 'random', coach: parseControl(time) ? false : coachOn(),
    });
  };

  return (
    <main class="page lobby play-home">
      <header class="page-head"><h1>Play</h1></header>
      <div class="lobby-scroll">
        {friendGame && (
          <Resume title={`Game with ${friendGame.them!.name}`} sub={`You have ${myColor(friendGame)}. ${moveCount(friendGame.game!.moves.length)} played.`}
            fen={replay(START_FEN, friendGame.game!.moves).fens.at(-1)!} side={myColor(friendGame)} onClick={() => go('/friend/play')} />
        )}
        {tableGame && (
          <Resume title={`${nameOf(tableGame, 'white')} v ${nameOf(tableGame, 'black')}`} sub={`On one phone. ${moveCount(tableGame.moves.length)} played.`}
            fen={replay(START_FEN, tableGame.moves).fens.at(-1)!} side={turnOf(tableGame)} onClick={() => go('/play/together/game')} />
        )}
        {current && (
          <Resume title={`Game against ${opponentName(current)}`} sub={`You have ${current.userColor}. ${moveCount(current.moves.length)} played.`}
            fen={replay(current.startFen, current.moves).fens.at(-1)!} side={current.userColor} onClick={() => go('/game')} />
        )}
        {!current && !friendGame && !tableGame && <div class="preview"><MiniBoard fen={START_FEN} /></div>}
        <div class="entries">
          <Entry title="Play a bot" sub={bot ? `${bot.name}, ${eloText(bot.elo)}, and many others` : 'Pick who you want to face'}
            lead={bot ? <Avatar id={bot.id} /> : <Icon name="target" size={26} />} onClick={() => go('/play/bots')} />
          <Entry title="Play the coach" sub={`${coaching ? coachLabel(freeElo, matched, p.coachRun) : freeElo === matched ? 'Matched to you' : 'Your setting'}, ${eloText(freeElo)}${helped ? ', with help' : ''}`}
            lead={<Avatar id="coach" />} onClick={() => go('/play/coach')} />
          <Entry title="Play a friend" sub="On one phone or two" lead={<Icon name="you" size={26} />} onClick={() => setFriends(true)} />
          <Entry title="Odds and practice positions" sub="Openings, endgames, piece odds" lead={<Icon name="puzzle" size={26} />} onClick={() => go('/play/odds')} />
        </div>
        <div class="extras">
          <Extra label="Analysis board" icon="search" onClick={() => go('/board')} />
          <Extra label="Review your games" icon="import" onClick={() => go('/import')} />
          <Extra label="Play a person" icon="share" onClick={() => setPerson(true)} />
        </div>
      </div>
      <div class="lobby-dock">
        <TimeButton value={time} onPick={pickTime} />
        <Button variant="primary" block onClick={quick}>
          {current && kind !== 'friend' ? 'New game' : 'Play'}
        </Button>
        <p class="dock-note">
          {kind === 'friend' ? 'Sets up a game with a friend'
            : `${opponent.name} ${eloText(opponent.elo)}, ${unrated || coaching ? 'unrated' : 'rated'}`}
        </p>
      </div>
      {friends && (
        <Sheet title="Play a friend" onClose={() => setFriends(false)}>
          <div class="entries">
            <Entry title="On two phones" sub="Each on your own, joined by a code" lead={<Icon name="share" size={26} />} onClick={() => go('/friend')} />
            <Entry title="On one phone" sub="Play someone next to you" lead={<Icon name="you" size={26} />} onClick={() => go('/play/together')} />
          </div>
        </Sheet>
      )}
      {person && (
        <Sheet title="Play a person" onClose={() => setPerson(false)}>
          <p class="muted">Play there, then import the game here to review it.</p>
          <Button onClick={() => window.open('https://www.chess.com/play/online', '_blank', 'noopener')}>Open chess.com</Button>
          <Button onClick={() => window.open('https://lichess.org/', '_blank', 'noopener')}>Open Lichess</Button>
        </Sheet>
      )}
      {asking}
    </main>
  );
}
