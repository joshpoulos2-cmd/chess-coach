// Steps: say (text+fen+arrows) | move (find a move) | drill (real puzzles by theme) | play (play out vs engine)
const S=(text,fen,arrows)=>({k:'say',text,fen,arrows}); const M=(text,fen,best,hint,why)=>({k:'move',text,fen,best,hint,why});
const D=(themes,n=5)=>({k:'drill',themes,n}); const P=(text,fen,goal)=>({k:'play',text,fen,goal});
const START='rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';
export default [
{level:1,id:'value',title:'What pieces are worth',mins:4,steps:[
 S('Pawn 1, knight 3, bishop 3, rook 5, queen 9. Every trade is a comparison of these numbers.',START),
 S('Before each capture, ask two things. What do I take? What can take me back?','4k3/8/2p5/3n4/8/8/8/3RK3 w - - 0 1',['d1d5','c6d5']),
 M('White to move. One black piece is free. Take it.','4k3/8/2p5/3n4/8/6b1/8/3RK1R1 w - - 0 1',['g1g3'],'One target is protected by a pawn. The other has no defender.','The bishop had no defender. Taking the knight would have cost your rook.'),D(['hangingPiece'],6)]},
{level:1,id:'safety',title:'The blunder check',mins:5,steps:[
 S('Most games below 1200 are lost to one-move mistakes. A ten second habit removes most of them.',START),
 S('Before you move, look for every check, capture and threat your opponent has. After you choose a move, look again.','r1bqkbnr/pppp1ppp/2n5/4p2Q/2B1P3/8/PPPP1PPP/RNB1K1NR b KQkq - 3 3',['h5f7','c4f7']),
 M('Black to move. White threatens mate on f7. Block the queen with a pawn.','r1bqkbnr/pppp1ppp/2n5/4p2Q/2B1P3/8/PPPP1PPP/RNB1K1NR b KQkq - 3 3',['g7g6','d8e7','d8f6'],'Which pawn can attack the queen?','The mate is stopped and White has to move the queen again.'),D(['hangingPiece','defensiveMove'],5)]},
{level:1,id:'mate1',title:'Checkmate patterns',mins:6,steps:[
 S('Checkmate means the king is attacked and cannot move, block or capture.','R5k1/5ppp/8/8/8/8/8/6K1 b - - 0 1',['a8g8']),
 M('The king is trapped by its own pawns. Finish it.','6k1/5ppp/8/8/8/8/8/R5K1 w - - 0 1',['a1a8'],'Use the back rank.','This is the back-rank mate. Give your own king an escape square with h3 to avoid it.'),
 M('Bring the queen in with your king\'s support.','7k/8/6K1/8/8/8/8/1Q6 w - - 0 1',['b1b8'],'Look for a check the king cannot leave.','Your king takes away the escape squares.'),D(['mateIn1'],8)]},
{level:1,id:'opening101',title:'Opening principles',mins:4,steps:[
 S('Three jobs: control the centre, develop your knights and bishops, castle.','r1bqk1nr/pppp1ppp/2n5/2b1p3/2B1P3/5N2/PPPP1PPP/RNBQK2R w KQkq - 4 4',['e1g1']),
 M('White to move. Get the king safe.','r1bqk1nr/pppp1ppp/2n5/2b1p3/2B1P3/5N2/PPPP1PPP/RNBQK2R w KQkq - 4 4',['e1g1','c2c3','d2d3','b1c3'],'Move the king two squares towards the rook.','King safe, rook active. One move does two jobs.'),
 S('Avoid three habits: moving the same piece twice, bringing the queen out early, and pushing edge pawns.',START),D(['opening'],5)]},
{level:1,id:'kq',title:'King and queen mate',mins:6,steps:[
 S('Shrink the box with the queen, then bring your king. The queen cannot mate alone.','8/8/8/4k3/8/8/8/3QK3 w - - 0 1'),
 S('The danger is stalemate. If the king has no legal move and is not in check, the game is a draw.','7k/8/6Q1/8/8/8/8/4K3 b - - 0 1'),
 P('Checkmate the engine.','8/8/8/4k3/8/8/8/3QK3 w - - 0 1','win')]},
{level:1,id:'kr',title:'King and rook mate',mins:8,steps:[
 S('The rook cuts the board. Your king takes the squares in front of the enemy king.','8/8/8/3k4/8/8/8/R3K3 w Q - 0 1'),
 M('The kings face each other. Give the mate.','3k4/8/3K4/8/8/8/8/7R w - - 0 1',['h1h8'],'Check along the last rank.','Kings facing each other is called opposition. It makes the mate possible.'),
 P('Checkmate the engine.','8/8/8/3k4/8/8/8/R3K3 w Q - 0 1','win')]},
{level:2,id:'fork',title:'Forks',mins:6,steps:[
 S('A fork attacks two things at once. Your opponent can save only one.','r3k3/2N5/8/8/8/8/8/4K3 b q - 0 1',['c7a8','c7e8']),
 M('Find the knight fork.','r3k3/8/8/3N4/8/8/PP6/4K3 w q - 0 1',['d5c7'],'Look for a knight check that also hits the rook.','Knight forks with check are the strongest, because the king has to move.'),D(['fork'],8)]},
{level:2,id:'pin',title:'Pins and skewers',mins:6,steps:[
 S('A pinned piece shields something more valuable. If it shields the king, it cannot move off the line at all.','4k3/8/4n3/8/8/8/8/4RK2 w - - 0 1',['e1e8']),
 S('A skewer is the reverse. The valuable piece is in front, moves away, and the one behind falls.','q7/8/8/3k4/8/8/6B1/6K1 b - - 0 1',['g2a8']),D(['pin'],5),D(['skewer'],4)]},
{level:2,id:'discovered',title:'Discovered attacks',mins:5,steps:[
 S('Move one piece and the piece behind it attacks. The moving piece gets a free action.','3qk3/8/8/8/3B4/8/8/3RK3 w - - 0 1',['d1d8']),
 S('When both pieces give check, the king must move. Nothing can block or capture two attackers at once.','4k3/8/8/8/4N3/8/8/4RK2 w - - 0 1',['e4f6','e1e8']),D(['discoveredAttack'],6),D(['doubleCheck'],2)]},
{level:2,id:'mate2',title:'Mate in two',mins:7,steps:[
 S('Start with forcing moves: checks first, then captures, then threats. For each check, list every legal reply.','r5k1/5ppp/8/8/8/8/3R1PPP/3R2K1 w - - 0 1'),M('Find the first move of the mate in two.','r5k1/5ppp/8/8/8/8/3R1PPP/3R2K1 w - - 0 1',['d2d8'],'Your rooks are doubled. Which square can they both reach?','Black must capture, and your second rook recaptures with mate.'),D(['mateIn2'],8)]},
{level:2,id:'kp',title:'King and pawn endings',mins:8,steps:[
 S('The key idea is opposition. When kings face each other with one square between them, the side not to move has the advantage.','4k3/8/4K3/4P3/8/8/8/8 w - - 0 1'),
 M('White to move and win. Lead with the king, not the pawn.','4k3/8/8/4K3/4P3/8/8/8 w - - 0 1',['e5e6','e5d6','e5f6'],'Get your king in front of your pawn.','Your king is now ahead of the pawn and controls the squares it needs to promote.'),
 P('Now promote the pawn against the engine.','4k3/8/8/4K3/4P3/8/8/8 w - - 0 1','win'),
 P('Defend this one. Stay in front of the pawn and take the opposition.','8/8/8/4k3/8/8/4P3/4K3 b - - 0 1','draw'),D(['pawnEndgame'],4)]},
{level:3,id:'defender',title:'Removing the defender',mins:6,steps:[
 S('If a piece is guarded once, attack the guard. Capture it, chase it or lure it away.','3r2k1/5ppp/8/8/8/8/5PPP/3RR1K1 w - - 0 1',['d1d8']),
 M('The rook on d8 is the only guard of the back rank. Remove it.','3r2k1/5ppp/8/8/8/8/5PPP/3RR1K1 w - - 0 1',['d1d8'],'Trade the guard.','With its only guard gone, the back rank collapses and it is mate.'),D(['deflection'],4),D(['capturingDefender','attraction'],5)]},
{level:3,id:'activity',title:'Your worst piece',mins:5,steps:[
 S('With no tactics on the board, find your least active piece and improve it. This one question solves most quiet positions.','r2q1rk1/ppp2ppp/2npbn2/4p3/2B1P3/2NP1N1P/PPP2PP1/R1BQ1RK1 w - - 0 9'),
 S('Rooks belong on open files. Knights like protected central squares. Bishops like long, open diagonals.','r1bq1rk1/pp3ppp/2n1pn2/3p4/3P4/2N1PN2/PP3PPP/R1BQ1RK1 w - - 0 10'),D(['middlegame','quietMove'],6)]},
{level:3,id:'structure',title:'Pawn structure',mins:6,steps:[
 S('Pawns never move backwards, so every push is permanent. Doubled, isolated and backward pawns become targets.','4k3/pp3ppp/8/3p4/8/8/PP3PPP/4K3 w - - 0 1'),
 S('An isolated pawn gives open lines but needs piece protection. The defender blocks it, trades pieces, then attacks it.','r1bq1rk1/pp2bppp/2n1pn2/8/3P4/2N2N2/PP2BPPP/R1BQ1RK1 b - - 0 10',['f6d5']),
 S('A passed pawn has no enemy pawn able to stop it. Passed pawns must be pushed, or blocked if they belong to your opponent.','4k3/8/8/3P4/8/8/5ppp/6K1 w - - 0 1'),D(['advancedPawn','promotion'],6)]},
{level:3,id:'attack',title:'Attacking the king',mins:7,steps:[
 S('An attack needs more attackers than defenders. Count the pieces near the king before you sacrifice.','r1bq1rk1/ppp2ppp/2n1pn2/3p4/1b1P4/2NBPN2/PPP2PPP/R1BQ1RK1 w - - 0 8',['d3h7']),
 S('Opposite-side castling is a race. Every pawn move against the enemy king should gain time.','r1bq1rk1/pp2ppbp/2np1np1/8/3NP3/2N1BP2/PPPQ2PP/2KR1B1R b - - 0 9'),D(['kingsideAttack','exposedKing'],7)]},
{level:3,id:'rook1',title:'Lucena and Philidor',mins:10,steps:[
 S('These two rook endings decide countless games. Lucena is how you win. Philidor is how you draw.','1K1k4/1P6/8/8/8/8/r7/2R5 w - - 0 1'),
 S('Lucena: use the rook on the fourth rank as a shield for your king. This is called building a bridge.','1K1k4/1P6/8/8/8/8/r7/2R5 w - - 0 1'),
 P('Win the Lucena position.','3K4/3P1k2/8/8/8/8/2r5/4R3 w - - 0 1','win'),
 S('Philidor: keep your rook on your third rank until the pawn steps there. Then check from behind.','4k3/8/r7/3KP3/8/8/8/7R b - - 0 1'),
 P('Hold the Philidor draw.','4k3/8/r7/3KP3/8/8/8/7R b - - 0 1','draw'),D(['rookEndgame'],4)]},
{level:4,id:'calc',title:'Calculating clearly',mins:8,steps:[
 S('Choose two or three candidate moves first. Then calculate each once, forcing moves first, and stop when the position is quiet.','r1bqr1k1/pp3ppp/2n2n2/2bp4/8/2NBPN2/PP3PPP/R1BQ1RK1 w - - 0 11'),
 S('At the end of each line, ask what your opponent can do next. Most calculation errors come from stopping one move early.','r1bqr1k1/pp3ppp/2n2n2/2bp4/8/2NBPN2/PP3PPP/R1BQ1RK1 w - - 0 11'),D(['mateIn3','sacrifice'],8)]},
{level:4,id:'intermezzo',title:'In-between moves',mins:6,steps:[
 S('Recapturing is not forced. First check for a stronger threat, especially a check.','r1bqkb1r/pppp1ppp/2n2n2/4p3/2B1P3/5N2/PPPP1PPP/RNBQ1RK1 b kq - 5 4'),D(['intermezzo'],6),D(['clearance','interference'],3)]},
{level:4,id:'defence',title:'Defending bad positions',mins:7,steps:[
 S('Trade attackers, return material if needed, and make every threat cost time. Passive waiting usually loses.','r4rk1/ppp2ppp/8/8/8/8/PPP2PPP/R4RK1 w - - 0 1'),D(['defensiveMove'],8)]},
{level:4,id:'endstrat',title:'Endgame strategy',mins:8,steps:[
 S('Activate the king as soon as the queens leave. In the endgame it is worth about four points as a fighting piece.','8/5pk1/6p1/8/8/6P1/5PK1/8 w - - 0 1'),
 S('One weakness can usually be held. Create a second on the other side of the board and the defender runs out of moves.','8/pp3pk1/6p1/8/8/6P1/PP3PK1/8 w - - 0 1'),D(['bishopEndgame'],3),D(['knightEndgame'],3),D(['queenEndgame'],3)]},
{level:5,id:'quiet',title:'Quiet killer moves',mins:8,steps:[
 S('The strongest move is not always a check. Look for moves that create a threat with no defence.','r1bqr1k1/pp3ppp/2n2n2/2bp4/8/2NBPN2/PP3PPP/R1BQ1RK1 w - - 0 11'),D(['quietMove'],8)]},
{level:5,id:'zugzwang',title:'Zugzwang',mins:8,steps:[
 S('Zugzwang means any move makes things worse. It decides many pawn endings.','8/8/8/3pK3/2kP4/8/8/8 w - - 0 1'),
 S('In this position, whoever must move loses their pawn. That is called mutual zugzwang.','8/8/8/3pK3/2kP4/8/8/8 w - - 0 1'),D(['zugzwang'],7)]}
];
