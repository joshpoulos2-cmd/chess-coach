// Middlegame judgement above 1500. Positions: opening lines played out, the puzzle set and the model games.
const U=(id,title,can,...bites)=>({id,title,can,bites});
const sec=(id,title,level,...units)=>({id,title,level,units});
const S=(fen,text,arrows,marks)=>({k:'show',fen,text,...(arrows&&{arrows}),...(marks&&{marks})});
// Line moves alternate: 'e2e4|why' is yours, 'e7e5' or 'e7e5|say' is the reply.
const L=(fen,ask,...s)=>({k:'line',fen,ask,moves:s.map((x,i)=>{const [m,w]=x.split('|');return i%2?(w?{r:m,say:w}:{r:m}):{u:m,why:w}})});
const M=(fen,ask,best,hint,why)=>({k:'move',fen,ask,best:best.split(' '),hint,why});
const C=(fen,ask,options,answer,why)=>({k:'choice',fen,ask,options,answer,why});
const T=(fen,ask,squares,why)=>({k:'tap',fen,ask,squares:squares.split(' '),why});
const P=(fen,goal,ask,maxMoves=40)=>({k:'play',fen,goal,ask,maxMoves});

const TENSE='r2qk2r/pppbbppp/2np1n2/1B2p3/3PP3/2N2N2/PPP2PPP/R1BQR1K1 b kq - 6 7';
const FORK='r3r1k1/pp3ppp/2pq4/2b1p3/1PPn4/P2P1B2/1B3PPP/R2QR1K1 b - - 0 15';
const QUIET='rn2r1k1/p2q1ppp/1p3n2/3p4/P1pP4/2P1P3/1BQ1NPPP/R4RK1 w - - 2 16';
const ITAL='r1bqr1k1/1pp2ppp/p1np1n2/2b1p3/2B1P3/2PP1N2/PP1N1PPP/R1BQR1K1 w - - 4 9';
const LOST='8/2p2B1k/p4Kp1/6pP/1P3P2/8/PP2r2r/8 w - - 0 32';
const TRICK='2r3k1/6P1/1p2p3/p1b1P3/qp3B2/7P/PPP1QP2/2K3R1 w - - 1 29';
const AHEAD='3rn3/ppp3kp/6p1/2N1n3/8/3P4/PP1K4/5R2 b - - 9 27';

