import { Chess } from 'chess.js';
// Steps: say (text+fen+arrows) | move (find a move) | drill (real puzzles by theme) | play (play out vs engine)
const S=(text,fen,arrows)=>({k:'say',text,fen,arrows}); const M=(text,fen,best,hint,why)=>({k:'move',text,fen,best,hint,why});
const D=(themes,n=5)=>({k:'drill',themes,n}); const P=(text,fen,goal)=>({k:'play',text,fen,goal});
// F(moves) gives the position after real opening moves.
const F=(line)=>{const c=new Chess();for(const m of line.split(' '))c.move(m);return c.fen()};
const START='rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';
export default [
{level:1,id:'value',title:'What pieces are worth',mins:4,steps:[
 S('Pawn 1, knight 3, bishop 3, rook 5, queen 9. Every trade is a comparison of these numbers.',START),
 S('Before each capture, ask two things. What do I take? What can take me back?','4k3/8/2p5/3n4/8/8/8/3RK3 w - - 0 1',['d1d5','c6d5']),
 M('White to move. One black piece is free. Take it.','4k3/8/2p5/3n4/8/6b1/8/3RK1R1 w - - 0 1',['g1g3'],'One target is protected by a pawn. The other has no defender.','The bishop was giving check and had no defender. The knight is guarded by a pawn.'),D(['hangingPiece'],6)]},
{level:1,id:'safety',title:'The blunder check',mins:5,steps:[
 S('Most games below 1200 are lost to one-move mistakes. A ten second habit removes most of them.',START),
 S('Before you move, look for every check, capture and threat your opponent has. After you choose a move, look again.','r1bqkbnr/pppp1ppp/2n5/4p2Q/2B1P3/8/PPPP1PPP/RNB1K1NR b KQkq - 3 3',['h5f7','c4f7']),
 M('Black to move. White threatens mate on f7. Block the queen with a pawn.','r1bqkbnr/pppp1ppp/2n5/4p2Q/2B1P3/8/PPPP1PPP/RNB1K1NR b KQkq - 3 3',['g7g6','d8e7','d8f6'],'Which pawn can attack the queen?','The mate on f7 is stopped. With ...g6, White must also move the queen again.'),D(['hangingPiece','defensiveMove'],5)]},
{level:1,id:'mate1',title:'Checkmate patterns',mins:6,steps:[
 S('Checkmate means the king is attacked and cannot move, block or capture.','R5k1/5ppp/8/8/8/8/8/6K1 b - - 0 1',['a8g8']),
 M('The king is trapped by its own pawns. Finish it.','6k1/5ppp/8/8/8/8/8/R5K1 w - - 0 1',['a1a8'],'Use the back rank.','This is the back-rank mate, on the last row. In your own games, a move like h3 gives your king a way out.'),
 M('Bring the queen in with your king\'s support.','7k/8/6K1/8/8/8/8/1Q6 w - - 0 1',['b1b8'],'Look for a check the king cannot leave.','Your king takes away the escape squares.'),D(['mateIn1'],8)]},
{level:1,id:'opening101',title:'Opening principles',mins:4,steps:[
 S('Three jobs: control the centre, develop your knights and bishops, castle.','r1bqk1nr/pppp1ppp/2n5/2b1p3/2B1P3/5N2/PPPP1PPP/RNBQK2R w KQkq - 4 4',['e1g1']),
 M('White to move. Get the king safe.','r1bqk1nr/pppp1ppp/2n5/2b1p3/2B1P3/5N2/PPPP1PPP/RNBQK2R w KQkq - 4 4',['e1g1'],'Move the king two squares towards the rook.','Castling does two jobs in one move: king safe, rook active.'),
 S('Avoid three habits: moving the same piece twice, bringing the queen out early, and pushing edge pawns.',START),D(['opening'],5)]},
{level:1,id:'kq',title:'King and queen mate',mins:6,steps:[
 S('King and queen can always force mate on a lone king. The queen fences the king into a shrinking box of squares, then your king comes up to help, because the queen cannot mate alone.','8/8/8/4k3/8/8/8/3QK3 w - - 0 1'),
 S('The danger is stalemate. If the king has no legal move and is not in check, the game is a draw.','7k/8/6Q1/8/8/8/8/4K3 b - - 0 1'),
 P('Checkmate the engine.','8/8/8/4k3/8/8/8/3QK3 w - - 0 1','win')]},
{level:1,id:'kr',title:'King and rook mate',mins:8,steps:[
 S('King and rook can always force mate on a lone king. The rook fences the enemy king into part of the board, and your king helps push it to the edge.','8/8/8/3k4/8/8/8/R3K3 w Q - 0 1'),
 M('The kings face each other. Give the mate.','3k4/8/3K4/8/8/8/8/7R w - - 0 1',['h1h8'],'Check along the last rank.','Kings facing each other is called opposition. It makes the mate possible.'),
 P('Checkmate the engine.','8/8/8/3k4/8/8/8/R3K3 w Q - 0 1','win')]},
{level:2,id:'fork',title:'Forks',mins:6,steps:[
 S('A fork attacks two things at once. Usually only one of them can be saved.','r3k3/2N5/8/8/8/8/8/4K3 b q - 0 1',['c7a8','c7e8']),
 M('Find the knight fork.','r3k3/8/8/3N4/8/8/PP6/4K3 w q - 0 1',['d5c7'],'Look for a knight check that also hits the rook.','A knight fork with check is very strong, because the check must be answered first.'),D(['fork'],8)]},
{level:2,id:'pin',title:'Pins and skewers',mins:6,steps:[
 S('A pinned piece shields something more valuable. If it shields the king, it cannot move off the line at all.','4k3/8/4n3/8/8/8/8/4RK2 w - - 0 1',['e1e8']),
 S('A skewer is the reverse. The valuable piece is in front, moves away, and the one behind falls.','q7/8/8/3k4/8/8/6B1/6K1 b - - 0 1',['g2a8']),D(['pin'],5),D(['skewer'],4)]},
{level:2,id:'discovered',title:'Discovered attacks',mins:5,steps:[
 S('A discovered attack is one piece stepping aside so the piece behind it attacks. The piece that moved can make its own threat too, and it is hard to meet both.','3qk3/8/8/8/3B4/8/8/3RK3 w - - 0 1',['d1d8']),
 S('Double check is both pieces checking at once. The king must move, as nothing can block or capture two attackers.','4k3/8/8/8/4N3/8/8/4RK2 w - - 0 1',['e4f6','e1e8']),D(['discoveredAttack'],6),D(['doubleCheck'],2)]},
{level:2,id:'mate2',title:'Mate in two',mins:7,steps:[
 S('Mate in two is your move, their reply, then mate. Try the most forcing moves first: checks, then captures, then threats. For each check, list every legal reply.','r5k1/5ppp/8/8/8/8/3R1PPP/3R2K1 w - - 0 1'),M('Find the first move of the mate in two.','r5k1/5ppp/8/8/8/8/3R1PPP/3R2K1 w - - 0 1',['d2d8'],'Your rooks are lined up on one file. Which square can they both reach?','Black must capture, and your second rook recaptures with mate.'),D(['mateIn2'],8)]},
{level:2,id:'kp',title:'King and pawn endings',mins:8,steps:[
 S('Many games come down to a king and pawn. The key idea is opposition: when kings face each other with one square between them, the side not to move has the advantage.','4k3/8/4K3/4P3/8/8/8/8 w - - 0 1'),
 M('White to move and win. Lead with the king, not the pawn.','4k3/8/8/4K3/4P3/8/8/8 w - - 0 1',['e5e6','e5d6','e5f6'],'Get your king in front of your pawn.','Your king is now ahead of the pawn and controls the squares it needs to promote.'),
 P('Now promote the pawn against the engine.','4k3/8/8/4K3/4P3/8/8/8 w - - 0 1','win'),
 P('Defend this one. Stay in front of the pawn and take the opposition.','8/8/8/4k3/8/8/4P3/4K3 b - - 0 1','draw'),D(['pawnEndgame'],4)]},
{level:3,id:'defender',title:'Removing the defender',mins:6,steps:[
 S('If a piece is guarded once, attack the guard. Capture it, chase it or lure it away.','3r2k1/5ppp/8/8/8/8/5PPP/3RR1K1 w - - 0 1',['d1d8']),
 M('The rook on d8 is the only guard of the back rank. Remove it.','3r2k1/5ppp/8/8/8/8/5PPP/3RR1K1 w - - 0 1',['d1d8'],'Capture the guard.','With its only guard gone, the back rank collapses and it is mate.'),D(['deflection'],4),D(['capturingDefender','attraction'],5)]},
{level:3,id:'activity',title:'Your worst piece',mins:5,steps:[
 S('With no tactics on the board, find your least active piece and improve it. This one question solves most quiet positions.','r2q1rk1/ppp2ppp/2npbn2/4p3/2B1P3/2NP1N1P/PPP2PP1/R1BQ1RK1 w - - 0 9'),
 S('Rooks belong on open files. Knights like protected central squares. Bishops like long, open diagonals.','r1bq1rk1/pp3ppp/2n1pn2/3p4/3P4/2N1PN2/PP3PPP/R1BQ1RK1 w - - 0 10'),D(['middlegame','quietMove'],6)]},
{level:3,id:'structure',title:'Pawn structure',mins:6,steps:[
 S('Pawns never move back, so their weaknesses last. Doubled (two on a file), isolated (no neighbour) and backward (left behind) pawns become targets.','4k3/pp3ppp/8/3p4/8/8/PP3PPP/4K3 w - - 0 1'),
 S('An isolated pawn gives open lines but needs piece protection. Against it, block it, trade pieces, then attack it.','r1bq1rk1/pp2bppp/2n1pn2/8/3P4/2N2N2/PP2BPPP/R1BQ1RK1 b - - 0 10',['f6d5']),
 S('A passed pawn has no enemy pawn able to stop it. Passed pawns must be pushed, or blocked if they belong to your opponent.','4k3/8/8/3P4/8/8/5PPP/6K1 w - - 0 1'),D(['advancedPawn','promotion'],6)]},
{level:3,id:'attack',title:'Attacking the king',mins:7,steps:[
 S('Attacking the king can win outright, but needs force. You usually want more attackers than defenders, so count them before you sacrifice, or give up material.','r1bq1rk1/ppp2ppp/2n1pn2/3p4/1b1P4/2NBPN2/PPP2PPP/R1BQ1RK1 w - - 0 8',['d3h7']),
 S('Kings castled on opposite sides make it a race. Every pawn move against the enemy king should gain time.','r1bq1rk1/pp2ppbp/2np1np1/8/3NP3/2N1BP2/PPPQ2PP/2KR1B1R b - - 0 9'),D(['kingsideAttack','exposedKing'],7)]},
{level:3,id:'rook1',title:'Lucena and Philidor',mins:10,steps:[
 S('Rook and pawn against rook comes up again and again. Two positions unlock it: Lucena shows how to win, Philidor how to draw.','1K1k4/1P6/8/8/8/8/r7/2R5 w - - 0 1'),
 S('Lucena: use the rook on the fourth rank as a shield for your king. This is called building a bridge.','1K1k4/1P6/8/8/8/8/r7/2R5 w - - 0 1'),
 P('Win the Lucena position.','3K4/3P1k2/8/8/8/8/2r5/4R3 w - - 0 1','win'),
 S('Philidor: keep your rook on your third rank until the pawn steps there. Then check from behind.','4k3/8/r7/3KP3/8/8/8/7R b - - 0 1'),
 P('Hold the Philidor draw.','4k3/8/r7/3KP3/8/8/8/7R b - - 0 1','draw'),D(['rookEndgame'],4)]},
{level:4,id:'calc',title:'Calculating clearly',mins:8,steps:[
 S('Calculating is seeing moves ahead. Pick two or three moves, follow each once, checks and captures first, and stop when nothing more can be taken or checked.','r1bqr1k1/pp3ppp/2n2n2/2bp4/8/2NBPN2/PP3PPP/R1BQ1RK1 w - - 0 11'),
 S('At the end of each line, ask what your opponent can do next. Most calculation errors come from stopping one move early.','r1bqr1k1/pp3ppp/2n2n2/2bp4/8/2NBPN2/PP3PPP/R1BQ1RK1 w - - 0 11'),D(['mateIn3','sacrifice'],8)]},
{level:4,id:'intermezzo',title:'In-between moves',mins:6,steps:[
 S('An in-between move comes before an expected recapture. Taking back is not forced, so first look for a stronger threat, especially a check.','r1bqkb1r/pppp1ppp/2n2n2/4p3/2B1P3/5N2/PPPP1PPP/RNBQ1RK1 b kq - 5 4'),D(['intermezzo'],6),D(['clearance','interference'],3)]},
{level:4,id:'defence',title:'Defending bad positions',mins:7,steps:[
 S('Bad positions can often be saved by active defence. Trade attackers, give material back if needed, and make every threat cost them time. Waiting usually loses.','r4rk1/ppp2ppp/8/8/8/8/PPP2PPP/R4RK1 w - - 0 1'),D(['defensiveMove'],8)]},
{level:4,id:'endstrat',title:'Endgame strategy',mins:8,steps:[
 S('The endgame, with most pieces gone, plays by new rules. Use your king as soon as the queens leave: there it fights like a piece worth about four points.','8/5pk1/6p1/8/8/6P1/5PK1/8 w - - 0 1'),
 S('One weakness can usually be held. Create a second on the other side of the board and the defender runs out of moves.','8/pp3pk1/6p1/8/8/6P1/PP3PK1/8 w - - 0 1'),D(['bishopEndgame'],3),D(['knightEndgame'],3),D(['queenEndgame'],3)]},
{level:5,id:'quiet',title:'Quiet killer moves',mins:8,steps:[
 S('A quiet move is not a check or a capture, yet it can be the strongest. Look for moves that create a threat with no defence.','r1bqr1k1/pp3ppp/2n2n2/2bp4/8/2NBPN2/PP3PPP/R1BQ1RK1 w - - 0 11'),D(['quietMove'],8)]},
{level:5,id:'zugzwang',title:'Zugzwang',mins:8,steps:[
 S('Zugzwang means you must move, and every move makes things worse. It decides many pawn endings.','8/8/8/3pK3/2kP4/8/8/8 w - - 0 1'),
 S('In this position, whoever must move loses their pawn. That is called mutual zugzwang.','8/8/8/3pK3/2kP4/8/8/8 w - - 0 1'),D(['zugzwang'],7)]},
{level:1,id:'trade',title:'When to trade',mins:4,steps:[
 S('Ahead in material? Trade pieces, not pawns. Fewer pieces make your extra one count for more.','6k1/5ppp/4p3/3q4/8/3Q4/5PPP/R5K1 w - - 0 1',['d3d5']),
 M('You are a rook for a pawn ahead. Simplify.','6k1/5ppp/4p3/3q4/8/3Q4/5PPP/R5K1 w - - 0 1',['d3d5'],'Which trade removes Black\'s only active piece?','Without queens Black has nothing to hit back with. If Black takes back, Ra8 is even mate.'),
 S('Behind in material? Do the opposite. Keep pieces, trade pawns and look for complications.','6k1/5ppp/4p3/3q4/8/3Q4/5PPP/R5K1 b - - 0 1'),D(['hangingPiece','endgame'],5)]},
{level:1,id:'convert',title:'Winning a won game',mins:8,steps:[
 S('Being ahead is not the end. Use three steps: stop threats, trade pieces, then push a pawn or give mate.','6k1/5ppp/8/8/8/8/5PPP/3R2K1 w - - 0 1'),
 P('You are a rook up. Win it.','8/5ppk/7p/8/8/7P/5PP1/3R2K1 w - - 0 1','win')]},
{level:2,id:'enemyidea',title:'What does my opponent want?',mins:5,steps:[
 S('After every move your opponent makes, ask why they played it. Look for the threat before you look at your own plans.',F('e4 e5 Nf3 Nc6 Bc4 Nf6 Ng5'),['g5f7','c4f7']),
 M('White attacks f7 twice. Block the bishop and attack it in the same move.',F('e4 e5 Nf3 Nc6 Bc4 Nf6 Ng5'),['d7d5'],'Which pawn can shut the diagonal and hit the bishop?','The pawn blocks the bishop, opens your own c8 bishop and gains space.'),D(['defensiveMove'],6)]},
{level:2,id:'luft',title:'Back-rank safety',mins:5,steps:[
 S('A back-rank mate traps your king on your first row. Three unmoved pawns in front of it can become a cage, and one small pawn move opens a door.','6k1/5ppp/8/8/8/2r5/5PPP/3R2K1 w - - 0 1',['d1d8']),
 M('Black forgot to open a door. Punish it.','6k1/5ppp/8/8/8/2r5/5PPP/3R2K1 w - - 0 1',['d1d8'],'Is anything guarding the back rank?','One quiet move like ...h6 earlier would have saved Black.'),D(['backRankMate'],7)]},
{level:2,id:'trap',title:'Trapping pieces',mins:5,steps:[
 S('A piece with no safe square is as good as lost. Pawns are the best trappers, because any piece is worth more than a pawn.','2k5/Bpp2ppp/8/8/8/8/5PPP/6K1 b - - 0 1',['b7b6']),
 M('The bishop has gone too deep. Close the door.','2k5/Bpp2ppp/8/8/8/8/5PPP/6K1 b - - 0 1',['b7b6'],'Which pawn move takes away the way out?','The b8 square is covered too, so your king walks to b7 and collects the bishop.'),D(['trappedPiece'],7)]},
{level:3,id:'files',title:'Open files and the seventh rank',mins:6,steps:[
 S('An open file, one with no pawns, is where a rook does most. Take it first and your opponent has to react to you.','r4rk1/pp3ppp/4p3/3p4/3P4/4P3/PP3PPP/R4RK1 w - - 0 1',['a1c1']),
 M('One file is fully open. Claim it.','r4rk1/pp3ppp/4p3/3p4/3P4/4P3/PP3PPP/R4RK1 w - - 0 1',['a1c1','f1c1'],'Which file has no pawns at all?','Now you can double rooks or invade.'),
 S('The seventh rank is the prize. A rook there attacks pawns from the side and traps the king.','r5k1/p4pp1/7p/8/8/7P/PP3PP1/2R3K1 w - - 0 1',['c1c7']),
 M('Invade.','r5k1/p4pp1/7p/8/8/7P/PP3PP1/2R3K1 w - - 0 1',['c1c7'],'Go to the row where the pawns started.','Black\'s rook now has to babysit the a-pawn.'),D(['rookEndgame'],5)]},
{level:3,id:'outpost',title:'Outposts and weak squares',mins:6,steps:[
 S('A square that no enemy pawn can ever attack is an outpost. A knight there can be a very strong piece.','r2q1rk1/pp3ppp/3pbn2/4p3/4P3/2N1BP2/PPP3PP/R2Q1RK1 w - - 0 1',['c3d5']),
 S('Black has no c-pawn and the e-pawn has passed d5. No black pawn can ever attack it.','r2q1rk1/pp2bppp/3p1n2/4p3/4P3/2N1BP2/PPP3PP/R2Q1RK1 w - - 0 1',['c3d5']),
 M('Put a knight on the outpost.','r2q1rk1/pp2bppp/3p1n2/4p3/4P3/2N1BP2/PPP3PP/R2Q1RK1 w - - 0 1',['c3d5'],'Which square can no black pawn attack?','If Black trades knights, you recapture and keep a strong grip on the centre.'),D(['middlegame','fork'],5)]},
{level:3,id:'bishops',title:'Good and bad bishops',mins:5,steps:[
 S('A bishop only ever uses one colour, so it is bad when its own pawns stand on that colour and block it. Black\'s bishop here is bad.','6k1/3b1p1p/4p1p1/3pP3/3P4/3B4/5PPP/6K1 w - - 0 1'),
 S('With one bishop left, put your pawns on the other colour. Then the bishop and pawns guard different squares.','6k1/3b1p1p/4p1p1/3pP3/3P4/3B4/5PPP/6K1 w - - 0 1'),
 S('Trade your bad bishop for a good one when you can. Two bishops like open positions with few pawns, knights like blocked ones.',F('e4 e6 d4 d5 e5 c5 c3 Nc6 Nf3 Qb6 a3')),D(['bishopEndgame','middlegame'],5)]},
{level:3,id:'plan',title:'Making a plan',mins:6,steps:[
 S('A plan stops aimless moves, and the pawns suggest one. They point to the side where you have more space, and that is usually where to play.',F('d4 Nf6 c4 g6 Nc3 Bg7 e4 d6 Nf3 O-O Be2 e5 O-O Nc6 d5 Ne7')),
 S('Here White\'s pawns point to the queenside and Black\'s to the kingside. So White plays c5 and Black plays ...f5.',F('d4 Nf6 c4 g6 Nc3 Bg7 e4 d6 Nf3 O-O Be2 e5 O-O Nc6 d5 Ne7'),['c4c5']),
 S('A plan can be small: improve a knight, take a file, trade a defender. Two or three moves is enough.',F('d4 d5 Bf4 Nf6 e3 c5 c3 Nc6 Nd2 e6 Ngf3 Bd6 Bg3 O-O Bd3')),D(['quietMove','middlegame'],5)]},
{level:4,id:'greekgift',title:'The Greek gift',mins:7,steps:[
 S('The Greek gift is a bishop sacrifice on h7 to drag the king out and mate it. You need that bishop, a knight ready for g5 and a queen that can reach h5.','rnbq1rk1/pppn1ppp/4p3/3pP3/1b1P4/2NB1N2/PPP2PPP/R1BQK2R w KQ - 0 1',['d3h7','f3g5','d1h5']),
 M('Everything is ready. Begin.','rnbq1rk1/pppn1ppp/4p3/3pP3/1b1P4/2NB1N2/PPP2PPP/R1BQK2R w KQ - 0 1',['d3h7'],'Which piece can open the king with check?','The king is dragged out before Black has developed.'),
 M('Black took. Follow up with check.','rnbq1r2/pppn1ppk/4p3/3pP3/1b1P4/2N2N2/PPP2PPP/R1BQK2R w KQ - 0 2',['f3g5'],'The knight clears the way for the queen.','If the king goes back to g8, Qh5 wins. If it steps up to g6, h4 keeps the attack going.'),
 S('Check first that Black cannot bring a defender to f6 or cover h7 with a bishop on f5. If either works, the sacrifice often fails.','rnbq1rk1/pppn1ppp/4p3/3pP3/1b1P4/2NB1N2/PPP2PPP/R1BQK2R w KQ - 0 1'),D(['kingsideAttack','sacrifice'],6)]},
{level:4,id:'minority',title:'The minority attack',mins:6,steps:[
 S('A minority attack pushes fewer pawns against more. Here White has two queenside pawns against three, and advancing them can leave Black with a weak pawn.',F('d4 d5 c4 e6 Nc3 Nf6 cxd5 exd5 Bg5 Be7 e3 c6 Bd3 O-O Qc2 Nbd7 Nf3 Re8 O-O Nf8'),['b2b4','b4b5']),
 S('Prepare b4 with a rook on b1, push to b5 and trade on c6. The pawn left on c6 is weak and hard to defend.',F('d4 d5 c4 e6 Nc3 Nf6 cxd5 exd5 Bg5 Be7 e3 c6 Bd3 O-O Qc2 Nbd7 Nf3 Re8 O-O Nf8'),['a1b1']),
 S('Black\'s answer is on the other side: a knight to e4 and pressure on the king. Whoever is faster wins.',F('d4 d5 c4 e6 Nc3 Nf6 cxd5 exd5 Bg5 Be7 e3 c6 Bd3 O-O Qc2 Nbd7 Nf3 Re8 O-O Nf8 Rab1'),['f6e4']),D(['middlegame','quietMove'],5)]},
{level:4,id:'prophylaxis',title:'Stopping plans early',mins:6,steps:[
 S('Strong players ask what the opponent would do with a free move, then make that harder. This is called prophylaxis.',F('e4 e5 Nf3 Nc6 Bb5 a6 Ba4 Nf6 O-O Be7 Re1 b5 Bb3 d6 c3 O-O'),['c8g4']),
 M('Black wants ...Bg4 to pin your knight before you play d4. Prevent it.',F('e4 e5 Nf3 Nc6 Bb5 a6 Ba4 Nf6 O-O Be7 Re1 b5 Bb3 d6 c3 O-O'),['h2h3'],'A small pawn move is enough.','Now d4 comes without the annoying pin.'),D(['defensiveMove','quietMove'],6)]},
{level:4,id:'space',title:'Playing with more space',mins:5,steps:[
 S('Space is the ground your pawns claim. With more of it your pieces switch sides faster, so avoid trades, since a cramped opponent wants them.',F('e4 e6 d4 d5 e5 c5 c3 Nc6 Nf3 Qb6 a3 c4')),
 S('With less space, trade pieces and hit the pawn chain at its base.',F('e4 e6 d4 d5 e5'),['c7c5']),
 M('You are Black and cramped. Strike the base of the chain.',F('e4 e6 d4 d5 e5'),['c7c5'],'The base is d4. Which pawn can attack it?','Hitting their pawns with yours, a pawn break, is how a cramped side gets air.'),D(['middlegame','clearance'],5)]},
{level:5,id:'exchange',title:'The exchange sacrifice',mins:7,steps:[
 S('The exchange is a rook for a bishop or knight. Giving it up on purpose can pay if it ruins pawn cover, gains strong squares or removes a key defender.',F('e4 c5 Nf3 d6 d4 cxd4 Nxd4 Nf6 Nc3 g6 Be3 Bg7 f3 O-O Qd2 Nc6 Bc4 Bd7 O-O-O Rc8 Bb3 Ne5'),['c8c3']),
 S('In the Sicilian Dragon, ...Rxc3 breaks up the pawns by White\'s king. The attack often matters more than the material.',F('e4 c5 Nf3 d6 d4 cxd4 Nxd4 Nf6 Nc3 g6 Be3 Bg7 f3 O-O Qd2 Nc6 Bc4 Bd7 O-O-O Rc8 Bb3 Ne5'),['c8c3','d8a5']),
 S('Ask three questions: is their king weaker, are my pieces better, and does my opponent lack open files for the rooks?',F('e4 c5 Nf3 d6 d4 cxd4 Nxd4 Nf6 Nc3 g6 Be3 Bg7 f3 O-O Qd2 Nc6 Bc4 Bd7 O-O-O Rc8 Bb3 Ne5')),D(['sacrifice'],7)]},
{level:5,id:'fortress',title:'Fortresses',mins:8,steps:[
 S('A fortress is a position the stronger side cannot break. Knowing a few saves games that look lost.','7k/8/8/5K1P/8/3B4/8/8 b - - 0 1'),
 P('White has an extra bishop and pawn. Hold the draw.','7k/8/8/5K1P/8/3B4/8/8 b - - 0 1','draw'),
 P('Hold a draw against a queen with one pawn.','7K/8/8/8/8/1Q6/p7/1k6 b - - 0 1','draw'),D(['defensiveMove','endgame'],5)]},
{level:5,id:'initiative',title:'Keeping the initiative',mins:6,steps:[
 S('The initiative means your opponent only answers threats. It fades quickly, so every move must ask a new question.',F('e4 e5 Nf3 d6 d4 Bg4 dxe5 Bxf3 Qxf3 dxe5 Bc4 Nf6'),['f3b3']),
 M('White leads in development. Create two threats at once.',F('e4 e5 Nf3 d6 d4 Bg4 dxe5 Bxf3 Qxf3 dxe5 Bc4 Nf6'),['f3b3'],'Look at f7 and b7.','Two targets, one move. Black cannot cover both comfortably.'),
 S('Before you cash in for a pawn, check if one more attacking move is worth more.',F('e4 e5 Nf3 d6 d4 Bg4 dxe5 Bxf3 Qxf3 dxe5 Bc4 Nf6 Qb3 Qe7')),D(['kingsideAttack','exposedKing','clearance'],7)]}
];
