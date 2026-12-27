// What each endgame unit teaches, in words, before its first question. See scripts/validate-intros.mjs for the rules.
export default {
  // Knight endings
  'endgames-d-nlikepawn': {
    idea: 'A knight is slow over long distances, so a knight ending behaves much like a pawn ending. A far off passed pawn, an active king and a well timed swap of knights usually decide it.',
    why: 'You can use what you already know about pawn endings, and you learn when the defender can give the knight to reach a draw.',
    spot: ['Look for a passed pawn far from the other pawns.', 'Before swapping knights, picture the pawn ending that is left.', 'As defender, count how many pawns the other side still has.'],
    slip: 'Swapping the knights without first checking who wins the pawn ending.',
    keep: 'Far pawn, active king, and count before you swap.',
  },
  'endgames-d-nfork': {
    idea: 'A knight check forces the king to move, so the knight gets a second move for free. Near the pawns that free move can win a pawn, block one or catch up with it.',
    why: 'Knight endings are often settled by a single tempo, which means one move of time, and checks are where you find it.',
    spot: ['Look at every knight check before any quiet move.', 'Notice a pawn that sits a knight\'s move from the checking square.', 'Find the square from which the knight guards the queening square.'],
    slip: 'Chasing a pawn directly when a check would get the knight there a move sooner.',
    keep: 'Check first, then collect or block the pawn.',
  },
  // Pawn endings
  'endgames-d-majority': {
    idea: 'With two pawns against one and the kings close, lead with your king. Gain ground with it first, and push the pawns only when the push cannot be traded off or blocked.',
    why: 'This comes up in many games, and a single early pawn move can turn a sure win into a draw.',
    spot: ['Ask whether your king can get in front of your pawns.', 'Before a push, see whether the other side can swap it off.', 'Watch for the moment when the defending king must give way.'],
    slip: 'Pushing the pawns ahead of your king because pushing feels like progress.',
    keep: 'King first, pawns when a push cannot be answered.',
  },
  'endgames-d-undermine': {
    idea: 'When pawns form a fence that your king cannot cross, give one up or swap it to open a square. What matters is the road for your king, not the pawn count.',
    why: 'A king that gets behind the enemy pawns usually wins them all, which is worth far more than the pawn you gave.',
    spot: ['Find the squares your king wants but cannot reach.', 'Ask which enemy pawn is guarding them.', 'Try each pawn advance or capture that would pull that guard away.'],
    slip: 'Counting pawns and refusing to give one, so the fence stays shut and the game is drawn.',
    keep: 'A pawn is a fair price for a road into their camp.',
  },
  // Bishops on the same colour
  'endgames-d-samewin': {
    idea: 'The defending bishop must stay on a line that covers your pawn\'s path. There are two such lines, and one is often very short. Drive the bishop off the long one and it cannot hold the short one.',
    why: 'This is how a single extra pawn is turned into a queen when both bishops move on the same colour.',
    spot: ['Trace both of the lines the defending bishop can use.', 'Count the squares on the shorter line.', 'Put your own bishop where it cuts the defender\'s line.'],
    slip: 'Pushing the pawn while the defending bishop is still comfortably on its long line.',
    keep: 'Push the bishop onto the short line, then cut it.',
  },
  'endgames-d-badzug': {
    idea: 'A bishop hemmed in by pawns has few moves. Zugzwang means that having to move is what hurts, and a cramped bishop and king soon run out of harmless moves.',
    why: 'Being better is not enough in these endings. You often win only by making the other side move when they would rather not.',
    spot: ['Count the safe moves the enemy bishop and king have.', 'Look for a king square that takes some of those away.', 'Consider a waiting move that changes nothing for you.'],
    slip: 'Grabbing the first pawn on offer and letting the cramped bishop escape.',
    keep: 'Take their moves away before you take their pawns.',
  },
  // Bishop or knight
  'endgames-d-bishopwins': {
    idea: 'A bishop shines when the board is open and there are pawns on both sides. It can guard your pawn and stop theirs from far away, and it can take squares from the knight.',
    why: 'Knowing which minor piece you want tells you which swaps to make long before the ending arrives.',
    spot: ['Check for pawns on both sides of the board.', 'Look for one bishop move that does two jobs.', 'Count the safe squares the knight has left.'],
    slip: 'Keeping the bishop close to the pawns, where its long range is wasted.',
    keep: 'Open board and two wings: use the bishop from far away.',
  },
  'endgames-d-knightwins': {
    idea: 'A knight can reach squares of both colours. When pawns are blocked on the bishop\'s colour, the bishop bites on its own pawns while the knight walks round them.',
    why: 'These positions look level on material, yet they can be a clear win for the side with the knight.',
    spot: ['See whether enemy pawns are fixed on their bishop\'s colour.', 'Find a square for your knight that no pawn can guard.', 'Ask what the bishop can attack at all.'],
    slip: 'Opening the position and giving the bishop the long lines it was missing.',
    keep: 'Keep it blocked and go where the bishop cannot.',
  },
  // Kings
  'endgames-d-pairs': {
    idea: 'In locked pawn endings each square for one king is answered by a square for the other. These are matching squares. Arrive on yours second, so the other king has to step off its partner.',
    why: 'When no pawn can move, this decides whether your king ever gets in.',
    spot: ['Find the two entry squares your king is aiming for.', 'Find where the enemy king must stand to stop each one.', 'Look for a waiting square that the enemy cannot copy.'],
    slip: 'Heading straight for the goal and letting the other king take the matching square.',
    keep: 'Do not rush in. Make them move off first.',
  },
  'endgames-d-bypass': {
    idea: 'A king that cannot go through can often go round. Outflanking means slipping past on one side, and a body-check means standing where your king blocks the other king\'s road.',
    why: 'Blocked pawns are won by the king that gets there, and the straight road is often shut.',
    spot: ['Find the enemy pawn you want to reach.', 'See which side of it is farther from the enemy king.', 'Use your king to take squares from theirs as you go.'],
    slip: 'Walking straight at the pawn and meeting the other king head on.',
    keep: 'Go round, and stand in their king\'s way as you pass.',
  },
  // Queen endings
  'endgames-d-qshelter': {
    idea: 'With an extra passed pawn the queens give many checks. Do not flee at random. Head for a square where your pawn, your queen or even the enemy king stops the checks.',
    why: 'A queen ending is only won if the checks end, and there is usually one square that ends them.',
    spot: ['List the checks they will have after each king move.', 'Look for a square where your queen can block with check.', 'See whether your own pawn can act as a shield.'],
    slip: 'Stepping to the nearest square and walking into checks that never stop.',
    keep: 'Choose the king square by the checks it leaves them.',
  },
  'endgames-d-qcentre': {
    idea: 'A queen on a good central square can guard your king, support your pawn and attack theirs all at once. From there it can often pin their queen or force a winning swap.',
    why: 'One quiet queen move is often stronger than a string of checks that leads nowhere.',
    spot: ['Look for one square that does at least two jobs.', 'Notice when their queen and king share a line.', 'Ask whether a queen swap would leave a won pawn ending.'],
    slip: 'Checking again and again without asking what each check achieves.',
    keep: 'Before you check, look for the quiet move that does everything.',
  },
  // Uneven endings
  'endgames-d-rookvtwo': {
    idea: 'Two minor pieces can attack one target twice and guard each other. A rook is strong when it has open lines, loose targets or a passed pawn to work with.',
    why: 'This trade happens in real games, and you need to know which side you want to be.',
    spot: ['Check whether the two pieces protect each other.', 'Look for a piece or pawn the rook can attack that stands alone.', 'As the rook side, try to swap off the last pawns.'],
    slip: 'Letting the two pieces drift apart, so the rook picks one of them off.',
    keep: 'Pieces stay together. The rook hunts whatever stands alone.',
  },
  'endgames-d-twobishops': {
    idea: 'Two bishops cover both colours. Use them to take squares from the knight and to hold the enemy king back, then swap one bishop when the ending that is left is won.',
    why: 'The pair is a lasting advantage, but it only becomes a win if you turn it into something.',
    spot: ['Count the squares the knight can safely reach.', 'Look for a bishop move that traps or freezes it.', 'Before a swap, judge the ending that remains.'],
    slip: 'Holding on to both bishops after one trade would have won at once.',
    keep: 'Cage the knight first, then cash in a bishop.',
  },
  // Choosing
  'endgames-d-which': {
    idea: 'When two swaps are on offer, do not judge them by which piece leaves. Judge what stays on the board. Picture each final position and count who wins it.',
    why: 'One swap can win and the other only draw, even though both look natural.',
    spot: ['Notice that you have more than one possible trade.', 'Picture the board after each trade and the reply.', 'Ask which ending you already know how to finish.'],
    slip: 'Making the first trade you see because trading when ahead sounds right.',
    keep: 'Choose by what is left, not by what goes.',
  },
  'endgames-d-oppositerooks': {
    idea: 'With only bishops on different colours, extra pawns often mean little. Add rooks and the attacker has a second piece to help, so the side pressing keeps rooks and the defender swaps them.',
    why: 'Whether to trade rooks is often the single decision that wins or draws the game.',
    spot: ['Notice that the bishops move on different colours.', 'If you press, look for ways to keep a rook on.', 'If you defend, look for any fair rook swap.'],
    slip: 'Swapping rooks when you are a pawn up and reaching a dead draw.',
    keep: 'Attackers keep the rooks, defenders trade them.',
  },
  // The last two
  'endgames-d-bnmate': {
    idea: 'Bishop and knight can only force mate in a corner the bishop can reach. Drive the king to the edge, then walk it to the right corner while the knight traces a shape like a letter W.',
    why: 'It is rare, but without the method you will not finish within the fifty moves the rules allow.',
    spot: ['Check which colour your bishop moves on.', 'Find the two corners of that colour.', 'Keep your king close and use it to shut the way back.'],
    slip: 'Chasing the king with checks and letting it slip back to the middle.',
    keep: 'Right corner, king close, knight on its W path.',
  },
  'endgames-d-minortest': {
    idea: 'Eight new positions from knight, pawn, bishop and queen endings. Nothing tells you which idea applies, just as in a real game, so look before you move.',
    why: 'Recognising which lesson a position belongs to is what makes the lessons useful over the board.',
    spot: ['Name the material and recall its usual plan.', 'Ask what the other side threatens to do.', 'Check the tempting move for a draw before playing it.'],
    slip: 'Playing the first natural move without picturing the position that follows.',
    keep: 'Name the ending, then find its plan.',
  },
};
