// Played out against the engine. You play the side to move. Results verified with the Lichess tablebase.
const E=(level,id,title,goal,maxMoves,fen,idea,tip)=>({id,level,title,idea,tip,fen,goal,maxMoves});
export default [
E(1,'ladder','Two rook mate','win',20,'4k3/8/8/8/8/8/8/R3K2R w - - 0 1','Two rooks mate without help from the king. One holds a rank, the other checks on the next.','If the king attacks a rook, slide that rook to the far side of the board.'),
E(1,'queen','Queen mate','win',25,'8/8/8/4k3/8/8/8/3QK3 w - - 0 1','Shrink the box with the queen, then walk your king up to help.','Before each move, check that the king still has a legal move. If not, it is stalemate.'),
E(1,'rook','Rook mate','win',35,'8/8/8/3k4/8/8/8/R3K3 w - - 0 1','The rook cuts off ranks while your king takes the opposition.','When the kings face each other, a rook check pushes the king back one rank.'),
E(1,'run','A pawn nobody can catch','win',30,'8/8/8/P6k/8/8/8/7K w - - 0 1','If the king is outside the square of the pawn, the pawn queens by itself.','Draw a square from the pawn to the last rank. The king is outside it, so just run.'),
E(2,'catch','Catch the pawn','draw',20,'8/8/8/P7/4k3/8/8/7K b - - 0 1','Step into the square of the pawn and you catch it.','Move diagonally towards the promotion corner.'),
E(2,'kpwin','King in front of the pawn','win',40,'4k3/8/8/4K3/4P3/8/8/8 w - - 0 1','Lead with the king. A king ahead of its pawn controls the promotion squares.','Reach the sixth rank with your king before you push.'),
E(2,'kpdraw','Hold against a pawn','draw',30,'8/8/8/4k3/8/8/4P3/4K3 b - - 0 1','Stay in front of the pawn and take the opposition.','When you must retreat, go straight back, not sideways.'),
E(2,'rookpawn','The rook pawn draw','draw',20,'1k6/8/1K6/P7/8/8/8/8 b - - 0 1','With an a-pawn or h-pawn, a king in the corner is enough to draw.','Go to the corner and stay there. Stalemate saves you.'),
E(2,'connected','Two connected pawns','win',45,'8/3k4/8/3PP3/3K4/8/8/8 w - - 0 1','Connected passed pawns protect each other and cannot both be stopped.','Bring the king up before the final push.'),
E(3,'lucena','Lucena position','win',50,'3K4/3P1k2/8/8/8/8/2r5/4R3 w - - 0 1','Your king is in front of the pawn. Build a bridge with the rook on the fourth rank.','Rook to e4 first, so it can block checks later.'),
E(3,'philidor','Philidor position','draw',30,'4k3/8/r7/3KP3/8/8/8/7R b - - 0 1','Keep the rook on your third rank until the pawn arrives there, then check from behind.','Do nothing until the pawn moves to your third rank.'),
E(3,'backrank','Passive rook, knight pawn','draw',30,'1r4k1/R7/6K1/6P1/8/8/8/8 b - - 0 1','Against a knight pawn a rook on the back rank holds.','Keep the rook on the back rank. There is no room for White on the far side.'),
E(3,'outside','The outside passed pawn','win',60,'8/5pk1/6p1/8/P7/6P1/5PK1/8 w - - 0 1','The far pawn is a decoy. When the king goes after it, yours takes the rest.','Walk your king towards the centre first.'),
E(3,'qp','Queen against a far pawn','win',35,'Q6K/8/8/8/8/8/3pk3/8 w - - 0 1','Force the king in front of its own pawn, then use that free move to bring your king.','Give checks until the king has to step to e1.'),
E(3,'breakthrough','The breakthrough','win',45,'6k1/ppp5/8/PPP5/8/8/8/6K1 w - - 0 1','Three pawns against three. Give up two to queen the third.','Start with the middle pawn.'),
E(4,'qrookpawn','Saved by stalemate','draw',20,'7K/8/8/8/8/1Q6/p7/1k6 b - - 0 1','A rook pawn on the seventh rank can hold a queen, because the corner is stalemate.','Go into the corner.'),
E(4,'wrongbishop','The wrong bishop','draw',30,'7k/8/8/5K1P/8/3B4/8/8 b - - 0 1','If the bishop does not control the promotion corner, a rook pawn cannot win.','Stay in the corner and shuffle.'),
E(4,'opposite','Opposite-coloured bishops','draw',30,'4k3/8/8/1b2PK2/8/8/3B4/8 b - - 0 1','Bishops on different colours make draws, because yours can guard squares the other never touches.','Stop the pawn on a square your bishop controls.'),
E(4,'vancura','Vancura defence','draw',35,'R7/6k1/P4r2/8/4K3/8/8/8 b - - 0 1','Attack the rook pawn from the side so the enemy rook can never leave.','Keep your rook on the sixth rank and check when the king comes near.'),
E(4,'bishops','Two bishop mate','win',45,'4k3/8/8/8/8/8/8/2B1KB2 w - - 0 1','Side by side, the bishops build a wall. Drive the king to a corner with your king\'s help.','Put the bishops next to each other in the centre first.'),
E(5,'reti','Reti\'s idea','draw',20,'7K/8/k1P5/7p/8/8/8/8 w - - 0 1','One king move can chase a pawn and support your own at the same time.','Walk down the long diagonal.'),
E(5,'qr','Queen against rook','win',60,'4k3/4r3/8/8/8/8/8/3QK3 w - - 0 1','Win the rook with a fork, or force the king to the edge. It takes patience.','Look for checks that also attack the rook when it strays from its king.')
];
