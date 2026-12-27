// What each unit teaches, in words, before its first question. See scripts/validate-intros.mjs for the rules.
export default {
  'tactics-b-interfere': {
    idea: 'A piece often guards another from a distance, along a line. Put one of your own pieces on that line, between them, and the guard is switched off even though the defender has not moved.',
    why: 'Pieces that look safely defended become loose, and you can win them without ever attacking the defender.',
    spot: ['Find an enemy piece with only one guard, far away.', 'Trace the squares on the line between the two.', 'Look for a move there with a check or threat.'],
    slip: 'Placing the blocker where it gets taken for free and the line opens again.',
    keep: 'If you cannot chase the guard away, stand in front of it.',
  },
  'tactics-b-clear': {
    idea: 'Sometimes the square or line you need is filled by your own piece. Move that piece away with a check, a capture or a threat, and another of your pieces gets to use it.',
    why: 'Combinations that look impossible suddenly work, because your own man was the only thing in the way.',
    spot: ['Picture the move you wish you could play.', 'See which of your pieces stops it.', 'Look for a forcing move by that piece.'],
    slip: 'Moving the piece away quietly and giving your opponent time to stop the idea.',
    keep: 'If your own piece is in the way, move it with tempo.',
  },
  'tactics-b-lure': {
    idea: 'To lure a piece is to force it onto a square where something bad can happen to it, usually by offering material that it has to take. The second blow is what wins.',
    why: 'You can create a fork, a skewer or a mate that the position did not contain a moment ago.',
    spot: ['Ask where you would love their king or queen to stand.', 'Find a check or capture that drags it there.', 'Check the follow up before you give anything away.'],
    slip: 'Sacrificing to pull the king out, then finding there is no second blow.',
    keep: 'See the second move before you offer the first.',
  },
  'tactics-b-quietmove': {
    idea: 'After a check or capture, the winning move is often a calm one. It brings up one more attacker or creates a threat, and your opponent has no good way to answer it.',
    why: 'Players who only look for checks give up on attacks that were already winning.',
    spot: ['When the checks run out, look once more.', 'Ask which of your pieces is not yet helping.', 'Find a threat your opponent cannot meet.'],
    slip: 'Giving one more check that lets the enemy king walk to safety.',
    keep: 'When the checks dry up, look for the quiet move.',
  },
  'tactics-b-double': {
    idea: 'A double threat is one move that asks your opponent two questions at once. It need not be a check, and the two threats can be of quite different kinds.',
    why: 'Your opponent gets one reply, so if neither answer covers both, you win something.',
    spot: ['Look for two loose or valuable enemy pieces.', 'Count a mate threat as one of the two.', 'Check that one reply cannot meet both.'],
    slip: 'Missing that a single reply, often a check of their own, deals with both.',
    keep: 'One move, two problems, only one reply.',
  },
  'tactics-b-defend': {
    idea: 'When your opponent seems to be winning, there is often one move that holds. Name their threat exactly, then list every way of meeting it, including moves that look strange.',
    why: 'Saving a position that looks lost is worth as much in your score as winning one.',
    spot: ['Say out loud what they are threatening.', 'List every block, capture, king move and counter check.', 'Keep the one that leaves no new weakness.'],
    slip: 'Playing the first natural defence without looking at the ugly ones.',
    keep: 'Name the threat, then list every answer.',
  },
  'tactics-b-counter': {
    idea: 'You do not always have to answer a threat. If you can threaten something bigger, or threaten it faster, your opponent must deal with yours first and theirs may never happen.',
    why: 'It turns defence into attack and wins material from players who expect an automatic reply.',
    spot: ['Work out what their threat really wins.', 'Look for a threat of yours that is worth more.', 'Check they cannot do both, such as capture with check.'],
    slip: 'Ignoring a threat when theirs lands first and yours never does.',
    keep: 'Bigger or faster, and checked twice, or else defend.',
  },
};
