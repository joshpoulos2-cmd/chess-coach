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

type Salty = Record<ChatEvent, [string, string, string, string]>;

/** The same voices with mild swearing and twice the lines, while "Bots that swear" is on. */
export const SALTY: Record<Style, Salty> = {
  attacker: {
    takes: ['One less damn guard.', 'Shift. I have a king to visit.', 'Kicking the door in.', 'That was in my bloody way.'],
    taken: ['Take it. I am still coming, damn it.', 'Cheap price for a hell of an attack.', 'Fine. Bodies everywhere.', 'Swat one and, hell, I send two.'],
    wins: ['You left the damn door wide open.', 'Oh hell yes, free firewood.', 'Who was guarding that? Nobody, apparently.', 'Thanks. My attack was bloody hungry.'],
    loses: ['Ow. There goes my damn attack.', 'I charged in like an idiot.', 'Well, that was a hell of a miscount.', 'Crap. All noise, no backup.'],
  },
  trader: {
    takes: ['Swapped. Next damn one.', 'One for one, and no bloody refunds.', 'Into the box it goes.', 'Less clutter. Hell yes.'],
    taken: ['Good, get the damn thing off.', 'Fair swap. Keep them coming.', 'The box is filling up nicely.', 'Hell, take another while you are there.'],
    wins: ['That was no even swap, mate.', 'I will keep the damn change.', 'You paid a hell of a price for nothing.', 'Lovely. Daylight robbery, my favourite.'],
    loses: ['Crap, I miscounted that swap.', 'I got bloody fleeced there.', 'Who priced that deal? Me. Damn.', 'That is a rotten rate of exchange, hell.'],
  },
  solid: {
    takes: ['Sensible. Dull as hell, but sensible.', 'I will have that, thanks.', 'Tidied away. No damn fuss.', 'Carefully does it. Bloody gone.'],
    taken: ['Fair enough, damn it.', 'As expected. I still have a roof.', 'Take it. My walls are bloody thick.', 'No drama. Well, a little. Hell.'],
    wins: ['That was loose as hell.', 'You left that lying about. Bloody untidy.', 'Guard your damn things.', 'Careful pieces live. That one did not.'],
    loses: ['Damn. That was careless of me.', 'I should have guarded the bloody thing.', 'Well, crap. So much for careful.', 'Sloppy. Hell, I am ashamed of that.'],
  },
  gambit: {
    takes: ['Now I take some damn change.', 'Mine now. Interest is hell.', 'Told you it was only a loan.', 'Back in my bloody pocket.'],
    taken: ['Help your bloody self.', 'Have it. I want the time, damn it.', 'Eat up. It is all bait, probably.', 'Take it, take two, what the hell.'],
    wins: ['Paid back with a hell of a lot extra.', 'You blinked and I robbed you.', 'Damn, that gambit actually worked.', 'Free piece. I almost feel bad. Almost.'],
    loses: ['That one I did not mean to give, damn.', 'Too generous, even for a bloody fool like me.', 'Crap. That was not a sacrifice.', 'Fine, call it a gambit. It was not.'],
  },
  endgame: {
    takes: ['Simpler. Damn good.', 'Nearer the ending, where you will suffer.', 'One less bloody thing to watch.', 'Off it goes. Hell, I can smell the ending.'],
    taken: ['Quieter board. Hell, I like it.', 'Good, more room for my king to stroll.', 'Keep emptying the damn board.', 'Yes, trade. I have all bloody day.'],
    wins: ['That will matter like hell later.', 'A piece up. The ending writes its bloody self.', 'Thanks, I will convert that slowly.', 'You will feel that in thirty damn moves.'],
    loses: ['Damn, that is hard to claw back.', 'The ending looks like crap for me now.', 'Well, hell. Out comes the calculator.', 'I fouled that up properly, damn.'],
  },
  positional: {
    takes: ['That square looks damn better empty.', 'A useful exchange, not that you noticed.', 'Out. It was spoiling the bloody shape.', 'Much tidier. Hell yes.'],
    taken: ['The shape has changed. Bloody hell.', 'Interesting. Wrong, maybe, but interesting.', 'Now look at your damn pawns.', 'Take it. I still have the squares.'],
    wins: ['That piece had no damn support.', 'Loose pieces drop. Every bloody time.', 'Nobody was holding its hand. Hell of a shame.', 'A free one. Positionally delicious.'],
    loses: ['I judged that like a damn amateur.', 'My mistake, and a bloody plain one.', 'So much for my lovely squares. Crap.', 'I was admiring the structure. Hell.'],
  },
  trapper: {
    takes: ['Snap goes the damn trap.', 'Ta very bloody much.', 'Into the net.', 'You never checked. Hell of a habit.'],
    taken: ['You sure? I would not be, damn it.', 'Go on, take everything. Hell.', 'Munch away. Something is ticking.', 'Bold. Bloody bold.'],
    wins: ['Walked straight into it, you did.', 'Look twice, damn it. Once is not enough.', 'The cheese was free. The piece was not.', 'Oh, that is a hell of a catch.'],
    loses: ['Damn, caught in my own trap.', 'You smelled it. Bloody nose on you.', 'Crap. The mouse took the cheese and left.', 'Well, that backfired like hell.'],
  },
  wild: {
    takes: ['CHOMP. Damn tasty.', 'Ooh, mine, hell yeah.', 'Yoink.', 'No idea why, but it is bloody gone.'],
    taken: ['KABOOM. Carry on.', 'Hell, this is getting fun.', 'Have it! I never liked the damn thing.', 'Chaos tax. Paid.'],
    wins: ['Free stuff! Bloody marvellous.', 'You dropped that. Mine, damn it.', 'Even I saw that, and I see nothing.', 'Holy crap, it worked.'],
    loses: ['Oops. Big damn oops.', 'Where the hell did you come from?', 'Well, that was a bloody donation.', 'Crap crap crap. Moving on.'],
  },
  counter: {
    takes: ['Came too far, damn you.', 'Back you bloody well go.', 'That is the tax on pushing.', 'Thanks for delivering it to my door.'],
    taken: ['Keep pressing. Please, damn it.', 'I can wait all bloody day.', 'Go on, overdo it.', 'Every step forward leaves a hole, hell knows.'],
    wins: ['That is what I was waiting for, hell yes.', 'You overreached like a damn fool.', 'All that rushing, and for what?', 'Counter punch. Bloody lovely.'],
    loses: ['Damn, you pressed that well.', 'No bloody way back from that one.', 'I waited too long. Crap.', 'So much for my clever patience. Hell.'],
  },
  defender: {
    takes: ['One less damn attacker.', 'You will not be needing that.', 'Off my bloody lawn.', 'The wall bites back.'],
    taken: ['The damn wall still stands.', 'I can spare it. Barely.', 'Chip away, it is bloody thick.', 'Fine, have a brick.'],
    wins: ['Ta. I will hang on to that like hell.', 'Defending just got damn easier.', 'You left it on my doorstep.', 'Attack with that, did you? Bloody poorly.'],
    loses: ['Damn, that leaves a hole.', 'I will dig in anyway, hell with it.', 'Crap. Someone left the gate open. Me.', 'That was a bloody load-bearing piece.'],
  },
  pawnstorm: {
    takes: ['Make way for the damn pawns.', 'Cleared. Keep marching.', 'Road is open, hell yes.', 'Trampled the bloody thing.'],
    taken: ['Plenty more where that came from, damn it.', 'Keep them coming, hell, I have eight.', 'One down. The mob does not care.', 'Take it. The next one is bloody angrier.'],
    wins: ['Front line smashes through. Bloody lovely.', 'You left that behind, you muppet.', 'My little sods did that.', 'Hell of a harvest.'],
    loses: ['Pushed and forgot the damn rest.', 'Left that hanging like wet washing. Crap.', 'All pawns, no brain. Hell.', 'I was busy marching, damn it.'],
  },
  knights: {
    takes: ['Hop, and it is damn well gone.', 'The horses are bloody busy.', 'Kicked clean off.', 'Neigh, sucker. Hell of a jump.'],
    taken: ['My horses jump round that crap.', 'Still galloping, damn it.', 'Hurt one horse, the herd remembers.', 'Take it. Hooves everywhere, hell.'],
    wins: ['Easy damn pickings.', 'Left out in the open. Bloody hell.', 'My horse ate it. No apologies.', 'Sideways and two up. You never see it.'],
    loses: ['Damn, that stings.', 'I jumped too bloody far.', 'My horse fell in a ditch. Crap.', 'Who taught that horse to land there? Hell.'],
  },
  bishops: {
    takes: ['Straight down the damn diagonal.', 'Long range, short temper.', 'Sniped. Bloody clean.', 'From across the whole board, hell yes.'],
    taken: ['Lines are opening. Damn right.', 'More room for my bishops. Hell yes.', 'Take it, the diagonals stay.', 'You just aired out my bloody board.'],
    wins: ['Nothing was watching that. Damn.', 'Clear path, free piece.', 'You never look sideways, do you? Bloody hell.', 'Sniper says thanks.'],
    loses: ['Left that in the damn way.', 'Sharp of you. Annoyingly bloody sharp.', 'Staring at diagonals, missed the obvious. Crap.', 'Hell, I did not see the straight line.'],
  },
  queen: {
    takes: ['The queen approves. Damn right.', 'Taken with bloody style.', 'Her Majesty helps herself.', 'The queen wanted it. Hell to anyone who argues.'],
    taken: ['My queen saw that. Damn brave of you.', 'Her Majesty will remember, and is petty as hell.', 'Touch the royal things, pay later.', 'Noted on the royal bloody list.'],
    wins: ['Not even guarded. Bloody rude of you.', 'The queen adores a loose piece.', 'Free jewellery for Her damn Majesty.', 'Walked up and took it. Hell of a queen.'],
    loses: ['Damn, too hasty.', 'That was expensive as hell.', 'Her Majesty is furious, and it is my fault. Crap.', 'I sent royalty out without a bloody guard.'],
  },
  rush: {
    takes: ['Got it. Next, damn it.', 'Quick bite. Bloody quick.', 'Gone. Watch your damn clock.', 'Snatched it. No time, hell.'],
    taken: ['No time to give a damn.', 'Onwards, hell with it.', 'Whatever, go go go.', 'Fine. Hurry the bloody hell up.'],
    wins: ['Too damn easy. Next.', 'You blinked. Bloody blinked.', 'Free! No time to gloat. Some time. Ha.', 'Speed kills, hell yeah.'],
    loses: ['Moved too damn fast.', 'I should have bloody looked.', 'Crap. Fast and wrong.', 'What the hell did I just do?'],
  },
  balanced: {
    takes: ['I will damn well take that.', 'A fair exchange. Ish.', 'Mine, thanks a bloody lot.', 'Off it pops. Hell, why not.'],
    taken: ['Fine by me, damn it.', 'Your turn to bloody count.', 'Reasonable. Annoying, but reasonable.', 'Take it, then. See what happens, hell knows.'],
    wins: ['I think that was bloody free.', 'You may want that back. Tough.', 'Nobody home on that one, damn.', 'Hell, I will not say no.'],
    loses: ['Did not mean to give that, damn.', 'Good catch. Bloody good.', 'Well, crap. Well spotted.', 'Hell. I was thinking about lunch.'],
  },
};

export const chatLine = (style: Style | undefined, kind: ChatEvent, ply: number, salty = false) => {
  if (!style) return COACH[kind][ply % 2]!;
  return salty ? SALTY[style][kind][(ply >> 1) % 4]! : CHAT[style][kind][ply % 2]!;
};
