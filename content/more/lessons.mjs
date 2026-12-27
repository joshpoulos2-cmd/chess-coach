import { Chess } from 'chess.js';
// Same step format as content/lessons.mjs, plus `course`.
const S=(text,fen,arrows)=>({k:'say',text,fen,arrows}); const M=(text,fen,best,hint,why)=>({k:'move',text,fen,best,hint,why});
const D=(themes,n=5)=>({k:'drill',themes,n}); const P=(text,fen,goal)=>({k:'play',text,fen,goal});
const F=(line)=>{const c=new Chess();for(const m of line.split(' '))c.move(m);return c.fen()};
const L=(course,level,id,title,mins,steps)=>({level,id,title,mins,course,steps});
const START='rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';

export const courses=[
 {id:'rules',name:'Rules and notation',blurb:'Every rule, every way to draw, and how to read a move.'},
 {id:'tactics',name:'Tactics',blurb:'Forks, pins, guards and the other ways to win material.'},
 {id:'mates',name:'Checkmates',blurb:'The mates you should see at once.'},
 {id:'strategy',name:'Strategy',blurb:'What to do when there is no tactic.'},
 {id:'structures',name:'Pawn structures',blurb:'Where the pawns stand decides where the pieces go.'},
 {id:'openings',name:'Openings',blurb:'Start well and avoid the common traps.'},
 {id:'endgames',name:'Endgames',blurb:'Win the won ones and hold the drawn ones.'},
 {id:'calculation',name:'Calculation',blurb:'A routine for thinking, and how to see ahead.'},
 {id:'practical',name:'Psychology and practical play',blurb:'Time, nerves, bad positions and learning from losses.'}
];

export const courseOf={value:'rules',safety:'calculation',mate1:'mates',opening101:'openings',kq:'mates',kr:'mates',fork:'tactics',pin:'tactics',discovered:'tactics',mate2:'mates',kp:'endgames',defender:'tactics',activity:'strategy',structure:'structures',attack:'strategy',rook1:'endgames',calc:'calculation',intermezzo:'tactics',defence:'practical',endstrat:'endgames',quiet:'calculation',zugzwang:'endgames',trade:'strategy',convert:'practical',enemyidea:'calculation',luft:'mates',trap:'tactics',files:'strategy',outpost:'structures',bishops:'strategy',plan:'strategy',greekgift:'tactics',minority:'structures',prophylaxis:'strategy',space:'structures',exchange:'strategy',fortress:'endgames',initiative:'strategy'};