export default {sections:[
sec('middlegame-b-think','How to think in a game',4,

U('middlegame-b-critical','Spot the critical moment','see when a move deserves most of your clock',
S(TENSE,'A critical moment is when one move can change the game. Signs: pieces or pawns touching, checks on offer, a trade to decide, a loose piece.',['d4e5','b5c6']),
T(TENSE,'Tap the black pawn that White is hitting twice.','e5','Contact like this is your signal to slow down. Castling can wait until the question in the centre is answered.'),
L(TENSE,'Answer the tension first, then castle.',
 'e5d4|Release the pressure on e5 by trading the pawn that attacks it.','f3d4',
 'e8g8|With the centre settled, your king can safely leave.'),
L(FORK,'Black to move. A knight of yours and a capture with check are both here.',
 'd4f3|Take the bishop with check. Delay would let White take your knight or your bishop.','d1f3',
 'c5d4|Trade the other dangerous bishop while it is still free to do so.','b2d4',
 'd6d4|You have traded evenly and kept a good game.'),
M('r4rk1/2p1npp1/p2b3p/1p4q1/1P1PN2N/PQ4P1/5P1P/R3R1K1 b - - 0 20','Your queen is attacked. This is a moment to stop and think.','g5d5',
 'List every safe square, then ask what each one leaves behind. Guard your bishop and hit something.',
 'Qd5 keeps the bishop covered and eyes the knight on e4. The other queen moves drop a piece.'),
L('3rr1k1/2p2pp1/p1nq3p/1p2p3/1P2P3/2P1RN1b/P1B2PP1/R2Q2K1 w - - 0 20','Black\'s bishop on h3 has just taken a pawn. Must you take it at once?',
 'd1d6|Not yet. Trade queens first, because taking the bishop now allows a check that wins your queen.','c7d6',
 'g2h3|Now take the bishop. With the queens gone there is no check to fear.'),
M('rnbq1rk1/pppp2pp/1b3n2/4NP2/1P6/P2B4/2PP1PPP/RNBQK2R w KQ - 3 8','Castling looks automatic. Is it?','c1b2',
 'Before a routine move, check which black checks and pins appear after it.',
 'Bb2 develops and keeps d4 under control. Castling at once allows a bishop move to d4 that costs material.'),
C('rnbq1rk1/ppp1ppbp/3p1np1/8/8/3P1NP1/PPP1PPBP/RNBQ1RK1 w - - 0 6','Nothing touches anything here. How long should you think?',['As long as you can','A sensible while: find a plan and keep time back','Not at all'],1,'Save your long think for moments with contact. In a quiet position a sound move and a plan are enough.')),

U('middlegame-b-routine','A plan when nothing happens','find a useful move in three steps: worst piece, their idea, pawn break',
S(QUIET,'Nothing is hanging. Ask three things in order: which is my worst piece, what do they want, and which pawn break can I prepare?',undefined,['e2','e3']),
T(ITAL,'Question one. Tap the white knight that has the least to do.','d2','It blocks your own bishop and reaches little from d2. It wants a better road.'),
L(ITAL,'Walk the worst knight to a better square.',
 'd2f1|The knight steps back on the way to g3 or e3. It also frees your bishop.','h7h6',
 'f1g3|Now it looks at f5 and supports e4.','c8e6',
 'c4e6|Trade the bishop that was challenging yours and loosen the pawns round f7.'),
T('r3r1k1/p2q1ppp/1p3n2/n2p4/P1pP4/2P1P1N1/1BQ2PPP/4RRK1 w - - 6 18','Question two. Tap the square Black\'s knight on a5 is heading for.','b3','From b3 the knight would sit deep in your half. Notice it, then decide whether it matters.'),
C('r3r1k1/p2q1ppp/1p3n2/n2p4/P1pP4/2P1P1N1/1BQ2PPP/4RRK1 w - - 6 18','Question three. Black wants the b3 square. Which move?',['Bc1','f3','Qf5'],1,'Bc1 only reacts and leaves you passive. f3 gets your e-pawn ready to advance, and that matters more than their knight.'),
L('r1b1k2r/p3bppp/1qp2n2/3p4/8/2N3P1/PP2PPBP/R1BQ1RK1 w kq - 2 11','From a model game. Aim at the weak c-pawn and the square in front.',
 'c3a4|The knight leaves a passive post and heads for c5.','b6b5',
 'c1e3|The bishop joins the fight for c5.','e8g8',
 'a1c1|The last piece comes to the file in front of the weak pawn.'),
L('r3r1k1/pp2bppp/3p1n2/4pPB1/2q1P3/2N5/PPP3PP/R3QRK1 w - - 2 16','From a model game. Your knight wants d5. Who is guarding it?',
 'g5f6|Trade the knight that watches d5.','e7f6',
 'c3d5|Now the knight sits where no pawn can chase it.','c4c2',
 'f1f2|A calm reply. The queen is chased and your centre holds.'))),

sec('middlegame-b-hard','When it goes wrong',5,

U('middlegame-b-swindle','Set problems when losing','make your opponent solve threats when the game looks lost',
S(LOST,'White is two rooks down for a bishop. It looks lost, but the black king is stuck beside your king and pawns. Count threats, not just pieces.',undefined,['h7','f6']),
T(LOST,'Tap the white pieces and pawns already touching the black king\'s squares.','f6 f7 h5','Your king, bishop and h-pawn are all close. That is why there may still be something.'),
L(LOST,'Use every check, with the pawns.',
 'h5g6|The pawn captures with check.','h7h6',
 'f4g5|A second pawn checks and keeps the king boxed in.','h6h5',
 'g6g7|This pawn move also uncovers check from your bishop.'),
M('1r4k1/4b1pp/p2rp3/2pp4/6Q1/1P4NP/q5PB/3R2K1 w - - 2 38','You are behind in material. Make a threat they cannot ignore.','g3h5',
 'Find a threat of mate, so big that everything else must wait.',
 'Nh5 threatens mate on g7. The queen has to run back, and then you win the rook on d6.'),
C('4r3/pp4k1/5qb1/2p2pQP/8/5pP1/P4P2/3R2K1 w - - 1 35','You are behind. Swap queens, or keep the game messy?',['Qxf6+','Rd7+','hxg6'],1,'Swapping queens leaves a lost ending. Rd7+ keeps checks coming, and here it wins the queen back and more.'),
L('5k2/1br3p1/4p1R1/3p1p2/1pp5/4q3/PPB5/1K5Q w - - 0 33','Your queen is far off. Get it into their camp.',
 'h1h8|Check from the far corner.','f8e7',
 'g6g7|The rook joins with check.','e7d6',
 'h8d8|The queen follows the king.','d6e5',
 'd8c7|The rook on c7 falls with check.'),
L('r1bq3r/1pppkpQp/1p3n2/4p3/4P3/2NP4/PP2BPPP/n2K2NR w - - 1 11','Black is well ahead. Pose a question with a trap in it.',
 'c3d5|A knight offer with check.','f6d5|Black takes the knight, which is natural and walks into it. Stepping to d6 was right.',
 'g7e5|The queen takes with check.','e7f8',
 'e5h8|The rook in the corner goes.','f8e7',
 'h8e5|Your queen comes back with check, still attacking.'),
M('r1bq1rk1/1pp2p2/p2p3p/4pP1Q/2B1P2b/2NP4/PP4PP/n4RK1 w - - 0 15','White is a lot of material down. Look for checks.','h5g6',
 'Your queen can get very close. Start the checks and see what falls with them.',
 'Qg6+ Kh8 Qxh6+ takes pawns with check, and the f-pawn is ready to run at the king.')),

U('middlegame-b-convert','Kill the counterplay','take away their last trick before you cash in',
S(TRICK,'White is winning, but Black has one idea: checks against your king. Before you grab anything, remove the idea.',['c5e3','a4c2'],['c1','c2']),
T(TRICK,'Tap the two black pieces that are aiming at your king\'s side of the board.','a4 c8','The queen hits c2 and the rook looks straight down the same file. That is the whole trick.'),
C(TRICK,'White to move. Carry on attacking, or stop their idea?',['Bg5','Kb1','Rg3'],1,'Bg5 and Rg3 carry on attacking and let the black queen take on a2. Kb1 ends their play first, and you stay far ahead.'),
M('4Rnk1/p4ppp/bp6/3pN3/2P5/3q4/P4PPP/4R1K1 b - - 1 23','You are Black, a queen for a rook up. Watch your back rank.','d3a3',
 'Most queen moves lose. Keep the piece that holds your own back rank in view.',
 'Qa3 keeps your knight on f8 guarded from the a3 to f8 diagonal. Other moves allow mate.'),
L('4Rnk1/p4ppp/bp6/3pN3/2P5/3q4/P4PPP/4R1K1 b - - 1 23','Now do it, then give your king air.',
 'd3a3|The queen guards f8 from a safe distance.','e5d7',
 'g7g6|The king gets a square. The back rank trick is gone for good.','d7f8',
 'g8g7|Do not rush to take back. Your king leaves the back rank and goes after the knight.'),
M('6k1/pNn4p/8/2P2p2/1P1R4/P2KR1P1/3r1r2/8 w - - 2 45','Your king is in check. Where is it safe?','d3c4',
 'One square lets them fork your pieces. Pick the one that keeps the rooks connected.',
 'Kc4 lets your king help. Kc3 allows a knight check that costs a rook.'),
L('5rk1/RQ3bpp/5p2/8/3pB3/2bP2P1/4qP1P/6K1 b - - 1 27','You are Black and winning. Offer the queen trade.',
 'e2d1|Check first, so that the queen arrives with tempo.','g1g2',
 'd1b3|The queen offers a swap that takes the attack away.','b7b3|White swaps queens, which makes your job easier. Keeping them was White\'s best chance.',
 'f7b3|With queens off, your extra bishop should win.'),
M('3rn3/ppp3kp/6p1/2N1n3/8/3P4/PP1K4/5R2 b - - 9 27','You are Black, a piece up. Stop the white knight and rook first.','d8d6',
 'Guard the square where the white knight would check.',
 'Rd6 keeps the knight out of e6 and leaves you with an extra piece and no worries.'),
P(AHEAD,'win','You are Black and a piece up. Win it, but check their threats on every move.',60))),
]};
