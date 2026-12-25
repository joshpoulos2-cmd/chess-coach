/**
 * What an opponent says during a game. Events come from the moves alone (material, by static
 * exchange), so a remark never needs the engine and never points at a move that has not happened.
 */
import { Chess, type Move } from 'chess.js';
import { captureGain, tryMove, VALUE } from './chess';
import type { Style } from './bots';

/** takes: an ordinary capture by the bot; taken: by you. wins: the bot wins material; loses: you do. */
export type ChatEvent = 'takes' | 'taken' | 'wins' | 'loses';

/** The latest capture worth a remark, or null. `from` skips moves already on the board. */
export function chatEvent(startFen: string, moves: string[], bot: 'w' | 'b', from = 0): { kind: ChatEvent; ply: number } | null {
  const chess = new Chess(startFen);
  let last: Move | null = null;
  let found: { kind: ChatEvent; ply: number } | null = null;
  for (let i = 0; i < moves.length; i++) {
    const before = new Chess(chess.fen());
    const m = tryMove(chess, moves[i]!);
    if (!m) break;
    if (i >= from && m.captured) {
      let net = captureGain(before, m);
      // A recapture only squares what was just lost.
      if (last?.captured && last.to === m.to) net -= VALUE[last.captured];
      const mine = m.color === bot;
      found = { kind: net >= 2 ? (mine ? 'wins' : 'loses') : mine ? 'takes' : 'taken', ply: i + 1 };
    }
    last = m;
  }
  return found;
}

type Lines = Record<ChatEvent, [string, string]>;

const COACH: Lines = {
  takes: ['I will take that one.', 'A trade. Count what is left.'],
  taken: ['You captured. Check what can take back.', 'Noted. Keep counting.'],
  wins: ['That one was free for me. Look for loose pieces.', 'I came out ahead there. Check my captures first.'],
  loses: ['Good, you came out ahead.', 'You found that. Well spotted.'],
};

/** One voice per playing style, so opponents of different habits sound different. */
export const CHAT: Record<Style, Lines> = {
  attacker: {
    takes: ['One less guard.', 'Out of my way.'], taken: ['Take it. I am still coming.', 'A small price.'],
    wins: ['You left the door open.', 'That was a gift.'], loses: ['That hurt the attack.', 'I got carried away.'],
  },
  trader: {
    takes: ['Swapped.', 'One for one, I like it.'], taken: ['Off the board it goes.', 'Fewer pieces already.'],
    wins: ['That was not an even swap.', 'I will keep the change.'], loses: ['I miscounted that swap.', 'A bad deal for me.'],
  },
  solid: {
    takes: ['A sensible capture.', 'I will have that.'], taken: ['Fair enough.', 'As expected.'],
    wins: ['That was loose.', 'Careful pieces stay on the board.'], loses: ['That was careless of me.', 'I should have guarded it.'],
  },
  gambit: {
    takes: ['Now I take some back.', 'Mine now.'], taken: ['Help yourself.', 'Have it, I want the time.'],
    wins: ['Paid back with interest.', 'You looked away.'], loses: ['That one I did not mean to give.', 'Too generous, even for me.'],
  },
  endgame: {
    takes: ['Simpler already.', 'Nearer the ending.'], taken: ['The board gets quieter.', 'Good, more room.'],
    wins: ['That will matter later.', 'A piece up makes endings easy.'], loses: ['That will be hard to make up.', 'The ending looks worse now.'],
  },
  positional: {
    takes: ['That square is better without it.', 'A useful exchange.'], taken: ['The shape has changed.', 'Interesting choice.'],
    wins: ['That piece had no support.', 'Loose pieces drop.'], loses: ['I judged that badly.', 'My mistake, plainly.'],
  },
  trapper: {
    takes: ['Snap.', 'Thank you.'], taken: ['Are you sure about that?', 'Go on, take things.'],
    wins: ['You walked into it.', 'Always look twice.'], loses: ['That trap caught me.', 'You were not fooled.'],
  },
  wild: {
    takes: ['Chomp.', 'Ooh, mine.'], taken: ['Boom.', 'This is getting fun.'],
    wins: ['Free stuff.', 'You dropped something.'], loses: ['Oops, that was a big one.', 'I did not see you there.'],
  },
  counter: {
    takes: ['You came too far.', 'Back you go.'], taken: ['Keep pressing, please.', 'I can wait.'],
    wins: ['That is what I was waiting for.', 'You overreached.'], loses: ['You pressed well.', 'No way back from that one.'],
  },
  defender: {
    takes: ['One attacker gone.', 'You will not need that.'], taken: ['The wall still stands.', 'I can spare it.'],
    wins: ['Thank you, I will hold on to it.', 'Defending gets easier.'], loses: ['That leaves a gap.', 'I will dig in anyway.'],
  },
  pawnstorm: {
    takes: ['Make way for the pawns.', 'Cleared.'], taken: ['Plenty more pawns.', 'Keep them coming.'],
    wins: ['The front line breaks through.', 'You left that behind.'], loses: ['I pushed and forgot the rest.', 'That was left unguarded.'],
  },
  knights: {
    takes: ['Hop, and it is gone.', 'The horses are busy.'], taken: ['My horses can jump round that.', 'Still galloping.'],
    wins: ['Easy pickings.', 'That was left out in the open.'], loses: ['That stings.', 'I jumped too far.'],
  },
  bishops: {
    takes: ['Straight down the diagonal.', 'Long range.'], taken: ['The lines are opening.', 'More room for bishops.'],
    wins: ['Nothing was watching that.', 'A clear path, a free piece.'], loses: ['I left that in the way.', 'Sharp of you.'],
  },
  queen: {
    takes: ['She approves.', 'Taken with style.'], taken: ['My queen noticed that.', 'She will remember.'],
    wins: ['Not even guarded.', 'The queen likes loose pieces.'], loses: ['I was too hasty.', 'That was expensive.'],
  },
  rush: {
    takes: ['Got it. Next.', 'Quick bite.'], taken: ['No time to mind.', 'Onwards.'],
    wins: ['Too easy. Next.', 'You blinked.'], loses: ['I moved too fast.', 'I should have looked.'],
  },
  balanced: {
    takes: ['I will take that.', 'A fair exchange.'], taken: ['Fine by me.', 'Your turn to count.'],
    wins: ['I think that was free.', 'You may want that one back.'], loses: ['I did not mean to give that.', 'Good catch.'],
  },
};

export const chatLine = (style: Style | undefined, kind: ChatEvent, ply: number) => (style ? CHAT[style] : COACH)[kind][ply % 2]!;