export default [
// ---------- level 1 ----------
L('rules',1,'notation','Reading and writing moves',5,[
 S('Moves are written down so games can be replayed. Files, the columns, run a to h from White\'s left. Ranks, the rows, run 1 to 8 from White\'s side. A square is file then rank: this pawn lands on e4.',START,['e2e4']),
 S('K is king, Q queen, R rook, B bishop, N knight. Pawns have no letter. Nf3 means a knight goes to f3.',START,['g1f3']),
 S('x means takes, + is check, # is mate. exd5 means the pawn on the e-file takes on d5.',F('e4 d5'),['e4d5']),
 S('O-O is castling short and O-O-O long. e8=Q is a pawn reaching e8 and becoming a queen.',START),
 M('White to move. Play exd5.',F('e4 d5'),['e4d5'],'The e-pawn captures diagonally.','exd5: from the e-file, takes, on d5.'),
 M('White to move. Play Nf3.',F('e4 e5'),['g1f3'],'N is the knight. Find f3.','Nf3 develops a knight and attacks the pawn on e5.')]),
L('rules',1,'castling','The castling rules',5,[
 S('Castling tucks your king into safety and brings a rook into play, in one move. The king moves two squares towards a rook, and that rook jumps to its other side.','r3k2r/pppq1ppp/2npbn2/2b1p3/2B1P3/2NPBN2/PPPQ1PPP/R3K2R w KQkq - 0 1',['e1g1','e1c1']),
 S('You cannot castle if your king or that rook has already moved, or if any piece stands between them.',START),
 S('You cannot castle out of check, through an attacked square or into check. Here the rook on f8 stops short castling.','k4r2/8/8/8/8/8/PPPPP1PP/R3K2R w KQ - 0 1',['f8f1']),
 S('The rook itself may be attacked, and on the long side it may cross an attacked square. Only the king\'s path matters.','kr6/8/8/8/8/8/P7/R3K3 w Q - 0 1',['e1c1']),
 M('Castle long. It checks the king and attacks the rook at once.','3k4/8/8/8/8/8/1r6/R3K3 w Q - 0 1',['e1c1'],'The rook lands on d1 and your king lands on c1.','Black must deal with the check, and then you win the rook.'),
 S('Nor may you castle into check. The rook on g2 attacks g1, so short castling is not allowed here.','5k2/8/8/8/8/8/6r1/4K2R w K - 0 1',['g2g1'])]),
L('rules',1,'special','En passant and promotion',5,[
 S('Two pawn rules catch people out: en passant and promotion. En passant means a pawn that has just jumped two squares beside yours can be taken as if it had moved one.',F('e4 Nf6 e5 d5'),['e5d6']),
 S('You must take en passant at once. If you play something else first, the chance is gone.',F('e4 Nf6 e5 d5'),['e5d6']),
 M('Black just played ...d7-d5. Capture en passant and fork, or attack, two pieces at once.','6k1/2n1bppp/8/3pP3/8/7P/5PP1/3R2K1 w - d6 0 2',['e5d6'],'Your pawn moves to d6.','The pawn on d6 attacks both the knight and the bishop, and your rook supports it.'),
 S('A pawn reaching the far rank must become a queen, rook, bishop or knight. You may have two queens.','8/4P1k1/8/8/8/8/6K1/8 w - - 0 1',['e7e8']),
 M('A queen is not always best. Promote so that you win the black queen.','8/2q1P1k1/8/8/8/8/6PP/7K w - - 0 1',['e7e8n'],'Which new piece gives check and attacks c7?','A new knight forks king and queen.')]),
L('rules',1,'draws','Every way a game is drawn',6,[
 S('A draw is half a point each, so knowing every kind can save a lost game. First, stalemate: the player to move has no legal move and is not in check.','7k/5Q2/6K1/8/8/8/8/8 b - - 0 1'),
 S('Threefold repetition: the same position, same player to move, three times. The player to move may claim a draw. At five times it is automatic.',START),
 S('Fifty moves each with no capture and no pawn move allows a draw claim. At seventy-five moves it is automatic.',START),
 S('If neither side can possibly mate, the game is drawn at once. King and bishop against king is one example.','8/8/4k3/8/8/3BK3/8/8 w - - 0 1'),
 S('Players can also agree a draw. If your clock runs out but your opponent could never mate you, the game is drawn too.',START),
 M('Mate in one. Take care, because one queen move here is stalemate.','7k/8/6K1/8/8/8/8/5Q2 w - - 0 1',['f1f8'],'Check along the back rank.','Qf8 is mate. Qf7 instead would leave Black with no move and no check.')]),
L('rules',1,'etiquette','Clocks and table manners',4,[
 S('Games have a clock and a few customs, and breaking them can cost you. A time control like 10+5 means ten minutes each, plus five seconds after every move you make.',START),
 S('Over the board, press the clock with the same hand that moved the piece. Your time runs until you press it.',START),
 S('Touch a piece and you must move it if you legally can. To straighten one, say "I adjust" first.',START),
 S('Castle by moving the king first, with one hand. Moving the rook first can be ruled a rook move.','r3k2r/pppq1ppp/2npbn2/2b1p3/2B1P3/2NPBN2/PPPQ1PPP/R3K2R w KQkq - 0 1',['e1g1']),
 S('Offer a draw after making your move and before pressing the clock. Offer once, then let the game go on.',START),
 S('Shake hands before and after, stay silent during play, keep your phone off and call the arbiter if something goes wrong.',START)]),
L('calculation',1,'cct','Checks, captures, threats',5,[
 S('Most mistakes come from missing a strong reply. Forcing moves leave little choice in answer, so every turn list the checks first, then the captures, then the threats.',START),
 S('Do it twice: once for your moves and once for your opponent\'s. It takes seconds and catches most mistakes.',F('e4 e5 Qh5 Nc6 Bc4'),['h5f7']),
 M('Start with your checks. One of them ends the game.','6k1/5ppp/8/8/8/8/5PPP/3Q2K1 w - - 0 1',['d1d8'],'Look at the back rank.','The check cannot be blocked or escaped.'),
 M('Now the captures. Is anything free?','4k3/6p1/8/8/3n4/8/1B4PP/6K1 w - - 0 1',['b2d4'],'Follow your bishop\'s diagonal.','The knight had no defender.'),D(['hangingPiece'],4),D(['mateIn1'],4)]),
L('calculation',1,'count','Counting attackers and defenders',5,[
 S('Before taking, count who attacks the square and who defends it. White attacks d5 twice and Black defends it once.','r5k1/5pp1/5n1p/3p4/8/2N4P/5PP1/3R2K1 w - - 0 1',['c3d5','d1d5']),
 M('Two attackers, one defender. Win the pawn.','r5k1/5pp1/5n1p/3p4/8/2N4P/5PP1/3R2K1 w - - 0 1',['c3d5'],'Capture with the cheaper piece first.','If the knight takes back, your rook takes again and you have won a pawn.'),
 S('Order matters. Capture with the least valuable piece first, so the big pieces are not the ones traded.','3q2k1/5ppp/2p5/3n4/4P3/2N5/5PPP/3Q2K1 w - - 0 1',['e4d5']),
 M('Which capture on d5 is right?','3q2k1/5ppp/2p5/3n4/4P3/2N5/5PPP/3Q2K1 w - - 0 1',['e4d5'],'What is your cheapest attacker?','The pawn takes a knight. Even if Black takes back, you have gained two points.'),D(['hangingPiece'],6)]),
L('mates',1,'ladder','The ladder mate',5,[
 S('Two rooks can mate without their own king, a sure way to finish a won game. One guards a rank, or row, so the king cannot come back; the other checks on the next.','4k3/R7/8/8/8/8/8/1R4K1 w - - 0 1'),
 M('The rook on a7 seals the seventh rank. Finish the ladder.','4k3/R7/8/8/8/8/8/1R4K1 w - - 0 1',['b1b8'],'Check on the last rank.','One rook checks, the other stops the king stepping forward.'),
 M('Take the next rung. Drive the king back to the last rank.','8/4k3/R7/8/8/8/8/1R4K1 w - - 0 1',['b1b7'],'The rook on a6 already holds the sixth rank.','The king must go to the eighth rank. Then the other rook checks there.'),
 S('If the king walks up to attack a rook, swing that rook to the far side of the board and carry on.','8/8/1k6/R7/7R/8/8/6K1 w - - 0 1',['a5g5']),
 P('Mate with the two rooks.','8/8/8/4k3/8/8/8/R5KR w - - 0 1','win')]),
// ---------- level 2 ----------
L('tactics',2,'knightfork','Knight forks',6,[
 S('A knight fork is one knight attacking two pieces at once, which often wins material. A knight jumps, so its attack cannot be blocked. Each jump changes square colour.','q3k3/8/8/3N4/8/8/8/4K3 w - - 0 1',['d5c7']),
 S('Look for two targets on the same colour, each a knight\'s move from one square. Here c7 reaches both.','q3k3/2N5/8/8/8/8/8/4K3 b - - 0 1',['c7a8','c7e8']),
 M('Fork the king and queen.','6k1/5ppp/2q5/5N2/8/8/5PPP/6K1 w - - 0 1',['f5e7'],'A check from e7.','The king must move and the queen falls.'),
 M('No check this time. Attack both rooks.','6k1/5ppp/1r3r2/8/4P3/2N2BP1/5PKP/8 w - - 0 1',['c3d5'],'Which central square touches b6 and f6?','Only one rook can get away.'),D(['fork'],8)]),
L('tactics',2,'pawnfork','Pawn forks',5,[
 S('A pawn fork is one pawn attacking two pieces. A pawn is worth less than any piece, so if it cannot simply be taken, one of them is in trouble.','6k1/8/2n1b3/8/3PP3/8/8/6K1 w - - 0 1',['d4d5']),
 M('Fork the two knights.','6k1/5ppp/8/2n1n3/8/7P/3P1PP1/5RK1 w - - 0 1',['d2d4'],'Which pawn can stand between them, one rank lower?','Neither knight can take on d4, so only one of them gets away.'),
 S('Forks often need a helper to protect the forking square. Check that the pawn cannot simply be taken for free.','r5k1/3p1pp1/2p4p/8/2B1R3/8/5PPP/6K1 b - - 0 1',['d7d5']),
 M('Black to move. Find the pawn fork.','r5k1/3p1pp1/2p4p/8/2B1R3/8/5PPP/6K1 b - - 0 1',['d7d5'],'Aim at c4 and e4 together.','The c6 pawn guards d5, so White cannot keep both pieces.'),D(['fork'],8)]),
L('tactics',2,'linefork','Bishop and rook double attacks',6,[
 S('Bishops and rooks can attack two things at once along their lines, and one is often lost. Look for loose pieces, ones nothing defends, and an open king.','6k1/7p/6p1/8/8/1r6/8/5BK1 w - - 0 1'),
 M('Bishop double attack. Check the king and hit the rook.','6k1/7p/6p1/8/8/1r6/8/5BK1 w - - 0 1',['f1c4'],'Find a square that sees both g8 and b3.','After the king moves, your bishop takes the rook.'),
 S('A rook forks along a rank or file. The seventh rank is a favourite place for it.','8/n6k/8/8/8/8/6K1/3R4 w - - 0 1',['d1d7']),
 M('Rook double attack. Win the knight.','8/n6k/8/8/8/8/6K1/3R4 w - - 0 1',['d1d7'],'Check along the rank the knight stands on.','The rook looks both ways along the seventh rank.'),D(['fork'],5),D(['skewer'],4)]),
L('tactics',2,'queenfork','Queen double attacks',6,[
 S('A double attack is one move hitting two things. The queen moves in eight directions, so it is superb at this. Look for a check that also hits an undefended piece.','4k3/p4ppp/8/8/2n5/8/PP3PPP/3QK3 w - - 0 1'),
 M('Check the king and pick up the knight.','4k3/p4ppp/8/8/2n5/8/PP3PPP/3QK3 w - - 0 1',['d1a4','d1e2'],'Find a check that also sees c4.','The queen attacks the king and the knight at once.'),
 S('A double attack can also mix a mate threat with an attack on a piece.','5rk1/p4ppp/8/8/n7/3B4/PP2QPPP/6K1 w - - 0 1'),
 M('Threaten mate and the knight together.','5rk1/p4ppp/8/8/n7/3B4/PP2QPPP/6K1 w - - 0 1',['e2e4'],'Aim the queen at h7 with the bishop helping, on a square that also sees a4.','Black must stop the mate on h7, so the knight on a4 is lost.'),D(['fork'],8)]),
L('tactics',2,'guards','Removing the guard',6,[
 S('A piece is only as safe as whatever defends it. Capture the defender, chase it or lure it away.','6k1/pp3ppp/2n5/1B2b3/8/1P3N1P/P4PP1/6K1 w - - 0 1',['b5c6','f3e5']),
 M('The knight on c6 is the only guard of the bishop on e5. Remove it.','6k1/pp3ppp/2n5/1B2b3/8/1P3N1P/P4PP1/6K1 w - - 0 1',['b5c6'],'Capture the guard first, then look again.','If ...bxc6, your knight takes the bishop on e5 and you are a piece up.'),
 S('Chasing works too. A pawn that attacks the guard forces it to choose between saving itself and doing its job.','6k1/5ppp/2n5/4n3/1P6/2B5/5PPP/6K1 w - - 0 1',['b4b5']),
 M('Chase away the guard of the e5 knight.','6k1/5ppp/2n5/4n3/1P6/2B5/5PPP/6K1 w - - 0 1',['b4b5'],'Which pawn can attack c6?','The c6 knight cannot both escape and keep e5 safe.'),D(['capturingDefender'],5),D(['deflection'],4)]),
L('mates',2,'smother','Smothered mate',6,[
 S('A king boxed in by its own pieces can be mated by a knight, because a knight\'s check cannot be blocked.','6rk/6pp/8/6N1/8/8/8/6K1 w - - 0 1',['g5f7']),
 M('The king has no square. Mate it.','6rk/6pp/8/6N1/8/8/8/6K1 w - - 0 1',['g5f7'],'Which knight move checks h8?','The king\'s own rook and pawns do the rest.'),
 M('Give up the queen to build the box.','5r1k/6pp/7N/3Q4/8/8/8/6K1 w - - 0 1',['d5g8'],'Force the rook onto g8.','Only the rook can take on g8, and then Nf7 is mate.'),
 M('Start the full pattern. Find the double check.','5rk1/5Npp/8/8/2Q5/8/8/6K1 w - - 0 1',['f7h6'],'Move the knight so that it and the queen both check.','After the king goes to h8, Qg8 and Nf7 finish.'),D(['smotheredMate'],6)]),
L('mates',2,'battery','Queen and bishop batteries',6,[
 S('A queen and bishop aimed at one square make a battery. Here both hit h7, so the queen can take there, protected, right beside the king.','5rk1/5ppp/8/7Q/8/3B4/5PPP/6K1 w - - 0 1',['d3h7']),
 M('Use the bishop\'s support.','5rk1/5ppp/8/7Q/8/3B4/5PPP/6K1 w - - 0 1',['h5h7'],'Which square does the bishop guard beside the king?','The king cannot take a protected queen.'),
 M('Same idea on the long diagonal.','5rk1/5p1p/5Qp1/8/8/8/1B3PPP/6K1 w - - 0 1',['f6g7','f6h8'],'Look next to the king, on the bishop\'s line.','The bishop on b2 protects the queen from across the board.'),
 M('Black to move. Stop the mate on h7 and hit the queen.','5rk1/5ppp/8/7Q/8/3B4/5PPP/6K1 b - - 0 1',['g7g6'],'Block the diagonal and attack the queen.','...g6 cuts off the bishop and makes the queen move.'),D(['mateIn1'],4),D(['kingsideAttack'],4)]),
L('tactics',2,'promotactics','Promotion tactics',6,[
 S('A pawn one step from queening, becoming a queen, is a huge threat. Clear its path, or lure away whatever stops it.','1r4k1/P4ppp/8/8/8/8/5PPP/1R4K1 w - - 0 1',['a7a8']),
 M('Use the pawn and rook to finish.','1r4k1/P4ppp/8/8/8/8/5PPP/1R4K1 w - - 0 1',['a7b8q','b1b8','a7b8r'],'What happens to the rook on b8?','Black\'s only back-rank guard disappears.'),
 M('Do not forget the knight. Promote and fork.','8/2q1P1k1/8/8/8/8/6PP/7K w - - 0 1',['e7e8n'],'Which piece checks g7 from e8?','The knight attacks the queen at the same moment.'),
 S('When defending, stop the pawn early. A rook behind it or a piece on the queening square is best.','8/4P1k1/8/8/8/8/6K1/4r3 b - - 0 1',['e1e7']),D(['promotion'],5),D(['advancedPawn'],5)]),
L('practical',2,'perpetual','Perpetual check',6,[
 S('Perpetual check is checking again and again with no escape for the king. The position repeats, so the game is drawn. It saves many lost games.','7k/6p1/8/8/8/8/rr6/4Q2K w - - 0 1'),
 S('Black has two rooks against a queen and will win if given time. White must check, and keep checking.','7k/6p1/8/8/8/8/rr6/4Q2K w - - 0 1',['b2g2']),
 M('Start the checks.','7k/6p1/8/8/8/8/rr6/4Q2K w - - 0 1',['e1e8','e1h4'],'Check from the far end of the board.','The black king has to move, and more checks follow.'),
 M('Keep it going.','4Q3/6pk/8/8/8/8/rr6/7K w - - 0 2',['e8h5','e8e4'],'Find another check.','The king has nowhere to hide, so the checks can repeat.'),
 P('Hold the draw by perpetual check.','7k/6p1/8/8/8/8/rr6/4Q2K w - - 0 1','draw'),D(['defensiveMove'],4)]),
L('strategy',2,'uncastled','Attacking a king in the centre',6,[
 S('A king that has not castled is a target, because the middle files tend to open first. Open lines and bring your pieces out with threats.','4kb1r/ppp2ppp/8/4q3/8/8/PPP2PPP/3QR1K1 w k - 0 1',['e1e5']),
 M('Queen and king share a file. Strike.','4kb1r/ppp2ppp/8/4q3/8/8/PPP2PPP/3QR1K1 w k - 0 1',['e1e5'],'Look down the e-file.','The rook takes the queen with check.'),
 S('Do not waste moves on small gains while their king is stuck. Every move should develop or threaten.','4kb1r/p2n1ppp/4q3/4p1B1/4P3/1Q6/PPP2PPP/2KR4 w k - 0 1'),
 M('White mates in two. Start with the queen.','4kb1r/p2n1ppp/4q3/4p1B1/4P3/1Q6/PPP2PPP/2KR4 w k - 0 1',['b3b8'],'Give up the queen to drag the knight off the d-file.','After ...Nxb8, Rd8 is mate. This is how Morphy ended the Opera Game.'),D(['exposedKing'],5),D(['pin'],4)]),
L('openings',2,'earlyqueen','Meeting an early queen',6,[
 S('An early queen looks scary but it gives you free developing moves. Defend calmly, then attack it.',F('e4 e5 Qh5')),
 M('Black to move. Develop a knight that defends e5.',F('e4 e5 Qh5'),['b8c6'],'Which knight guards e5?','The pawn is safe and a piece is out.'),
 M('White now threatens Qxf7 mate. Stop it.',F('e4 e5 Qh5 Nc6 Bc4'),['g7g6','d8e7','d8f6','g8h6'],'Block the queen, or guard f7.','f7 is safe now, so there is no mate.'),
 M('White aims at f7 again with Qf3. Block the f-file and develop a knight.',F('e4 e5 Qh5 Nc6 Bc4 g6 Qf3'),['g8f6'],'Which knight move gets in the queen\'s way?','Nf6 blocks the queen\'s path to f7 and brings a knight out.'),
 M('Black\'s queen came out on d5. Gain a move by attacking it.',F('e4 d5 exd5 Qxd5'),['b1c3'],'Develop with a threat.','Nc3 develops and makes the queen move again.'),D(['opening'],4)]),
L('openings',2,'traps','Beating common traps',7,[
 S('Opening traps offer something free to punish a greedy reply. Here 4.Nxe5 looks free, but ...Qg5 then hits your knight and g2. Take the d4 knight instead, or castle.',F('e4 e5 Nf3 Nc6 Bc4 Nd4'),['d8g5']),
 M('Decline the bait safely.',F('e4 e5 Nf3 Nc6 Bc4 Nd4'),['f3d4','e1g1','b1c3'],'Do not take e5.','You keep a healthy position and the trick is gone.'),
 M('Black pinned your knight and wasted a move on ...g6. Break the pin.',F('e4 e5 Nf3 d6 Bc4 Bg4 Nc3 g6'),['f3e5'],'The knight moves anyway.','If Black takes the queen, Bxf7 and Nd5 is mate. If ...dxe5, Qxg4 wins a pawn.'),
 S('In this Queen\'s Gambit line the d5 pawn looks free for White, because the f6 knight is pinned.',F('d4 d5 c4 e6 Nc3 Nf6 Bg5 Nbd7 cxd5 exd5'),['c3d5']),
 M('White grabbed d5. Punish it.',F('d4 d5 c4 e6 Nc3 Nf6 Bg5 Nbd7 cxd5 exd5 Nxd5'),['f6d5'],'The pin is not as strong as it looks.','After Bxd8 comes ...Bb4+ and Black wins back the queen with a piece extra.'),D(['opening'],5),D(['trappedPiece'],4)]),
L('structures',2,'doubled','Doubled pawns',5,[
 S('Doubled pawns are two pawns of one colour on the same file. They cannot protect each other and are slower, so they are often weak.',F('d4 Nf6 c4 e6 Nc3 Bb4 a3 Bxc3+ bxc3')),
 M('Black to move. Give White doubled pawns.',F('d4 Nf6 c4 e6 Nc3 Bb4 a3'),['b4c3'],'Trade on c3 with check.','White\'s queenside pawns are split and the c4 pawn can become a target.'),
 S('They are not always bad. They can open a file for your rook and hold extra central squares.',F('d4 Nf6 c4 e6 Nc3 Bb4 a3 Bxc3+ bxc3')),
 M('White to move. Trade to double Black\'s pawns.','6k1/pp3ppp/5n2/6B1/8/8/PPP2PPP/6K1 w - - 0 1',['g5f6'],'Which black piece is defended by a pawn?','After ...gxf6 Black has doubled f-pawns, and an h-pawn with no neighbour.'),D(['endgame'],5)]),
L('structures',2,'passers','Passed pawns',6,[
 S('A passed pawn has no enemy pawn in front of it, on its own file or the files next to it. Only pieces can stop it.','8/5pk1/6p1/8/1P6/6P1/5PK1/8 w - - 0 1'),
 M('Push the runner before the king gets back.','8/5p1k/8/3P4/8/8/5PPP/6K1 w - - 0 1',['d5d6'],'The pawn needs to move now.','The black king is too far from the queening square if you keep pushing.'),
 S('A passed pawn far from the others is a decoy. The enemy king must go after it while yours eats elsewhere.','8/5pk1/6p1/P7/8/6P1/5PK1/8 w - - 0 1',['a5a6']),
 M('Make use of your extra queenside pawn.','8/5pk1/6p1/8/1P6/6P1/5PK1/8 w - - 0 1',['b4b5'],'Run it.','The black king has to stop it, which leaves the kingside to you.'),
 P('Win with the outside passed pawn.','8/5pk1/6p1/P7/8/6P1/5PK1/8 w - - 0 1','win'),D(['advancedPawn'],4)]),
L('strategy',2,'doublerooks','Doubled rooks',6,[
 S('Rooks are strongest on open lines. Two on one file, called doubled, back each other up, and whoever has more attackers there usually wins the fight for it.','2rr2k1/5ppp/8/8/8/8/2R2PPP/2R3K1 w - - 0 1',['c2c8']),
 M('Your rooks are doubled and Black\'s are not. Break through.','2rr2k1/5ppp/8/8/8/8/2R2PPP/2R3K1 w - - 0 1',['c2c8'],'Capture on c8 with the front rook.','Black takes back once, and your second rook mates.'),
 S('To double, move one rook up the file, then slide the other one underneath it.','6k1/pp3ppp/4p3/8/8/8/PP3PPP/2RR2K1 w - - 0 1',['d1d2']),
 S('Two rooks on the seventh rank are a monster. They eat pawns and often force mate or a draw by checks.','5rk1/2RR2pp/8/8/8/8/6PP/6K1 w - - 0 1',['d7g7']),
 M('Use both rooks on the seventh.','5rk1/2RR2pp/8/8/8/8/6PP/6K1 w - - 0 1',['d7g7'],'Take the pawn beside the king with check.','After ...Kh8 comes Rxh7+ Kg8 and Rcg7, which is mate.'),D(['rookEndgame'],3),D(['backRankMate'],4)]),
L('calculation',2,'routine','A thinking routine',6,[
 S('Skipped steps cause blunders, so use one routine each turn. 1: what did their move change? 2: what do they threaten? 3: which checks, captures and threats do I have?',START),
 S('4: pick two or three moves worth a look. 5: before playing one, ask what their best reply is.',START),
 M('Your rook is attacked. Check your own forcing moves before you run.','6k1/5ppp/8/8/8/2n5/5PPP/3R2K1 w - - 0 1',['d1d8'],'Is there a check that ends it?','Mate beats any threat.'),
 M('What did Black\'s last move leave unprotected?','6k1/5ppp/8/8/1b6/8/1Q3PPP/6K1 w - - 0 1',['b2b4'],'Scan every enemy piece for a defender.','The bishop had none.'),D(['hangingPiece'],4),D(['mateIn2'],4),D(['fork'],3)]),
L('practical',2,'analyse','Learning from your own loss',7,[
 S('Your own losses show what to fix. Go through the game yourself first, marking where you felt unsure and where things changed. Only then ask the engine.',START),
 S('For each big mistake, name the cause: missed a threat, left a piece to be taken, bad plan, or too fast. Causes repeat.',START),
 M('A game reached this after 2...f6. Find the knight sacrifice that punishes it.',F('e4 e5 Nf3 f6'),['f3e5'],'The f6 pawn weakened the king.','If ...fxe5, Qh5+ wins material, because ...f6 opened a path to the king.'),
 M('Here White must deal with the queen hitting b2. Find a sound move.',F('d4 d5 Bf4 c5 e3 Qb6'),['b1c3'],'Develop a piece and do not fear the queen.','If ...Qxb2, Nxd5 leaves White far ahead. One rule to keep: check b2 when your bishop leaves c1.'),
 S('End with one thing to practise this week. One is enough.',START),D(['hangingPiece','fork'],6)]),
L('endgames',2,'opposition','Opposition',7,[
 S('Kings facing each other with one square between them are in opposition. The side that has to move must give way.','4k3/8/4K3/8/4P3/8/8/8 b - - 0 1'),
 M('White to move and win. Lead with the king.','8/4k3/8/8/4K3/4P3/8/8 w - - 0 1',['e4e5','e4d5','e4f5'],'Keep the king well ahead of the pawn.','Your king stays in front of the pawn and Black has to give ground.'),
 M('Black to move and draw. Only one square holds.','3k4/8/8/3K4/4P3/8/8/8 b - - 0 1',['d8d7'],'Face the white king.','Black takes the opposition and keeps White\'s king out.'),
 P('Win this ending.','4k3/8/8/4K3/8/4P3/8/8 w - - 0 1','win'),
 P('Draw as Black.','3k4/8/8/3K4/4P3/8/8/8 b - - 0 1','draw'),D(['pawnEndgame'],5)]),
L('endgames',2,'square','The rule of the square',5,[
 S('Can a king catch a runaway pawn? No counting needed: picture a square from the pawn to its queening rank. If the king can step inside it, it catches the pawn.','8/8/8/8/1P4k1/8/8/7K w - - 0 1',['b4f8']),
 M('White to move. Can the pawn run home?','8/8/8/8/1P4k1/8/8/7K w - - 0 1',['b4b5'],'Shrink the square before Black moves.','The black king can no longer get inside.'),
 M('Black to move. Catch the pawn.','8/8/8/8/P4k2/8/8/7K b - - 0 1',['f4e5','f4e4'],'Get inside the square of a4.','From here the king reaches the queening corner in time.'),
 S('A pawn still on its starting square can move two, so draw the square as if it stood one rank further on.','8/8/8/8/6k1/8/1P6/K7 w - - 0 1'),D(['pawnEndgame'],6)]),
L('practical',2,'clockuse','Managing your time',5,[
 S('Running short of time can lose a won game. Spend it where it matters: when pieces can be captured, when the pawns change, or when you have a big choice.',START),
 S('Play known opening moves and obvious recaptures quickly. Save the minutes for the middlegame.',START),
 M('This one needs no long think.','6k1/5ppp/8/3q4/8/8/5PPP/3Q2K1 w - - 0 1',['d1d5'],'What is free?','Take a free queen, after one quick check for danger.'),
 S('Keep about a third of your time for after move 25. Even with time added each move, never let the clock run to nothing.',START),
 M('Short of time, take the simple winning move.','6k1/5ppp/8/8/8/8/5PPP/R5K1 w - - 0 1',['a1a8'],'Do you see a mate?','A clear mate or trade beats searching for something prettier.'),D(['mateIn1'],8)]),
// ---------- level 3 ----------
L('tactics',3,'overload','Overloaded pieces',6,[
 S('An overloaded piece is a defender with two jobs, and it can do only one at a time. Make it do one, then cash in on the other.','3r2k1/5ppp/8/3b4/8/8/5PPP/3RR1K1 w - - 0 1'),
 M('The d8 rook guards the bishop and the back rank. Test it.','3r2k1/5ppp/8/3b4/8/8/5PPP/3RR1K1 w - - 0 1',['d1d5','e1e5'],'Attack the piece it protects.','The rook cannot do both jobs. After Rxd5, taking back allows Re8 mate.'),
 S('Pawns can be overloaded too. The e6 pawn here has to guard both knights.','6k1/6pp/4p3/3n1n2/8/2N5/6PP/5RK1 w - - 0 1',['e6d5','e6f5']),
 M('Make the pawn choose.','6k1/6pp/4p3/3n1n2/8/2N5/6PP/5RK1 w - - 0 1',['c3d5'],'Trade one knight, then look at the other.','After ...exd5 your rook takes the knight on f5.'),D(['deflection'],4),D(['capturingDefender'],4)]),
L('tactics',3,'xray','X-ray attacks and defences',6,[
 S('An X-ray is a rook, bishop or queen acting through another piece. It still counts when you add up attackers, because once that piece goes, the line is open.','2r3k1/5ppp/8/2q5/8/8/2Q2PPP/2R3K1 w - - 0 1',['c1c5']),
 M('The rook behind your queen changes the count.','2r3k1/5ppp/8/2q5/8/8/2Q2PPP/2R3K1 w - - 0 1',['c2c5'],'What happens after ...Rxc5?','Your rook takes back on c5 and you come out a rook ahead.'),
 S('The back rook looks through the front rook to d4. It counts as a second attacker.','3r2k1/5ppp/8/8/3q4/8/3R1PPP/3R2K1 w - - 0 1',['d1d4']),
 M('Take the queen, relying on the rook behind.','3r2k1/5ppp/8/8/3q4/8/3R1PPP/3R2K1 w - - 0 1',['d2d4'],'Count the rook on d1.','After ...Rxd4 your back rook takes again, so you get a queen and a rook for one rook.'),D(['xRayAttack'],5),D(['skewer'],4)]),
L('tactics',3,'zwischen','The in-between move',5,[
 S('Taking straight back is not always best. An in-between move, in German a Zwischenzug, is a forcing move played first, which can gain something before you recapture.','4r1k1/5ppp/8/8/8/2b5/5PPP/2R1R1K1 w - - 0 1'),
 M('Black just took on c3. Do not recapture yet.','4r1k1/5ppp/8/8/8/2b5/5PPP/2R1R1K1 w - - 0 1',['e1e8'],'Is there a check that does more?','It is mate. The recapture can wait for ever.'),
 S('The in-between move is usually a check, a bigger threat or a capture of something more valuable.','6k1/5ppp/8/8/3q4/3B4/5PPP/3Q2K1 w - - 0 1'),
 M('Win the queen. Move the bishop with check.','6k1/5ppp/8/8/3q4/3B4/5PPP/3Q2K1 w - - 0 1',['d3h7'],'The bishop can leave with check.','The king must answer the check, then your queen takes on d4.'),D(['intermezzo'],8)]),
L('tactics',3,'desperado','The desperado',5,[
 S('A piece that is lost anyway should take something first, or give a check. That doomed attacker is a desperado.','6k1/pp3ppp/3p4/4N3/1n6/P7/1PP2PPP/6K1 w - - 0 1'),
 M('Both knights are attacked. Do not just take theirs.','6k1/pp3ppp/3p4/4N3/1n6/P7/1PP2PPP/6K1 w - - 0 1',['e5f7'],'Let your knight take something first.','After ...Kxf7 you still take on b4, so you come out a pawn up.'),
 S('Ask it whenever a piece of yours cannot be saved: what can it take before it goes?','8/Bkp2ppp/1p6/8/8/8/5PPP/6K1 w - - 0 1',['a7b6']),
 M('Your bishop is trapped. Get something for it.','8/Bkp2ppp/1p6/8/8/8/5PPP/6K1 w - - 0 1',['a7b6'],'It has no safe square, so what can it capture?','A bishop for one pawn is better than a bishop for nothing.'),
 S('A desperado can also give a check or break up the pawns in front of a king. Look before you write the piece off.','8/Bkp2ppp/1p6/8/8/8/5PPP/6K1 w - - 0 1'),D(['intermezzo'],4),D(['sacrifice'],4)]),
L('strategy',3,'oppcastle','Castling on opposite sides',7,[
 S('When the kings castle on opposite sides, both players can throw pawns forward. Speed matters more than material.','2kr3r/pppq1ppp/2npbn2/2b1p3/2B1P3/2NPBN2/PPPQ1PPP/R4RK1 w - - 0 10'),
 S('Open a file at their king, bring the rooks to it, and add the queen. Do not stop to grab pawns far away.','5rk1/5p2/6pQ/8/8/8/PPP5/1K5R w - - 0 1',['h1h8']),
 M('The h-file is open. Finish.','5rk1/5p2/6pQ/8/8/8/PPP5/1K5R w - - 0 1',['h6h7','h6h8'],'The rook backs the queen.','The king cannot take a queen protected from h1.'),
 M('The h-file is open. Threaten a mate that Black cannot stop.','5rk1/5p2/6p1/8/8/8/PPPQ4/1K5R w - - 0 1',['d2h6'],'Put the queen where mate comes next.','Qh6 threatens mate on h8. If the f-pawn moves to give the king room, Qxg6 is mate.'),D(['kingsideAttack'],5),D(['exposedKing'],4)]),
L('strategy',3,'pawnstorm','Pawn storms',6,[
 S('A pawn storm is your pawns marching at the enemy king to tear open its cover. A pawn that has stepped forward, like h6, gives them something to hit.','1r3rk1/5p2/6pp/6P1/7P/8/PPPQ4/1K5R w - - 0 1',['g5h6','h4h5']),
 S('Only storm when your own king is safe, usually when it is on the other wing or the centre is locked.','1r3rk1/5p2/6pp/6P1/7P/8/PPPQ4/1K5R w - - 0 1'),
 M('Use a pawn to open lines.','1r3rk1/5p2/6pp/6P1/7P/8/PPPQ4/1K5R w - - 0 1',['g5h6','h4h5'],'Use the pawns against h6 and g6.','The pawns force the files in front of the king to open.'),
 M('Use a pawn as a wedge beside the king.','5rk1/5p1p/6pQ/5P2/8/8/PPP5/1K6 w - - 0 1',['f5f6'],'Protect the square g7.','Mate on g7 follows and Black has no way to guard it.'),D(['kingsideAttack'],5),D(['attraction'],4)]),
L('structures',3,'isolani','The isolated queen pawn',7,[
 S('An isolated pawn has no friendly pawn on the files beside it. Only pieces can guard it, so it can become a target.','3r2k1/pp3ppp/5n2/3p4/8/2N3P1/PP3PBP/3R2K1 w - - 0 1'),
 M('White attacks d5 three times. Black defends it twice. Count and take.','3r2k1/pp3ppp/5n2/3p4/8/2N3P1/PP3PBP/3R2K1 w - - 0 1',['c3d5','g2d5'],'Capture with a knight or bishop first.','The weak pawn falls.'),
 S('With the pawn, use the open files and the e5 square, and attack. Against it, control the square in front.','r1bq1rk1/pp2bppp/2n1pn2/8/3P4/2N2N2/PP2BPPP/R1BQ1RK1 b - - 0 10',['f6d5']),
 M('White to move. Trade so that Black\'s d-pawn is left isolated.',F('d4 d5 c4 e6 Nc3 c5 cxd5 exd5 Nf3 Nc6 g3 Nf6 Bg2 Be7 O-O O-O'),['d4c5'],'Trade the pawn next to d5.','Once Black\'s c-pawn goes, d5 has no pawn neighbour and you can aim at it.'),D(['middlegame'],6)]),
L('structures',3,'backward','Backward pawns',6,[
 S('A backward pawn has been left behind by its neighbours and cannot advance safely. The square in front is weak.','2r2rk1/pp2bppp/3p4/4p3/4P3/2N5/PPP2PPP/3R1RK1 w - - 0 1',['c3d5']),
 M('Occupy the square in front of the d6 pawn.','2r2rk1/pp2bppp/3p4/4p3/4P3/2N5/PPP2PPP/3R1RK1 w - - 0 1',['c3d5'],'Where can no black pawn chase you?','The knight blocks the pawn and cannot be driven off by a pawn.'),
 S('Then pile up on the file. A pawn that cannot move is a target that waits for you.','3r2k1/1p2bppp/p2p4/4p3/4P3/2N5/PPPR1PPP/3R2K1 w - - 0 1',['d2d6']),
 M('Bring a knight to the weak square d5.','3r2k1/1p2bppp/p2p4/4p3/4P3/2N5/PPPR1PPP/3R2K1 w - - 0 1',['c3d5'],'The same square again.','From d5 the knight attacks e7 and keeps the d6 pawn stuck.'),D(['middlegame'],6)]),
L('structures',3,'chains','Pawn chains',6,[
 S('A pawn chain is a diagonal line of pawns guarding each other, and it shapes your plan. The rear pawn, the base, has no pawn guarding it, so it is the weak point.',F('e4 e6 d4 d5 e5'),['d4e5']),
 S('Attack a chain at the base or hit its head. Play on the side your chain points to.',F('e4 e6 d4 d5 e5'),['c7c5']),
 M('Black to move. Attack the base.',F('e4 e6 d4 d5 e5'),['c7c5'],'White\'s base is d4.','...c5 starts wearing down the support of e5.'),
 M('White to move. Support the base with a pawn.',F('e4 e6 d4 d5 e5 c5'),['c2c3'],'Guard d4 with a pawn.','If Black takes on d4, White wants to take back with a pawn.'),
 M('Caro-Kann. Develop the bishop before ...e6 shuts it in.',F('e4 c6 d4 d5 e5'),['c8f5'],'Use the diagonal while it is open.','The bishop gets outside the pawn chain.'),D(['middlegame'],5)]),
L('strategy',3,'weakking','Exploiting a weak king',6,[
 S('A king without its pawns can be checked from many sides. Look for checks that also hit an undefended piece.','8/r4pk1/7p/8/8/8/5PPP/3Q2K1 w - - 0 1'),
 M('Check the king and win the rook.','8/r4pk1/7p/8/8/8/5PPP/3Q2K1 w - - 0 1',['d1d4'],'One square touches g7 and a7 by diagonals.','The king moves and the rook goes.'),
 S('Queen and knight work very well against an exposed king, because the knight covers squares the queen cannot.','7k/5p2/5Np1/8/8/8/3Q1PPP/6K1 w - - 0 1',['d2h6']),
 M('Mate with queen and knight.','7k/5p2/5Np1/8/8/8/3Q1PPP/6K1 w - - 0 1',['d2h6'],'The knight holds g8 and h7.','The queen checks and there is no square left.'),D(['exposedKing'],5),D(['kingsideAttack'],4)]),
L('strategy',3,'knightbishop','Good knight against bad bishop',6,[
 S('A knight can beat a bishop when the pawns are locked: the knight hops over them, while a bishop stuck behind its own pawns can only watch.','6k1/1p1b2pp/p3p3/2NpP3/3P4/8/PP3PPP/6K1 w - - 0 1'),
 M('The knight can reach a pawn the bishop cannot protect. Take it.','4b1k1/1p4pp/p3p3/2NpP3/3P4/8/PP3PPP/6K1 w - - 0 1',['c5b7','c5e6'],'Which black pawns have no defender?','Nothing guards b7 or e6, so the knight simply wins a pawn.'),
 S('Plan: keep their pawns stuck on the bishop\'s colour, put the knight where no pawn can hit it, then bring the king.','6k1/3b1ppp/4p3/3pP3/3P4/5N2/5PPP/6K1 w - - 0 1'),
 M('Put the knight on its best square.','6k1/3b2pp/4p3/3pP3/p2P4/1N6/1P3PPP/6K1 w - - 0 1',['b3c5'],'Look for a square no black pawn can attack.','From c5 the knight hits d7 and e6, and no pawn can chase it.'),D(['knightEndgame'],3),D(['bishopEndgame'],3)]),
L('strategy',3,'bishoppair','The bishop pair',6,[
 S('The bishop pair means you have both bishops, covering both colours. In open positions, with few pawns in the way, they are often worth about half a pawn extra.','4k3/8/8/8/8/8/2BB4/4K3 w - - 0 1'),
 S('To use them, open the position, keep pawns off your bishops\' lines and take squares from the enemy knight.','6k1/pp3ppp/2n5/8/8/4B3/PP2BPPP/6K1 w - - 0 1'),
 M('Black to move. White\'s knight attacks your good bishop. Find the safe retreat.',F('e4 e5 Nf3 Nc6 Bc4 Bc5 d3 d6 Nc3 Nf6 Na4'),['c5b6'],'Step back one square.','The bishop stays on its diagonal. If White takes it, ...axb6 opens the a-file for your rook.'),
 M('White to move. Black\'s knight has jumped to e4, so your bishop on h4 faces the bishop on e7. Trade bishops.',F('d4 d5 c4 e6 Nc3 Nf6 Bg5 Be7 e3 O-O Nf3 h6 Bh4 Ne4'),['h4e7'],'Take on e7.','Bxe7 trades off Black\'s better bishop. The other one is stuck behind the e6 pawn.'),
 S('Giving up a bishop for a knight is fine if you get something for it, such as doubled pawns or a strong square.',F('e4 e5 Nf3 Nc6 Bb5 a6 Bxc6 dxc6')),D(['bishopEndgame'],3),D(['middlegame'],4)]),
L('strategy',3,'queentrade','When to trade queens',5,[
 S('Trade queens when you are material ahead or your king is weaker. Keep them when you attack or are behind.','6k1/5ppp/4p3/3q4/8/8/1B3PPP/3Q2K1 w - - 0 1'),
 M('You have an extra bishop. Make it simple.','6k1/5ppp/4p3/3q4/8/8/1B3PPP/3Q2K1 w - - 0 1',['d1d5'],'Trade the big pieces.','Without queens the extra piece wins comfortably.'),
 S('With the queens off there is much less to attack your king with. A lone rook or minor piece rarely mates.','6k1/5pp1/4p2p/3q4/8/8/5PPP/3QR1K1 w - - 0 1'),
 M('You have a rook for a pawn. Take the queens off.','6k1/5pp1/4p2p/3q4/8/8/5PPP/3QR1K1 w - - 0 1',['d1d5'],'What can Black do without the queen?','Nothing much. Your rook will decide.'),D(['queenEndgame'],4),D(['endgame'],4)]),
L('strategy',3,'rooklift','The rook lift',6,[
 S('A rook can join an attack by going up its file to the third rank and across. That is a rook lift.','5rk1/5ppp/8/7Q/8/8/5PPP/3R2K1 w - - 0 1',['d1d3','d3h3']),
 M('Black to move. The rook has lifted to h3. Stop the mate.','5rk1/5ppp/8/7Q/8/7R/5PPP/6K1 b - - 0 1',['h7h6'],'Move the h-pawn out of the way.','It stops the mate for now, but h6 becomes a new target. That is the power of the lift.'),
 M('The rook has arrived. Finish.','5rk1/5ppp/8/7Q/8/7R/5PPP/6K1 w - - 0 1',['h5h7'],'The rook backs up the queen.','Qxh7 is mate.'),
 S('Before lifting, make sure your back rank stays safe without that rook.','5rk1/5ppp/8/7Q/8/7R/5PPP/6K1 w - - 0 1'),D(['kingsideAttack'],7)]),
L('strategy',3,'tension','Holding the tension',6,[
 S('When pawns can capture each other, that is tension. Taking is often the easy choice and the wrong one.',F('d4 d5 c4 e6 Nc3 Nf6')),
 S('Ask who gains if the capture happens now. Often it is better to develop and let your opponent release it.',F('d4 d5 c4 e6 Nc3 Nf6'),['c4d5']),
 M('Black to move. White\'s bishop has just moved to d3. Take the pawn that makes it move again.',F('d4 d5 c4 e6 Nc3 Nf6 Bg5 Be7 e3 O-O Nf3 Nbd7 Rc1 c6 Bd3'),['d5c4'],'The bishop must now move twice.','Taking on c4 after Bd3 gains a move and frees Black\'s game.'),
 M('Black to move. Here the centre must be dealt with.',F('e4 e5 Nf3 Nc6 Bc4 Bc5 c3 Nf6 d4'),['e5d4'],'The pawn on d4 hits your bishop and your e5 pawn.','Take first. After cxd4, ...Bb4+ saves your bishop with check.'),D(['middlegame'],6)]),
L('structures',3,'breaks','Pawn breaks',6,[
 S('A pawn break is a pawn move that challenges the enemy pawns. It opens lines for your pieces.',F('e4 c6 d4 d5 e5 Bf5 Nf3 e6 Be2'),['c6c5']),
 S('Find your breaks before you develop, then put your pieces where they support them.',F('d4 Nf6 c4 g6 Nc3 Bg7 e4 d6 Nf3 O-O Be2'),['e7e5']),
 M('Black to move. Break White\'s centre.',F('e4 c6 d4 d5 e5 Bf5 Nf3 e6 Be2'),['c6c5'],'Go for d4, the pawn that holds up e5.','The c-pawn challenges the chain and gives Black room.'),
 M('Black to move in the King\'s Indian. Strike in the centre.',F('d4 Nf6 c4 g6 Nc3 Bg7 e4 d6 Nf3 O-O Be2'),['e7e5','c7c5'],'Which pawn can challenge d4?','Both ...e5 and ...c5 hit d4; ...e5 is the usual break here.'),D(['middlegame'],6)]),
L('practical',3,'better','Playing a better position',7,[
 S('When you are ahead, ask what counterplay, ways to hit back, they still have, and remove it. There is no need to hurry.','2r3k1/5pp1/p6p/8/8/1P3N2/P4PPP/2R3K1 w - - 0 1'),
 M('You are a knight up. Trade Black\'s only active piece.','2r3k1/5pp1/p6p/8/8/1P3N2/P4PPP/2R3K1 w - - 0 1',['c1c8'],'Swap the rooks.','With rooks gone the extra knight has nothing to fear.'),
 S('Then stop their passed pawns, bring the king in and only after that push your own.','8/5pk1/6p1/8/8/1pN3P1/5PK1/8 w - - 0 1',['c3a4']),
 M('Move your knight so that it still stops the b-pawn.','8/5pk1/6p1/8/8/1pN3P1/5PK1/8 w - - 0 1',['c3a4','c3d1'],'The knight must keep hold of the pawn\'s path.','Once the pawn is stopped, your king can collect it.'),
 P('Convert the extra knight.','6k1/5ppp/8/8/3N4/8/5PPP/6K1 w - - 0 1','win'),D(['endgame'],4)]),
L('practical',3,'worse','Playing a worse position',7,[
 S('Good defence in a worse position saves many half points. Do not wait to be beaten: trade pawns, keep pieces active and give your opponent chances to go wrong.','8/8/4k3/8/3n4/8/2P2B2/4K3 b - - 0 1'),
 S('With no pawns left, one extra minor piece cannot mate. So trading off every pawn often saves you.','8/8/4k3/8/8/8/5B2/4K3 w - - 0 1'),
 M('Black to move. Only one move draws. Remove the last pawn.','3n4/8/2P4B/8/8/8/K7/5k2 b - - 0 1',['d8c6'],'The knight can reach it.','No pawns are left, so it is a draw.'),
 M('Black to move. The pawn is about to queen.','8/2rP4/8/8/8/1K2k3/8/7B b - - 0 1',['c7d7'],'Is the pawn protected?','With the last pawn gone, White\'s bishop cannot win against your rook.'),
 P('Hold the draw.','3n4/8/2P4B/8/8/8/K7/5k2 b - - 0 1','draw'),D(['defensiveMove'],5)]),
L('practical',3,'swindle','Swindles',6,[
 S('A swindle is a trap set from a lost position. Never resign while there is a stalemate, fork or endless checking to try.','8/8/8/R7/6k1/8/5q2/7K w - - 0 1'),
 S('White\'s king cannot move. If the rook disappears from the board, it is stalemate.','8/8/8/R7/6k1/8/5q2/7K w - - 0 1'),
 M('Offer the rook so that taking it with the king is stalemate.','8/8/8/R7/6k1/8/5q2/7K w - - 0 1',['a5g5'],'Check right beside the king.','If ...Kxg5 it is stalemate.'),
 M('You are far behind. Win the queen with a fork.','2q3k1/5p1p/6p1/3N4/8/8/5PPP/6K1 w - - 0 1',['d5e7'],'A knight check.','The king must move, and Nxc8 then leaves you a knight ahead.'),D(['defensiveMove'],4),D(['fork'],4)]),
L('calculation',3,'candidates','Candidate moves',7,[
 S('Candidate moves are the few moves worth a look. Name them before calculating, then check each in turn, so you do not jump about and miss the best.','2r3k1/5ppp/8/2n1p3/8/5N2/2Q2PPP/6K1 w - - 0 1'),
 S('Two captures are candidates: Qxc5 and Nxe5. Ask of each what Black does next.','2r3k1/5ppp/8/2n1p3/8/5N2/2Q2PPP/6K1 w - - 0 1',['c2c5','f3e5']),
 M('Choose the capture that keeps what it wins.','2r3k1/5ppp/8/2n1p3/8/5N2/2Q2PPP/6K1 w - - 0 1',['f3e5'],'Is c5 really loose?','The knight on c5 is guarded by the rook. The pawn on e5 is not guarded.'),
 M('Can you win the bishop on d4? Count to the end before you take.','3r2k1/5ppp/8/8/3b4/8/3R1PPP/3R2K1 w - - 0 1',['d2d4'],'Two rooks against one.','After ...Rxd4 your other rook takes back and you are a bishop up.'),D(['sacrifice'],4),D(['mateIn2'],4)]),
// ---------- level 4 ----------
L('calculation',4,'visualise','Seeing the board ahead',7,[
 S('Seeing moves ahead in your head is a skill you can train. Go one move at a time, name each square, and note what left and what arrived.',START),
 S('Watch for pieces that have moved in your line but still stand on the real board. They cause most errors.','2rr2k1/5ppp/8/8/8/8/3Q1PPP/3R2K1 w - - 0 1'),
 M('See the whole line first: queen takes, rook takes, then what?','2rr2k1/5ppp/8/8/8/8/3Q1PPP/3R2K1 w - - 0 1',['d2d8'],'Picture d8 after two captures.','After ...Rxd8 your rook recaptures with mate.'),
 M('Picture this: the knight is on e5, your bishop has just checked on f7 and the king is on e7. Mate it.',F('e4 e5 Nf3 d6 Bc4 Bg4 Nc3 g6 Nxe5 Bxd1 Bxf7+ Ke7'),['c3d5'],'Which knight can join?','Nd5 is mate, the end of Legal\'s trap.'),D(['mateIn3'],8)]),
L('structures',4,'hangingpawns','Hanging pawns',6,[
 S('Two pawns side by side with no friends on the files next to them are called hanging. They can be strong or weak.','2r2rk1/p4ppp/5n2/2pp4/8/2N3P1/PP2PPBP/2RR2K1 w - - 0 1'),
 S('Side by side they control many squares. Attack them with pieces, or with a pawn that makes one advance.','2rq1rk1/pb3ppp/5n2/2pp4/8/1PN1P1P1/PB3PBP/2RQ1RK1 w - - 0 1',['e3e4']),
 M('Three of your pieces hit d5 and only one defends it. Take it.','2r2rk1/p4ppp/5n2/2pp4/8/2N3P1/PP2PPBP/2RR2K1 w - - 0 1',['c3d5','g2d5'],'Count again.','White wins a pawn and c5 becomes weak.'),
 M('Hit the pair. Break with a pawn or win one.','2r3k1/p4ppp/8/2pp4/8/1P2P1P1/P4PBP/2R3K1 w - - 0 1',['b3b4','g2d5'],'Look at c5 and d5.','Once one pawn goes or advances, the two stop working as a pair.'),D(['middlegame'],6)]),
L('strategy',4,'colours','Weak colour squares',6,[
 S('Weak squares are ones your pawns cannot guard. When your pawns stand on one colour and the bishop for the other is gone, that other colour is weak.','5rk1/5p1p/4p1p1/8/8/8/5PPP/2B3K1 w - - 0 1'),
 S('Black\'s pawns cannot guard the dark squares f6, g7 and h6. Queen and bishop love to sit there.','5rk1/5p1p/5Qp1/8/8/8/5PPP/2B3K1 w - - 0 1',['c1h6']),
 M('Bring the bishop in to back up the queen.','5rk1/5p1p/5Qp1/8/8/8/5PPP/2B3K1 w - - 0 1',['c1h6','c1b2'],'Threaten mate on g7.','Mate on g7 is coming and no black piece can guard it.'),
 M('Both pieces are in place. Finish.','5rk1/5p1p/5QpB/8/8/8/5PPP/6K1 w - - 0 1',['f6g7'],'The bishop guards the square next to the king.','Qg7 is mate on a dark square.'),
 S('To defend, keep the bishop that covers your weak colour, or put other pawns on squares of that colour.','5rk1/5pbp/6p1/8/8/8/5PPP/2B3K1 w - - 0 1'),D(['kingsideAttack'],4),D(['middlegame'],4)]),
L('endgames',4,'triangle','Triangulation',8,[
 S('Triangulation is your king walking in a triangle to reach the same position with the other side to move. It wins endings where their every move does harm.','8/1p6/1Pk5/2P5/3K4/8/8/8 b - - 0 1'),
 S('Here Black to move must give way and White wins. The same position with White to move needs a detour.','8/1p6/1Pk5/2P5/3K4/8/8/8 w - - 0 1',['d4c4','c4d3','d3d4']),
 M('Come back to the key square. Only one move wins.','8/1p6/1Pk5/2P5/4K3/8/8/8 w - - 0 1',['e4d4'],'Face the black king so that Black must move.','Now it is Black\'s turn and the king has to step aside.'),
 M('White to move. Start the triangle.','8/1p6/1Pk5/2P5/3K4/8/8/8 w - - 0 1',['d4c4'],'Step aside while keeping the c5 pawn protected.','Next comes d3 or d4, and Black has no matching triangle.'),
 P('Win it against the engine.','8/1p6/1Pk5/2P5/3K4/8/8/8 w - - 0 1','win'),D(['pawnEndgame'],5)]),
L('endgames',4,'rookbehind','Rooks and passed pawns',8,[
 S('Rooks belong behind passed pawns, yours or theirs. A rook behind gains space as the pawn advances.','8/8/3rk3/P7/2K5/8/1R6/8 w - - 0 1',['b2a2']),
 M('Bring the rook behind your pawn.','8/8/3rk3/P7/2K5/8/1R6/8 w - - 0 1',['b2a2'],'Which file?','From a2 the rook supports every step the pawn takes.'),
 S('A rook in front of its own pawn is stuck: the moment it leaves, the pawn falls.','R7/6k1/P7/8/8/8/r5K1/8 w - - 0 1'),
 M('Black to move. Get behind the passed pawn.','8/8/8/P7/3r3k/8/K1R5/8 b - - 0 1',['d4a4'],'The same rule works for the defender. Look for a check.','From a4 the rook checks and then stays behind the pawn.'),
 S('Behind the pawn, the defending rook moves freely while the other rook must stay on guard.','R7/6k1/P7/8/8/8/r5K1/8 w - - 0 1',['a2a6']),D(['rookEndgame'],8)]),
L('endgames',4,'cutoff','Cutting off the king',8,[
 S('A rook can fence the enemy king off by holding a file or rank. The king cannot cross it to help against your pawn.','8/5k2/8/8/2KP4/8/6r1/7R w - - 0 1',['h1e1']),
 M('Keep the black king away from your pawn. Only one move wins.','8/5k2/8/8/2KP4/8/6r1/7R w - - 0 1',['h1e1'],'Take a file between the king and the pawn.','On e1 the rook stops the king coming closer.'),
 S('With the king cut off, bring your own king up and escort the pawn. Do not push it alone.','8/5k2/8/8/2KP4/8/6r1/4R3 w - - 0 1'),
 M('Fence the king off again, on a different file.','7k/8/8/2r5/8/3K1R2/4P3/8 w - - 0 1',['f3g3'],'Which file keeps the king furthest back?','The king is stuck on the h-file while your pawn advances.'),
 S('For the defender the lesson is reversed: keep your king in front of the pawn before a rook can cut it off.','8/5k2/8/8/2KP4/8/6r1/4R3 b - - 0 1'),D(['rookEndgame'],8)]),
L('endgames',4,'queenpawn','Queen against a pawn',8,[
 S('A queen beats a centre pawn about to promote by checking and pinning until the king must stand in front of it.','8/1K6/8/8/8/8/3pk3/7Q w - - 0 1'),
 S('Each time the king blocks its own pawn, you gain a free move to bring your king closer. Repeat until it arrives.','8/1K6/8/8/8/6Q1/3p4/3k4 w - - 0 1',['b7c6']),
 M('Stop the pawn promoting and keep checking.','8/1K6/8/8/8/8/3pk3/6Q1 w - - 0 1',['g1g4','g1h2','g1g2'],'Find a check that keeps an eye on d2 or d1.','The king has to move and you keep control.'),
 M('Black wants to promote. Stop it with a check or a pin.','8/1K6/8/8/8/8/3p2Q1/2k5 w - - 0 1',['g2c6','g2g5'],'Check, or pin the pawn to the king.','Black gets no time to make a queen.'),
 S('With a rook or bishop pawn on the seventh, stalemate tricks can draw if your king is far away.','8/1K6/8/8/8/8/p1Q5/k7 b - - 0 1'),
 P('Win with the queen.','8/1K6/8/8/8/8/3pk3/7Q w - - 0 1','win'),D(['queenEndgame'],4)]),
L('endgames',4,'queenend','Queen endings',8,[
 S('In queen endings a far advanced passed pawn and a safe king matter more than extra pawns.','8/1P6/3q4/8/8/8/6k1/3KQ3 w - - 0 1'),
 S('To escape checks, block with your queen and give check at the same time. That is a cross-check.','8/1P5Q/4k3/8/2q2K2/8/8/8 w - - 0 1',['h7e4']),
 M('You are in check. Answer it with a check of your own.','8/1P5Q/4k3/8/2q2K2/8/8/8 w - - 0 1',['h7e4'],'Block on a square that also checks e6.','Black must deal with the check, and the b-pawn then queens.'),
 M('The pawn is one step away. Find the block that wins.','8/1P6/3q4/8/8/8/6k1/3KQ3 w - - 0 1',['e1d2'],'Block the check and check the king.','The queens must come off or the king must move, and your pawn decides.'),
 S('When you are the one defending, keep checking from far away and keep your king off lines that allow a cross-check.','8/1P6/3q4/8/8/8/6k1/3KQ3 w - - 0 1'),D(['queenEndgame'],8)]),
L('endgames',4,'minorend','Bishop against a pawn',7,[
 S('A bishop can stop a passed pawn from far away, as long as it controls one square on the pawn\'s path.','8/8/8/8/5K2/p7/8/1k1B4 w - - 0 1',['d1b3']),
 M('Only one move stops the a-pawn.','8/8/8/8/5K2/p7/8/1k1B4 w - - 0 1',['d1b3'],'Get onto the diagonal that covers a2.','From b3 the bishop covers a2, and it can slide along that diagonal if attacked.'),
 M('The g-pawn is about to queen. Catch it.','8/8/5B2/8/8/K4k2/6p1/8 w - - 0 1',['f6d4'],'Which square lets the bishop control g1?','From d4 the bishop covers g1.'),
 M('Only one bishop move covers g1 in time.','8/1k6/8/2K5/8/8/6p1/4B3 w - - 0 1',['e1f2'],'Cover g1.','The bishop holds the queening square.'),
 S('One minor piece cannot mate alone. So if the last pawn goes, the game is drawn.','8/8/4k3/8/8/8/5B2/4K3 w - - 0 1'),D(['bishopEndgame'],6)]),
L('endgames',4,'knightend','Knight endings',7,[
 S('Knight endings play like pawn endings: an active king and a far passed pawn count for a great deal.','8/pp3pk1/4n1p1/8/8/1N4P1/PP3PK1/8 w - - 0 1'),
 S('A knight is slow to cross the board and struggles most against a rook\'s pawn. Plan its route early.','k7/3N4/8/8/8/p7/4K3/8 w - - 0 1'),
 M('Stop the a-pawn. Only one knight move draws.','k7/3N4/8/8/8/p7/4K3/8 w - - 0 1',['d7c5'],'Find a route to the squares in front of the pawn.','From c5 the knight can meet ...a2 in time.'),
 M('Again, one move holds. Use a check.','8/8/2N5/3K4/8/pk6/8/8 w - - 0 1',['c6d4'],'A check gains the time you need.','The check lets the knight reach the pawn.'),
 S('Before trading knights, check the pawn ending that is left. Count the pawns and compare the kings.','8/pp3pk1/4n1p1/8/8/1N4P1/PP3PK1/8 w - - 0 1'),D(['knightEndgame'],8)]),
L('endgames',4,'oppbishops','Opposite-coloured bishops',7,[
 S('Opposite-coloured bishops means each side has one, on different colours. Such endings are often drawn: the defender blockades on squares the other bishop can never touch.','2b5/8/4k3/8/3PP3/4K3/5B2/8 w - - 0 1'),
 S('Even two extra pawns may not win. To defend, use your bishop\'s colour: hold the squares in front of the pawns.','8/3k1P2/8/5K2/6P1/8/8/2b2B2 b - - 0 1'),
 M('Black to move and draw. Stop the f-pawn.','8/3k1P2/8/5K2/6P1/8/8/2b2B2 b - - 0 1',['d7e7'],'Put the king next to the pawn.','The king holds the queening square and the draw.'),
 M('Black to move. One pawn can go.','8/8/2P5/6K1/1P6/8/6bB/4k3 b - - 0 1',['g2c6'],'Count which capture holds.','With one pawn left and the right blockade, the game is drawn.'),
 S('With queens or rooks still on, opposite bishops help the attacker, because one bishop cannot be opposed.','r4rk1/5ppp/8/3b4/3B4/8/5PPP/R4RK1 w - - 0 1'),D(['bishopEndgame'],8)]),
// ---------- level 5 ----------
L('endgames',5,'breakthrough','The pawn breakthrough',6,[
 S('Three pawns facing three can force one through, if the enemy king is far away.','7k/ppp5/8/PPP5/8/8/8/7K w - - 0 1'),
 M('Find the sacrifice that starts it.','7k/ppp5/8/PPP5/8/8/8/7K w - - 0 1',['b5b6'],'Start in the middle.','Whichever pawn takes, another sacrifice follows.'),
 M('Black took with the a-pawn. Continue.','7k/1pp5/1p6/P1P5/8/8/8/7K w - - 0 2',['c5c6'],'Deflect the b7 pawn.','After ...bxc6 the a-pawn cannot be caught.'),
 P('Break through and win.','7k/ppp5/8/PPP5/8/8/8/7K w - - 0 1','win'),D(['pawnEndgame'],5)]),
L('endgames',5,'reti','Two aims with one king move',7,[
 S('A king moving diagonally can be as fast as one going straight. So it can chase a pawn and help its own at once.','7K/8/k1P5/7p/8/8/8/8 w - - 0 1',['h8f6']),
 M('White looks lost. Start the diagonal walk.','7K/8/k1P5/7p/8/8/8/8 w - - 0 1',['h8g7'],'Head towards both pawns.','This is Reti\'s study of 1921. The king heads for Black\'s pawn and its own at once.'),
 M('The h-pawn advanced. Keep the double aim.','8/6K1/k1P5/8/7p/8/8/8 w - - 0 2',['g7f6'],'One more diagonal step.','Now the king can catch the h-pawn or support the c-pawn.'),
 P('Save the draw.','7K/8/k1P5/7p/8/8/8/8 w - - 0 1','draw'),D(['pawnEndgame'],5)]),
L('endgames',5,'saavedra','The Saavedra position',8,[
 S('The Saavedra position is a famous puzzle ending. It shows why you must check for stalemate, and remember that a pawn can become less than a queen.','8/8/1KP5/3r4/8/8/8/k7 w - - 0 1'),
 M('White to move and win. Start the pawn.','8/8/1KP5/3r4/8/8/8/k7 w - - 0 1',['c6c7'],'Push.','Black\'s only hope now is to check the king.'),
 S('After checks from d6, d5, d4 and d3, the king reaches c2. Black then plays ...Rd4, setting a stalemate trap.','8/2P5/8/8/3r4/8/2K5/k7 w - - 0 1'),
 M('A new queen allows ...Rc4+ and stalemate. Find better.','8/2P5/8/8/3r4/8/2K5/k7 w - - 0 1',['c7c8r'],'Promote to something weaker.','A rook threatens Ra8+, and there is no stalemate.'),
 P('Win it from the start.','8/8/1KP5/3r4/8/8/8/k7 w - - 0 1','win'),D(['promotion'],4)]),
L('endgames',5,'vancura','The Vancura defence',8,[
 S('The Vancura defence saves a draw against rook and a-pawn. When the stronger rook is stuck in front of its pawn, attack the pawn from the side.','R7/6k1/P4r2/8/1K6/8/8/8 b - - 0 1'),
 S('Keep your king on g7 or h7. When the white king protects the pawn, check it from the side.','R7/6k1/P4r2/1K6/8/8/8/8 b - - 0 1',['f6f5']),
 M('The white king now guards a6. Start checking.','R7/6k1/P4r2/1K6/8/8/8/8 b - - 0 1',['f6f5'],'Check along the rank.','The king has to step away, and you can go back to watching the pawn.'),
 M('Get the rook to its ideal rank.','R7/6k1/P2K4/8/8/5r2/8/8 b - - 0 1',['f3f6'],'Check the king from the sixth rank.','From there the rook attacks a6 again once the king moves.'),
 P('Hold the draw.','R7/6k1/P4r2/8/1K6/8/8/8 b - - 0 1','draw'),D(['rookEndgame'],5)]),
L('endgames',5,'tempo','Spare pawn moves',7,[
 S('In pawn endings a spare pawn move is a weapon. It passes the turn when your opponent would rather not move.','8/8/8/3pK3/2kP4/8/7P/8 w - - 0 1'),
 S('Here each king guards a pawn and attacks the other. Whoever must move away loses.','8/8/8/3pK3/2kP4/8/8/8 w - - 0 1'),
 M('Use the h-pawn. Only one move wins.','8/8/6p1/3pK3/2kP4/8/7P/8 w - - 0 1',['h2h4'],'One square or two? Think about what ...g5 would do.','h4 holds back ...g5, and Black soon has to give way.'),
 M('Black gave way. Collect the reward.','8/8/6p1/3pK3/3P3P/2k5/8/8 w - - 0 2',['e5d5'],'Which pawn was the king guarding?','The d5 pawn falls and White\'s d-pawn runs.'),
 S('So do not use up spare pawn moves early. Keep one in hand until the kings meet.','8/8/8/3pK3/2kP4/8/7P/8 w - - 0 1'),D(['zugzwang'],7)]),
L('endgames',5,'rookbishop','Rook against bishop',8,[
 S('Rook against bishop is usually a draw. Run your king to a corner that your bishop cannot cover.','7k/1R6/6K1/8/2b5/8/8/8 b - - 0 1'),
 S('This bishop moves on light squares, so h8, a dark square, is the safe corner. The bishop can block on g8.','3R3k/8/6K1/8/2b5/8/8/8 b - - 0 1',['c4g8']),
 M('Black is in check. Find the only move.','3R3k/8/6K1/8/2b5/8/8/8 b - - 0 1',['c4g8'],'Block.','The bishop on g8 shields the king and White cannot break through.'),
 M('Black to move. Reach safety before the rook gets in.','6k1/8/6K1/8/2b5/8/8/3R4 b - - 0 1',['c4f7','g8h8','g8f8'],'Head for the dark corner, or block with check.','The king is not driven into the wrong corner.'),
 S('Here the bishop moves on dark squares, so h8 is the wrong corner. White\'s rook and king mate by force.','5b1k/R7/6K1/8/8/8/8/8 b - - 0 1'),D(['endgame'],5)])
];
