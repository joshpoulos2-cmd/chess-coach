// Endgames track, second file: rook, minor piece, queen and practical endings.
// Endings of seven pieces or fewer were checked against the tablebase.
/** Seen from Black's side, whoever is to move. */
const fromBlack = (b) => ({ ...b, side: 'b' });
const S=(fen,text,arrows,marks)=>({k:'show',fen,text,arrows,marks});
// Lines: ['e2e4',why] is the learner's move, 'e7e5' or {r,say} is the reply.
const L=(fen,ask,...ms)=>({k:'line',fen,ask,moves:ms.map(m=>Array.isArray(m)?{u:m[0],why:m[1]}:typeof m=='string'?{r:m}:m)});
const M=(fen,ask,best,hint,why)=>({k:'move',fen,ask,best:best.split(' '),hint,why});
const C=(fen,ask,options,answer,why)=>({k:'choice',fen,ask,options,answer,why});
const T=(fen,ask,squares,why)=>({k:'tap',fen,ask,squares:squares.split(' '),why});
// Which side's piece it is, is the question: a tap on the other side's counts as wrong.
const bySide=(b)=>({...b,sides:true});
const P=(fen,goal,maxMoves,ask)=>({k:'play',fen,goal,maxMoves,ask});
const U=(id,title,can,bites)=>({id:'endgames-b-'+id,title,can,bites});
const sec=(id,title,level,units)=>({id:'endgames-b-'+id,title,level,units});

// ---------- Rook endings: activity ----------
const AR='8/pr3pk1/6p1/7p/7P/6P1/P4PK1/4R3 w - - 0 1';
const AR2='1r4k1/p4ppp/8/8/8/7P/P4PP1/2R3K1 w - - 0 1';
const active=U('active','Keep your rook active','use your rook to attack pawns instead of only guarding them',[
 S('8/pr3pk1/6p1/7p/7P/6P1/P4PK1/4R3 w - - 0 1','In rook endings an attacking rook is worth far more than one that only guards. Look for enemy pawns to hit, then make their rook do the guarding.',['e1e5','e5a5']),
 L(AR,'Bring your rook to life and aim it at the a-pawn.',
  ['e1e5','The rook leaves the back rank for the fifth, where it can swing to either side.'],'b7b6',
  ['e5a5','Now the a7 pawn is attacked and Black has to deal with it.'],'a7a6',
  ['g2f3','Black\'s rook is tied to the a6 pawn, so your king is free to walk forward.'],'g7f6',
  ['f3e3','Your king heads for the middle while the rook keeps watch on a6.']),
 T('8/6k1/p5p1/R4p1p/7P/6P1/P4K2/1r6 w - - 0 1','Which black pawn is your rook attacking along the rank?','f5',
  'The rook on a5 looks along the fifth rank to f5. Attacking pawns from the side is what an active rook does best.'),
 L(AR2,'Get your rook to the seventh rank and win a pawn.',
  ['c1c7','On the seventh rank the rook attacks two pawns at once, a7 and f7.'],'a7a6',
  ['c7a7','Keep after the pawn. It can run but it has no defender.'],'b8b1',
  ['g1h2','The h3 pawn made room for your king, so the check is harmless.'],'h7h5',
  ['a7a8','A check first, so that the king is pushed off the back rank.'],'g8h7',
  ['a8a6','The a-pawn falls. Your active rook has won material.']),
 C('8/1r3pk1/p5p1/7p/7P/6P1/P4PK1/4R3 w - - 0 1','What is the best kind of square for your rook?',
  ['One from where it attacks a black pawn','a1, guarding the a2 pawn from behind','Next to your own king, out of the way'],0,
  'A rook that attacks makes Black react. A rook stuck on defence lets Black choose the plan.'),
 C('6k1/1r3ppp/p7/8/8/8/1P3PPP/3R2K1 w - - 0 1','Your rook can be active at once. Which move is it?',['Rd8#','Rd2','Kf1'],0,
  'The back rank is empty and the black king cannot leave it. Look for the most active rook move first.'),
 M('6k1/pp3ppp/8/8/8/1P6/r4PPP/3R2K1 w - - 0 1','Black\'s rook is busy attacking. Use yours.','d1d8','Is the black king able to leave the back rank?',
  'Rd8 is mate. An active rook checks the back rank before it worries about pawns.')]);

const BH='4r3/5pkp/6p1/8/P7/6P1/5PKP/R7 w - - 0 1';
const BH2='8/5pkp/1r4p1/8/P7/6P1/5PKP/4R3 w - - 0 1';
const behind=U('behind','Rook behind the passed pawn','put your rook behind a passed pawn, yours or your opponent\'s',[
 S(BH,'Your a-pawn is passed. A rook on a1 stands behind it, so every step the pawn takes gives the rook more room.',['a1a4']),
 L(BH,'Push the passed pawn with your rook behind it.',
  ['a4a5','The pawn moves up and the rook on a1 still supports it from behind.'],'e8e7',
  ['g2f3','With the pawn safe, your king comes forward.'],'g7f6',
  ['a5a6','Another step. Black\'s rook now has to get in front and block.'],'e7a7',
  ['f3e4','Black\'s rook is stuck in front of the pawn while your king takes over the centre.']),
 L(BH2,'Get your rook behind the pawn, then march.',
  ['e1a1','The best home for your rook is behind your own passed pawn.'],'b6a6',
  ['a4a5','The black rook is in front of the pawn and has very little to do.'],'g7f6',
  ['g2f3','Your king joins the game.'],'f6e5',
  ['f3e3','Your king faces the black king and holds it back while the pawn ties down the rook.']),
 T('6k1/5ppp/8/p7/8/8/5PPP/3R2K1 w - - 0 1','Black\'s a-pawn moves down the board. Tap a square behind it.','a6 a7 a8',
  'Behind a black pawn means above it on the board. From there the rook follows the pawn as it advances.'),
 bySide(T('R7/P5k1/8/8/8/8/r5K1/8 w - - 0 1','Which rook is stuck?','a8',
  'White\'s rook is in front of its own pawn. If it leaves a8, the black rook takes the pawn.')),
 C('R7/P5k1/8/8/8/8/r5K1/8 w - - 0 1','What is the result with best play?',['A draw','White wins','Black wins'],0,
  'The white rook is stuck. If the white king comes to guard the pawn, Black’s rook checks it away.'),
 C(BH2,'Where does your rook do the most for the a-pawn?',['Behind it, on a1','In front of it, on a8 when it can','Far from it, on the h-file'],0,
  'Behind the pawn the rook gets stronger as the pawn advances. In front of it the rook gets more cramped.')]);

const CO='7r/4k3/8/8/1PK5/8/8/5R2 w - - 0 1';
const cutoff=U('cutoff','Cut off the king','use your rook as a wall that keeps the enemy king away from your pawn',[
 S(CO,'A rook on an open file makes a wall. With the rook on d1, the black king cannot step on to the d-file to reach your pawn.',['f1d1']),
 M(CO,'Only one move wins. Build the wall.','f1d1','Which file next to the black king can your rook shut?',
  'Rd1 shuts the d-file. The black king is left on the far side of it.'),
 L('6r1/5k2/8/8/2PK4/8/8/7R w - - 0 1','Cut the king off, then look after your pawn through the checks.',
  ['h1e1','The only winning move. The black king cannot cross the e-file.'],'g8d8',
  ['d4c5','Step out of the check and stay next to your pawn.'],'d8c8',
  ['c5b5','The king moves aside and still guards c4.'],'c8b8',
  ['b5a5','Step off the b-file and see where the rook goes next.'],'b8c8',
  ['a5b4','Come back to guard the pawn. The e-file is still shut.']),
 L('8/4k3/7r/8/1PK5/8/8/6R1 w - - 0 1','Shut the d-file and keep your pawn safe.',
  ['g1d1','The rook cuts the black king off from the b-pawn.'],'h6c6',
  ['c4b5','Your king steps out of the check and attacks the rook.'],'c6c8',
  ['d1d4','The rook guards b4 along the fourth rank and still shuts the d-file.']),
 T('1r6/5k2/8/8/2P5/2K5/8/7R w - - 0 1','Tap the square where your rook cuts the king off and still wins.','e1',
  'Re1 shuts the e-file. Rd1 would also cut the king off, but from there it is only a draw.'),
 C('4k3/8/r7/8/4P3/4K3/8/7R w - - 0 1','Black\'s king already stands in front of your pawn. What is true?',
  ['It cannot be cut off, and Black can hold','White wins by checking on the back rank','White wins by pushing the pawn at once'],0,
  'Cutting off only works when the king is to one side. Here it is in the pawn\'s path, and correct defence draws.'),
 C(CO,'Why is Rd1 so strong here?',['The black king cannot get to the pawn','It attacks a black pawn','It gets ready to give up the rook'],0,
  'Black is left with only a rook to fight a king and a pawn. That is what makes the position winning.')]);

// ---------- Rook endings: the two key positions ----------
const LU='2K5/2P1k3/8/8/8/8/1r6/3R4 w - - 0 1';
const LU2='6K1/4k1P1/8/8/8/8/7r/5R2 w - - 0 1';
const lucena=U('lucena','Lucena: build the bridge','win the Lucena position by shielding your king with your rook',[
 S(LU,'This is the Lucena position. Your king is on the queening square and your rook keeps the black king a file away. Now you build a bridge.',['d1d4']),
 L(LU,'Play the whole bridge with the c-pawn.',
  ['d1d4','The rook goes to the fourth rank. It will block checks from there.'],'b2b1',
  ['d4e4','A check first, to push the black king further from your pawn.'],'e7f6',
  ['c8d7','Now your king can step out from in front of the pawn.'],'b1d1',
  ['d7c6','Walk down towards your rook.'],'d1c1',
  ['c6d6','Zigzag so that the pawn stays looked after.'],'c1d1',
  ['d6c5','One more step brings your king next to the fourth rank.'],'d1c1',
  ['e4c4','The bridge. The rook blocks the check, your king guards it, and the pawn will queen.']),
 L(LU2,'Same method with a g-pawn. You are on your own.',
  ['f1e1','The check drives the black king one file further from your pawn.'],'e7d7',
  ['e1e4','The rook waits on the fourth rank.'],'h2h1',
  ['g8f7','Your king comes out and the pawn is ready to queen.'],'h1f1',
  ['f7g6','Step towards the rank your rook guards.'],'f1g1',
  ['g6f6','Zigzag, staying near the pawn.'],'g1f1',
  ['f6g5','Now your king is close enough for the bridge.'],'f1g1',
  ['e4g4','The rook blocks the check and Black cannot stop the pawn.']),
 M('8/3P4/6k1/3K4/5R2/8/8/3r4 w - - 0 1','Black checks your king. Use your rook to block and finish the bridge.','f4d4','Can your rook step between the two?',
  'Rd4 blocks the check, and your king protects the rook.'),
 T('4K3/4P1k1/8/8/8/8/3r4/5R2 w - - 0 1','Tap the square where your rook gets ready to block.','f4',
  'On f4 the rook waits on the fourth rank while still keeping the black king off the f-file.'),
 C('K7/P1k5/8/8/8/8/1r6/7R w - - 0 1','Your pawn is on the a-file. Can you win this one?',
  ['No, your king cannot get out','Yes, by the same bridge','Yes, by checking on the c-file'],0,
  'With a rook pawn your king has only the b-file to leave by, and Black covers it. This position is drawn.'),
 C(LU,'What is the bridge for?',['To block checks once your king steps out','To take the black rook at once','To give up the pawn safely'],0,
  'Without the bridge, the black rook checks your king until it has to go back in front of the pawn.'),
 P('4K3/4P1k1/8/8/8/8/3r4/5R2 w - - 0 1','win',40,'Win this one against the engine.')]);

const PH='7r/8/8/8/3pk3/8/R7/3K4 w - - 0 1';
const PH2='7r/8/8/8/4kp2/8/R7/5K2 w - - 0 1';
const philidor=U('philidor','Philidor: the third rank','draw with rook against rook and pawn using the Philidor method',[
 S(PH,'White defends. Put your rook on your third rank so the black king cannot step forward. Wait there until the pawn moves to that rank.',['a2a3']),
 L(PH,'Hold the draw: third rank first, then checks from behind.',
  ['a2a3','The rook takes the third rank and the black king is stopped.'],'h8h2',
  ['a3b3','Black has not pushed, so simply wait on the third rank.'],'d4d3',
  ['b3b8','The pawn is on the third rank, so the rook goes far behind.'],'e4d4',
  ['b8d8','Check from behind. The black king has no shelter.'],'d4c3',
  ['d8c8','Keep checking.'],'c3d4',
  ['c8d8','The king cannot escape the checks without leaving its pawn. It is a draw.']),
 L(PH2,'Defend this one the same way without help.',
  ['a2a3','Your rook holds the third rank.'],'h8h2',
  ['a3b3','Waiting is correct while the pawn has not moved.'],'f4f3',
  ['b3b8','Now the black king has lost its hiding place, so get behind.'],'e4f4',
  ['b8f8','Check from behind.'],'f4e3',
  ['f8e8','Check again from the long way off.'],'e3f4',
  ['e8f8','Black cannot hide, so the game is drawn.']),
 C('8/8/8/8/4k3/1R1p4/7r/3K4 w - - 0 1','The pawn has reached d3. Where does your rook go?',['Rb8','Rb4+','Rb1'],0,
  'Rb8 gets behind the pawn with room to check. The other two moves lose.'),
 T('7r/8/8/8/3pk3/8/1R6/3K4 w - - 0 1','Tap the square your rook should go to, Philidor style.','b3',
  'On b3 the rook holds the third rank, so the black king cannot come down.'),
 C('7r/8/8/8/3pk3/R7/8/3K4 w - - 0 1','Why does the rook wait on the third rank?',
  ['It keeps the black king from moving forward','It attacks the black rook','It stops Black giving any check'],0,
  'The black king would like to get in front of its pawn to hide from checks. The rook forbids it.'),
 P('r7/8/8/8/3pk3/8/7R/4K3 w - - 0 1','draw',30,'Hold this one against the engine.')]);

// ---------- Rook endings: harder defence and extra pawns ----------
const SS='8/1k1K4/3P4/8/8/8/7r/4R3 b - - 0 1';
const SS2='8/5K1k/5P2/8/8/8/r7/4R3 b - - 0 1';
const shortside=U('shortside','Short side and checking distance','put your king on the short side and check from far away',[
 S(SS,'Black defends. The pawn splits the board into a short side and a long side. Black\'s king is on the short side, the rook on the long side.',['h2h7']),
 L(SS,'You are Black. Check from the long side.',
  ['h2h7','Check from far away. It is the only move that draws.'],'e1e7',
  ['h7h8','Back to the far corner, well away from the white king.'],'e7e1',
  ['h8h7','The white rook has left the seventh rank, so check again.'],'d7e8',
  ['h7h8','Another check. The white king finds no shelter from a distant rook.']),
 L(SS2,'You are Black again. Use the a-file.',
  ['a2a7','The only move. Check from the longest distance.'],'f7e6',
  ['a7a6','Follow the king down the board with checks.'],'e6e5',
  ['a6a5','Stay far away, so the king never gains time by attacking your rook.'],'e5d4',
  ['a5a4','However far the king walks, your checks keep coming.']),
 L(SS,'White steps aside instead. Now let your king help.',
  ['h2h7','Start with the same check.'],'d7d8',
  ['b7c6','Now your king attacks the pawn.'],'d6d7',
  ['h7d7','The pawn falls, guarded by your king. The game is drawn.']),
 C('8/r3RK1k/5P2/8/8/8/8/8 b - - 3 3','White blocks with the rook. What should Black do?',['Ra8','Rxe7+','Ra6'],0,
  'Keep the distance. Trading rooks lets the pawn queen, and a rook near the king is too close.'),
 C('8/1k1K4/3P4/8/8/8/2r5/4R3 b - - 0 1','Black\'s rook is on c2, not h2. Can Black still draw?',
  ['Yes, by checking on c7','Yes, by waiting with the king','No, the rook is on the short side'],2,
  'With the rook on the short side there is no room to check from, and no time to cross over.'),
 C(SS2,'Why is the a-file such a good place for the checks?',
  ['It guards the pawn','It is far from the white king','It stops the white rook moving'],1,
  'The king needs several moves to reach a distant rook, so it cannot escape the checks and gain time.')]);

const PR='5rk1/5ppp/8/8/8/1P6/P4PPP/3R2K1 w - - 0 1';
const PR2='4r1k1/5ppp/8/8/3P4/8/5PPP/3R2K1 w - - 0 1';
const extra=U('rookpawns','Extra pawns with rooks','turn extra pawns in a rook ending with king, rook and pawns working together',[
 S(PR,'White has two extra pawns on the queenside. Push them together, keep your rook behind them and do not hurry.',['b3b4','a2a4']),
 L(PR,'Advance your two pawns as a team.',
  ['b3b4','The b-pawn steps up first.'],'f8a8',
  ['a2a4','The pawns stand side by side and cover the squares in front of each other.'],'h7h5',
  ['a4a5','Black cannot stop both for long.'],'f7f6',
  ['d1b1','The rook gets behind the b-pawn and helps it forward.']),
 L(PR2,'Your d-pawn is passed. Bring your king to help it.',
  ['g2g3','Your king gets a square, so no back rank check can hurt.'],'g8f8',
  ['g1g2','The king starts its walk.'],'e8b8',
  ['g2f3','Towards the centre, where it can support the pawn.'],'b8b3',
  ['f3e4','Your king steps next to the pawn. Now the pawn can think about advancing.']),
 T(PR2,'Tap your passed pawn.','d4','No black pawn stands on the c, d or e files, so nothing but pieces can stop d4.'),
 C(PR2,'What is the best general plan here?',
  ['Bring the king up to help the d-pawn','Push the d-pawn alone right away','Keep the king on g1 and wait'],0,
  'A passed pawn needs support. In the endgame the king is a strong piece and usually the best helper.'),
 C(PR,'Where should your rook go as the b-pawn advances?',['Behind it','In front of it','Away to the h-file'],0,
  'A rook behind a passed pawn supports it for the whole journey.'),
 P(PR,'win',60,'Win it against the engine.')]);

const KP='1k4r1/7R/1K6/1P6/8/8/8/8 b - - 0 1';
const KP2='8/8/8/8/1p6/1k6/7r/1K4R1 w - - 0 1';
const knightpawn=U('knightpawn','Hold against a knight pawn','draw against a b-pawn or g-pawn by keeping your rook on the back rank',[
 S(KP,'A knight pawn is a b-pawn or g-pawn. Against it, a defender whose king is in front can usually wait with the rook on the back rank.',undefined,['a8','b8','c8','d8','e8','f8','g8','h8']),
 L(KP,'You are Black. Keep your rook on the back rank.',
  ['g8f8','Simply wait along the rank. Nothing needs to change.'],'h7b7',
  ['b8a8','Your king goes to the corner. Going to c8 instead would lose.'],'b7h7',
  ['f8b8','Now check: the white king must leave b6, and your rook attacks the b5 pawn.']),
 L(KP2,'Now you are White and the pawn comes down the board.',
  ['g1f1','Wait on the back rank.'],'h2b2',
  ['b1a1','The corner is safe.'],'b2h2',
  ['f1b1','A check at the right moment holds the draw.']),
 C(KP,'Which move holds the draw?',['Rf8','Rg1','Kc8'],0,
  'Rf8 keeps waiting on the back rank. Rg1 leaves it for nothing and Kc8 walks into trouble: both lose.'),
 C('2k3r1/7R/2K5/2P5/8/8/8/8 b - - 0 1','Now it is a bishop pawn. Which move holds?',['Rg6+','Re8','Rg1'],0,
  'Against this pawn, waiting on the back rank is not enough. Black has to check at once on the sixth rank.'),
 T(KP,'Tap any square on the rank your rook should stay on.','a8 b8 c8 d8 e8 f8 g8 h8',
  'The eighth rank. From there the rook stops checks and mate threats against your king.'),
 P(KP2,'draw',30,'Hold it against the engine.')]);

const VA='7R/1k6/2r4P/8/3K4/8/8/8 b - - 0 1';
const VA2='5R2/8/8/4k3/8/p7/6K1/r7 w - - 0 1';
const vancura=U('vancura','The Vancura defence','draw against a rook pawn by attacking it from the side',[
 S(VA,'White\'s rook is stuck in front of its own h-pawn. The Vancura defence attacks the pawn from the side so the rook can never leave.',['c6h6']),
 L(VA,'You are Black. Attack the pawn from the side and check.',
  ['c6f6','Still on the sixth rank, still attacking h6.'],'d4e5',
  ['f6c6','The king came near your rook, so it moves away along the rank.'],'e5f5',
  ['c6c5','Check the king when it comes too close.'],'f5g6',
  ['c5c6','Check again from the side. When the king moves on, your rook sees h6 again.'],'g6g5',
  ['c6c5','White has no shelter. The game is drawn.']),
 L(VA2,'You are White. Black has an a-pawn: do the same.',
  ['f8f3','The only move. From f3 your rook attacks a3 from the side.'],'e5d4',
  ['g2h2','Your king waits on the far side, out of the way.'],'d4c4',
  ['f3f4','Check when the king comes towards the pawn.'],'c4b5',
  ['f4f5','Check again.'],'b5c6',
  ['f5f6','And again.'],'c6b7',
  ['f6f3','Back to f3, attacking the pawn once more. Black makes no progress.']),
 T(VA,'Tap the white pawn your rook is attacking.','h6','The rook on c6 looks along the sixth rank at h6.'),
 C('7R/1k6/5r1P/4K3/8/8/8/8 b - - 2 2','The white king is coming. Which move keeps the draw?',['Rc6','Rxh6','Rf1'],0,
  'Stay on the sixth rank, away from the king. Taking on h6 loses the rook, and leaving the rank frees White\'s rook.'),
 C(VA,'Why can\'t White\'s rook leave h8?',['The pawn on h6 would fall','Black would give mate','The rook is pinned'],0,
  'The black rook attacks h6. Only the white rook defends it from in front, as long as White\'s king is away.'),
 P(VA2,'draw',35,'Hold this one against the engine.')]);

// ---------- Bishops and knights ----------
const BB='2b5/4k3/4p1p1/pK1pPp1p/P2P1P1P/4B1P1/8/8 w - - 0 1';
const GB='4k3/1b6/1p4p1/1PpP4/2P5/4BK2/6P1/8 w - - 0 1';
const badbishop=U('badbishop','Beat a bad bishop','use your king and bishop against a bishop blocked by pawns',[
 S(BB,'Most of Black\'s pawns stand on light squares, the same colour as Black\'s bishop. That bishop is bad. It can never help a pawn on a dark square.',undefined,['d5','e6','f5','g6','h5']),
 L(BB,'Pick off the pawn the bishop cannot defend, then push.',
  ['b5a5','The a5 pawn stands on a dark square, so Black\'s bishop can never guard it.'],'c8d7',
  ['a5b4','The king steps back to make way for your new passed pawn.'],'e7d8',
  ['a4a5','The passed pawn starts to move.'],'d8c7',
  ['b4c5','Your king walks on a dark square that the black bishop cannot touch.']),
 L(GB,'Your pawns block the black bishop. March your king in.',
  ['f3f4','The king heads for the dark squares in the middle.'],'b7c8',
  ['f4e5','Black\'s light-squared bishop cannot drive your king away from e5.'],{r:'c8f5',say:'The bishop looks for a square to work from.'},
  ['e5d6','The king reaches d6, right next to the weak c5 pawn.'],'f5d3',
  ['e3c5','You can give the bishop for c5: after bxc5, the move b6 wins.']),
 T(BB,'Tap the black piece that is shut in by its own pawns.','c8','Its own pawn on e6 shuts its longer diagonal, and the other light-square pawns leave it little to do.'),
 C(GB,'Why is Black\'s bishop bad here?',['It is pinned to the king','It stands too far from the white pawns','Light-square pawns block its paths'],2,
  'Your pawns on d5, c4 and b5 stand on its colour, and they leave it very little room.'),
 T(BB,'Tap the black pawn that the black bishop can never defend.','a5','It stands on a dark square. Only the black king could ever guard it, and the king is far away.'),
 C(BB,'With a good bishop against a bad one, where does your king go?',['To squares the enemy bishop cannot attack','Back to your own side to wait','Next to your own bishop at all times'],0,
  'A light-squared bishop can never chase a king off a dark square, so those squares are your road in.')]);

const BN='8/5pk1/3n2p1/7p/1P5P/4B1P1/5PK1/8 w - - 0 1';
const BN2='8/5pk1/6p1/p6p/7P/1P2B1P1/1n3PK1/8 w - - 0 1';
const bishopknight=U('bishopknight','Bishop against knight','use a bishop\'s long range when there are pawns on both sides',[
 S(BN,'With pawns on both sides of the board the bishop is often the better piece. It reaches far in one move. A knight needs several.',['e3a7']),
 L(BN,'You have a passed b-pawn. Keep the knight under control.',
  ['g2f3','Bring the king forward first.'],'g7f6',
  ['e3c5','From c5 the bishop attacks the knight and guards your b-pawn.'],'d6b5',
  ['f3f4','Your king takes space while the knight is busy blocking the pawn.'],'b5a3',
  ['c5d4','A check from a distance. The black king has to give way.']),
 L(BN2,'Use the long diagonal to hit two things at once.',
  ['e3d4','A check, and from d4 the bishop also attacks the knight on b2.'],'g7f8',
  ['d4b2','The knight had no defender, so it falls.'],'f8e7',
  ['b2c3','The bishop turns round and attacks the a5 pawn.'],'e7d6',
  ['c3a5','The a-pawn goes too, and the game is won.']),
 M('8/pp3k2/6p1/3n3p/7P/1P2B1P1/P4PK1/8 w - - 0 1','Find the pawn that the knight cannot help.','e3a7','Which black pawn is on the bishop\'s diagonal?',
  'Bxa7 wins a pawn from across the board. The knight cannot take back on a7.'),
 C('8/5pk1/6p1/4n2p/7P/4B1P1/5PK1/8 w - - 0 1','All the pawns are on one side. What is true now?',
  ['The bishop wins easily','The knight is about as good as the bishop','The knight wins easily'],1,
  'With no far side of the board to use, the bishop\'s long range matters much less and the position is level.'),
 C(BN,'What helps the bishop most here?',['Pawns far apart on both sides','Locking all the pawns','Trading off its own b-pawn'],0,
  'Play on both wings makes the knight run from side to side, and it is slow at that.'),
 T(BN,'Tap your passed pawn.','b4','No black pawn stands on the a, b or c files to stop it.')]);

const KN1='8/8/8/8/1p5N/2k5/8/6K1 w - - 0 1';
const KN2='8/8/8/8/7N/kp6/8/6K1 w - - 0 1';
const knightvpawn=U('knightpawnstop','Stop a pawn with a knight','bring a knight back in time to stop a passed pawn',[
 S(KN2,'A knight cannot catch a pawn by running straight at it. Aim for a square that attacks the queening square or the pawn\'s path.',['h4f3','f3d2','d2b1']),
 L(KN1,'Bring the knight back, gaining time with checks.',
  ['h4f5','The knight heads back and prepares a check.'],'c3c4',
  ['f5e3','A check, so the knight gains a move on the way.'],'c4c3',
  ['e3d5','Another check keeps the knight close to the pawn.']),
 L(KN2,'Find the only route, then bring your king.',
  ['h4f3','The only move. From f3 the knight can reach d2.'],'b3b2',
  ['f3d2','From d2 the knight watches b1, where the pawn wants to queen.'],'a3a2',
  ['g1f2','With the pawn held, your king can walk over.'],'a2a1',
  ['f2e3','Closer still. Black cannot queen safely.']),
 C('7N/8/8/8/8/2kp4/8/6K1 w - - 0 1','Can your knight stop this pawn?',['No, it is too far away','Yes, through f7','Yes, through g6'],0,
  'From the far corner the knight needs too many moves. Count the knight\'s route before you hope.'),
 C('8/8/8/6N1/1p6/2k5/8/7K w - - 0 1','Which move still stops the pawn?',['Kg1','Nf3','Ne6'],2,
  'Ne6 is in time: if b3, then Nc5 attacks the pawn. The other moves are too slow.'),
 C(KN2,'Which pawns are usually hardest for a knight to stop?',['Pawns in the centre','Pawns on the edge of the board','Doubled pawns'],1,
  'The knight can only get at an edge pawn from one side, so it has fewer routes.'),
 P(KN1,'draw',20,'Hold the draw against the engine.')]);

// ---------- Bishop endings that draw or win ----------
const WB='8/8/2k5/8/P7/4B3/8/4K3 b - - 0 1';
const WB2='4k3/8/8/P7/8/4B3/8/4K3 w - - 0 1';
const wrongbishop=U('wrongbishop','The wrong rook pawn','know when a bishop and a rook pawn cannot win',[
 S(WB,'White\'s a-pawn queens on a8, a light square. The bishop only moves on dark squares. If the black king reaches the corner, nothing can move it out.',['c6b7','b7a8'],['a8']),
 L(WB,'You are Black. Get to the corner and stay near it.',
  ['c6b7','Head for a8. That is all you need.'],'e1d2',
  ['b7a8','In the corner the bishop can never attack you.'],'a4a5',
  ['a8b7','Step out only as far as b7 or b8.'],'d2c3',
  ['b7a8','Back to the corner.'],'c3c4',
  ['a8b7','Keep going to and fro. White cannot make progress.']),
 L(WB2,'You are White. Keep the black king out of the corner.',
  ['a5a6','Push at once. The black king is too far away to reach a8.'],'e8d7',
  ['a6a7','Black cannot stop this pawn now.'],'d7c6',
  ['a7a8q','A new queen. The colour of your bishop no longer matters.']),
 T(WB,'Tap the square the black king wants to reach.','a8','It is the queening square, and a dark-squared bishop can never attack it.'),
 C('4k3/8/8/8/7P/8/3B4/4K3 b - - 0 1','Now it is an h-pawn with this bishop. Can Black hold?',
  ['No, the bishop covers h8','Yes, by reaching the corner','Yes, by taking the bishop'],0,
  'h8 is a dark square, the same colour as the bishop. This is the right bishop and White wins.'),
 C(WB2,'Why must White hurry here?',['The bishop is under attack','If the king gets to a8 it is a draw','The pawn is about to be taken'],1,
  'Time is everything. A slow move lets the black king head for its safe corner.'),
 C(WB,'Which pawn and bishop can be unable to win?',['A centre pawn and either bishop','A knight pawn and either bishop','A rook pawn and the wrong bishop'],2,
  'Only a pawn on the a or h file lets the defender hide in the corner like this.'),
 P(WB,'draw',20,'Hold the draw against the engine.')]);

const OD='8/8/4k3/8/1bPPK3/8/8/5B2 b - - 0 1';
const OD2='8/8/3k4/8/3KPPb1/8/8/2B5 b - - 0 1';
const oppdraw=U('oppdraw','Opposite bishops: the blockade','hold a draw with bishops on different colours, even pawns down',[
 S(OD,'The bishops move on different colours. Your king and bishop can block on squares that White\'s bishop can never attack, even two pawns down.',['b4e7']),
 L(OD,'You are Black. Set up the blockade.',
  ['b4e7','Bring the bishop back, where it can watch both pawns.'],'d4d5',
  ['e6d6','The king stands in front of the pawn on a dark square.'],'f1h3',
  ['e7f6','Stay on the long diagonal and wait.'],'h3f5',
  ['f6g5','The bishop keeps moving. White\'s bishop cannot drive your king away.']),
 L(OD2,'Now block these two pawns yourself.',
  ['g4d7','The bishop drops back to watch the pawns.'],'e4e5',
  ['d6e6','Stand in front of the pawn on a square the other bishop never touches.'],'c1a3',
  ['d7c6','Keep the bishop on the long diagonal, where it can wait.'],'a3c5',
  ['c6b7','A quiet waiting move. White has no way through.']),
 fromBlack(T('8/4b3/3k4/3P4/2P1K3/7B/8/8 w - - 3 3','Tap a black piece that White\'s bishop can never attack.','d6 e7',
  'Both stand on dark squares, and White\'s bishop only travels on light squares.')),
 C(OD,'Which move holds the draw?',['Be7','Ba3','Kf6'],0,
  'Be7 keeps the bishop in the game. The other moves let White\'s pawns break through.'),
 C(OD,'Why are opposite bishops so drawish?',['Each bishop covers squares the other cannot','Bishops cannot stop pawns','The kings are not allowed to move forward'],0,
  'The side with the pawns gets no help from its bishop on the squares where the defence stands.'),
 P(OD2,'draw',20,'Hold it against the engine.')]);

const OW='8/4kb2/8/P5P1/8/4K3/8/2B5 w - - 0 1';
const OW2='8/2bk4/8/1P5P/8/3K4/8/5B2 w - - 0 1';
const oppwin=U('oppwin','Opposite bishops: two passers','win with opposite-coloured bishops when your passed pawns are far apart',[
 S(OW,'Opposite bishops often draw, but two passed pawns far apart are a real test. Black cannot block on both sides of the board at once.',['a5a6','g5g6']),
 L(OW,'Tie the bishop to one pawn, then walk your king over to it.',
  ['a5a6','The only winning move. The pawn further from Black’s king goes first.'],'f7d5',
  ['a6a7','Push on. Now the black bishop must watch a8 all the time.'],'d5g2',
  ['e3d4','Your king sets off towards the a-pawn.'],'g2c6',
  ['d4c5','Closer, and attacking the bishop.'],'c6h1',
  ['c5b6','Still closer.'],'h1g2',
  ['b6c7','Your king heads for b8.'],'g2h1',
  ['c7b8','Next the pawn queens and the bishop must give itself up.']),
 L(OW2,'Now the far pawn is on the h-file. Do the same.',
  ['h5h6','Push the pawn that is further from the black king.'],{r:'c7e5',say:'Black\'s bishop takes the long diagonal to watch h8.'},
  ['h6h7','One step from queening. The bishop is tied to h8.'],'e5b2',
  ['d3e4','The king starts its walk.'],'b2f6',
  ['e4f5','Closer, and attacking the bishop.'],'f6a1',
  ['f5g6','Your king is on the way to support the pawn.']),
 C(OW,'Which move wins?',['g6','a6','Ke4'],1,
  'a6 makes the bishop give all its time to the a-pawn. The other moves let Black hold.'),
 T(OW,'Tap your two passed pawns.','a5 g5','Neither has a black pawn in front of it or on a file beside it.'),
 C(OW,'Why are these two pawns so dangerous?',['They protect each other','Your bishop covers both queening squares','They are too far apart to stop together'],2,
  'The black king and bishop must split their work, and your king decides which side breaks through.'),
 C(OW2,'What does your king do once the bishop is tied down?',['It walks to help the advanced pawn','It goes back to guard the other pawn','It waits next to your bishop'],0,
  'The bishop cannot both block and fight your king. Bring the king to the pawn.')]);

// ---------- Queen endings ----------
const PP='6k1/5p1p/8/8/7Q/8/qr3PPP/6K1 w - - 0 1';
const PP2='5rk1/5p1p/7Q/8/8/8/qr3PPP/6K1 w - - 0 1';
const perpetual=U('perpetual','Perpetual check','save a lost looking queen position with checks that never stop',[
 S(PP,'You are a rook down. But the black king has no g-pawn in front of it, so your queen can check it for ever.',['h4g5']),
 L(PP,'Find the checks that keep going.',
  ['h4g5','Check from the open side.'],'g8f8',
  ['g5d8','Check along the back rank.'],'f8g7',
  ['d8g5','Back again. The black king has no way to hide, so it is a draw.']),
 L(PP2,'Black has a rook on f8. Find the two squares for your queen.',
  ['h6g5','Check the king on the g-file.'],'g8h8',
  ['g5f6','Check on the diagonal.'],'h8g8',
  ['f6g5','The same checks again. Black cannot escape them.']),
 T(PP,'Tap any square on the file where the black king has no pawn in front of it.','g8 g7 g6 g5 g4 g3 g2 g1',
  'With the g-pawn gone, your queen can check along that file and around the king.'),
 C(PP,'You are a rook down. What should you play for?',['A mating attack with one queen','Checks that never end','Winning the rook back slowly'],1,
  'A game that repeats the same position three times is drawn. Perpetual check is a lifeline when you are behind.'),
 C('1r4k1/5ppp/8/8/7Q/8/q4PPP/6K1 w - - 0 1','Now the g-pawn is still there. What has changed?',
  ['Nothing, the checks still go on for ever','The queen is now lost at once','The king has shelter, so checks run out'],2,
  'A full pawn cover gives the king places to hide. Perpetual check needs an open king.'),
 P(PP2,'draw',20,'Hold the draw against the engine.')]);

const QP='4q1k1/5ppp/8/3Q4/1P6/6P1/5P1P/6K1 w - - 0 1';
const QP2='1q4k1/5ppp/8/8/1P6/6P1/4QP1P/6K1 w - - 0 1';
const queenpasser=U('queenpasser','Push a passed pawn with queens on','advance a passed pawn while your queen guards your own king',[
 S(QP,'Your b-pawn is passed. With queens on, push it with your queen nearby, and always keep an eye on checks against your king.',['b4b5']),
 L('6k1/5ppp/8/qP1Q4/8/6P1/5PKP/8 w - - 3 3','Black\'s queen attacks your b-pawn. Keep it going.',
  ['d5c6','The queen steps next to the pawn, guarding it and helping the next push.'],'h7h6',
  ['b5b6','The pawn is now two steps from queening.'],'a5a6',
  ['h2h4','Black\'s queen is tied to watching the pawn, so you can give your king more room.']),
 L('1q3k2/5ppp/8/1P6/8/6P1/4QP1P/6K1 w - - 1 2','Black\'s queen blocks the pawn. Find your way round it.',
  ['e2b2','The queen goes behind the pawn.'],'b8b6',
  ['h2h4','Give your king more room while the queen is stuck blocking.'],'g7g6',
  ['b2a3','A check first, so your queen gets to a better square with gain of time.'],'f8e8',
  ['a3a6','The queen arrives beside the pawn and challenges the blocker.'],'b6c7',
  ['b5b6','The pawn moves up, protected by your queen.']),
 T(QP,'Tap your passed pawn.','b4','No black pawn stands on the a, b or c files.'),
 C(QP2,'Why is it good to make the black queen block your pawn?',['The queen cannot move at all','A queen is a poor blocker and gets little else done','It lets you give stalemate'],1,
  'A blocking queen is tied to a humble job. Your own queen is free to create threats elsewhere.'),
 C(QP,'What must you watch most with queens on?',['Checks against your own king','The corner squares','Black\'s h-pawn'],0,
  'One open king can mean perpetual check, and then your passed pawn never gets home.'),
 P(QP,'win',60,'Win this one against the engine.')]);

const QR='1k6/1r6/2K5/Q7/8/8/8/8 w - - 0 1';
const queenrook=U('queenrook','Queen against rook','force the rook away from its king and then fork them',[
 S(QR,'Queen against rook is a win. While the rook stays beside its king it is safe. Your job is to force the two apart, then fork them.',['a5e5']),
 L(QR,'This is a classic method. Play it move by move.',
  ['a5e5','Check, and the black king heads to the corner.'],'b8a8',
  ['e5a1','Another check, circling round.'],'a8b8',
  ['a1a5','A quiet move. Black must now move something, and every move loosens the defence.'],'b7b1',
  ['a5d8','Check. The hunt for a fork begins.'],'b8a7',
  ['d8d4','Check again, closing in.'],'a7b8',
  ['d4h8','Check from far away.'],'b8a7',
  ['h8h7','Check along the seventh rank and attack b1 on the diagonal. The rook is lost.']),
 L('8/8/8/2k5/8/8/7r/Q3K3 w - - 0 1','Win the rook with a fork.',
  ['a1e5','The check also lines your queen up with the rook on h2.'],'c5c6',
  ['e5h2','The check came first, so the rook had no time to escape.']),
 M('8/8/8/5k2/8/8/r7/3QK3 w - - 0 1','Find the fork.','d1d5 d1b1','Which check also points at a2?',
  'The queen checks the king and attacks the rook on a diagonal at the same time.'),
 T(QR,'Tap the black piece that protects the rook.','b8','Only the king guards b7. Once they are separated, the rook can be picked off.'),
 C(QR,'What makes the rook easy to win?',['Trading your queen for it','Keeping your king away','Getting it far from its king'],2,
  'A lonely rook can be forked. Next to its king it is protected.'),
 C(QR,'Why is a quiet queen move sometimes the best one?',['It saves a tempo for a draw','Black must move and give something up','Checks are not allowed twice'],1,
  'This is called zugzwang. Black would be happy to stay put, but has to play.')]);

// ---------- Rook against minor piece ----------
const EX='4n1k1/5ppp/p7/8/8/8/P4PPP/3R2K1 w - - 0 1';
const EX2='6k1/pp3ppp/4b3/8/8/8/PP3PPP/2R3K1 w - - 0 1';
const exchange=U('exchange','Use the extra exchange','use a rook against a bishop or knight by getting behind the pawns',[
 S(EX,'You have a rook for a knight. The rook wins by getting into the enemy camp, attacking pawns and pinning the knight.',['d1d8','d8a8']),
 L(EX,'Break in and collect a pawn.',
  ['d1d8','The rook enters on the back rank and pins the knight to the king.'],'g8f8',
  ['d8a8','Now switch to the a-pawn from behind.'],'f8e7',
  ['a8a6','The pawn has no defender, so it falls.'],'e8c7',
  ['a6a7','The knight is pinned to the king along the seventh rank.']),
 L(EX2,'The same idea against a bishop.',
  ['c1c7','The seventh rank is a great home for your rook.'],'g8f8',
  ['c7b7','Take the loose pawn.'],'a7a6',
  ['b7b6','One rook move attacks both a6 and e6.'],'e6c4',
  ['b2b3','Chase the bishop, so it cannot keep defending a6.']),
 T(EX,'Tap the black pawn that stands alone and is easy to attack.','a6','No black pawn stands beside it, so only pieces can defend it.'),
 C(EX,'What is the best plan for the rook?',['Trade itself for the knight','Get behind the pawns and attack them','Stay on d1 and guard the back rank'],1,
  'A rook is stronger than a knight when it has open files and pawns to attack.'),
 C(EX2,'What does the side with the bishop hope for?',['Many open files','Trading the kings','Few pawns left and a safe fortress'],2,
  'With fewer pawns there is less to attack, and a defender can sometimes build a wall the rook cannot pass.'),
 P(EX,'win',50,'Win it against the engine.')]);

const RB='1k6/1b6/1K6/8/8/8/8/2R5 w - - 0 1';
const RB2='k7/8/2K5/4b3/8/8/8/1R6 b - - 0 1';
const rookbishop=U('rookbishop','Rook against bishop','know which corner saves the bishop and how to beat the other one',[
 S(RB2,'Rook against bishop is usually a draw if the defender picks the right corner: the one the bishop cannot cover. Here it is a8, a light square.',undefined,['a8']),
 L(RB,'Black is in the wrong corner, the colour of the bishop. Win.',
  ['c1g1','A waiting move that threatens a check on the eighth rank.'],'b8c8',
  ['g1g8','The check drives the king away from its bishop.'],'c8d7',
  ['b6b7','The bishop is left alone, and you take it.']),
 L(RB2,'You are Black, in the safe corner. Hold on.',
  ['e5f4','Keep the bishop far from the white king.'],'b1a1',
  ['a8b8','The king has a safe square next to the corner.'],'a1a2',
  ['f4e3','Another safe square for the bishop.'],'a2b2',
  ['b8a8','Back into the corner. White cannot make progress.']),
 M('3k4/8/3K4/8/2b5/8/8/7R w - - 0 1','The kings face each other. Find the strongest check.','h1h8','Black can only block in one way.',
  'Rh8+ leaves only Bg8, and then Rxg8 is mate.'),
 T(RB2,'Tap the corner where Black\'s king is safe.','a8','a8 is a light square and the black bishop moves only on dark squares.'),
 C(RB,'Why is Black losing here?',['The bishop is worth less than two points','The king is by a corner of the bishop\'s colour','The rook is on the c-file'],1,
  'The corner beside the king, a8, is light like the bishop. Here the checks win the bishop or mate.'),
 C(RB2,'Your bishop moves on dark squares. Which corners do you want?',['Dark corners such as a1 or h8','The centre of the board','Light corners such as a8'],2,
  'In a corner of the other colour the defence holds. With a dark-squared bishop, h1 and a8 both suit you.')]);

const RN='1n2k3/8/4K3/8/8/8/8/R7 w - - 0 1';
const RN2='7k/6n1/8/6K1/8/8/8/R7 w - - 0 1';
const RN3='6k1/8/6nK/8/8/8/8/R7 b - - 0 1';
const rookknight=U('rookknight','Rook against knight','hold with the knight close to your king and punish a knight that strays',[
 S(RN3,'Knight against rook is usually a draw while the knight stays close to its king. A knight that wanders off can be trapped.',undefined,['g8','g6']),
 L(RN,'The knight is far from help. Pin it and take it.',
  ['a1a8','The rook pins the knight to the king along the back rank.'],'e8d8',
  ['a8b8','The knight falls.'],'d8c7',
  ['b8b5','Save your rook on a square where the king cannot reach it.']),
 L(RN2,'King and knight are stuck in the corner.',
  ['g5g6','Your king attacks the knight and takes squares away.'],'g7e6',
  ['a1a8','Check on the back rank.'],'e6d8',
  ['a8d8','The knight could only block, so you take it with mate.']),
 L(RN3,'You are Black. Keep the knight next to your king.',
  ['g6f8','The knight guards your king from close by.'],'a1a7',
  ['f8e6','It steps out but stays within reach.'],'a7e7',
  ['e6f8','And it comes home again. White cannot break through.']),
 C(RN3,'Which knight move holds?',['Nh4','Nf8','Nf4'],1,
  'Nf8 stays beside the king. The moves that run away lose.'),
 T(RN,'Tap the piece your rook can pin from the back rank.','b8','From a8 the rook pins the knight on b8 against the king on e8.'),
 C(RN2,'What is the defender\'s golden rule with a knight?',['Keep the knight on the edge','Keep the king in the corner','Keep the knight near the king'],2,
  'Close together they cover each other. Apart, the knight is chased down.')]);

// ---------- Winning and saving practical endings ----------
const NH='6k1/5ppp/8/8/8/1P6/P4PPP/6K1 w - - 0 1';
const NH2='4k3/pp3ppp/8/8/8/2N5/PPP2PPP/6K1 w - - 0 1';
const nohurry=U('nohurry','Do not hurry','improve your king and pieces before you commit your pawns',[
 S(NH,'You are two pawns up. There is no need to rush. A pawn move can never be taken back, so bring your king up first.',['g1f1','f1e2','e2d3']),
 L(NH,'Walk your king towards your passed pawns.',
  ['g1f1','The king starts first.'],'g8f8',
  ['f1e2','Closer to the centre.'],'f8e7',
  ['e2d3','The king is heading for c4 to escort the queenside pawns.'],'e7d6',
  ['d3c4','Now the king is in front, ready to lead the pawns forward.']),
 L(NH2,'A knight up: improve first, then collect.',
  ['g1f1','King first. Nothing is urgent.'],'e8e7',
  ['f1e2','One more step.'],'e7d6',
  ['e2d3','Now your king is as active as Black\'s.'],'f7f5',
  ['c3b5','With everything ready, the knight gives a check that also hits a7.'],'d6e5',
  ['b5a7','The pawn is yours.']),
 T(NH2,'Tap the piece of yours that most needs to join the game.','g1','The king is still at home. In an endgame it belongs near the centre.'),
 C(NH,'What should you do before pushing the pawns?',['Trade all the pawns','Bring the king forward','Put the king in the corner'],1,
  'The king supports the pawns and guards the squares they cannot.'),
 C(NH2,'Why is it fine to take your time?',['Time does not count in endgames','A knight cannot be captured','Black has no quick threat'],2,
  'When the opponent can do nothing, every small improvement is free. Check for threats first.'),
 P(NH,'win',60,'Win this one against the engine.')]);

const TA='3rk3/5ppp/8/8/8/1P6/P4PPP/3RK3 w - - 0 1';
const TA2='3qk3/5ppp/8/8/8/1P6/P4PPP/3QK3 w - - 0 1';
const tradeahead=U('tradeahead','Ahead? Trade pieces','trade pieces when you are material up, and keep your pawns',[
 S(TA,'You are two pawns up. With fewer pieces, Black has less to fight with. Trade pieces, but keep your pawns: they are what will win.',['d1d8']),
 L(TA,'Trade rooks, then bring your king to the pawns.',
  ['d1d8','Take the rook and make the trade.'],'e8d8',
  ['e1d2','The pawn ending is easier. The king comes first.'],'d8d7',
  ['d2d3','Keep walking.'],'d7d6',
  ['d3d4','Your king takes a strong square in the centre.'],'g7g6',
  ['b3b4','Now the extra pawns start to move.']),
 L(TA2,'Queens cause the most tricks. Trade them.',
  ['d1d8','Take off the queens.'],'e8d8',
  ['e1d2','Black\'s best chance, checks against your king, is gone.'],'g7g5',
  ['a2a4','Push where you have the extra pawns.'],'f7f5',
  ['d2d3','The king supports the queenside.']),
 C(TA,'You are ahead. Which should you avoid trading?',['Rooks','Queens','Pawns'],2,
  'Every pawn traded is one fewer chance to make a new queen. Trade pieces instead.'),
 C('6k1/5ppp/8/8/8/1P6/P4PPP/6K1 w - - 0 1','All the pieces are gone. What is your plan?',
  ['Keep the king on the back rank','Activate the king and make a passed pawn','Give back a pawn to be safe'],1,
  'With no pieces left to attack your king, it can march out and help.'),
 T(TA,'Tap the black piece you should trade off.','d8','The rook is Black\'s only piece besides the king. Trading it takes away most of Black\'s chances.'),
 P(TA,'win',60,'Win it against the engine.')]);

const TB='8/8/3k4/1p1p4/2P1P3/3BK3/8/8 b - - 0 1';
const TB2='8/8/3k4/4p1p1/3P1P2/3BK3/8/8 b - - 0 1';
const tradebehind=U('tradebehind','Behind? Trade pawns','save a game a piece down by exchanging the last pawns',[
 S(TB,'Black is a bishop down. But a bishop alone cannot mate. If every white pawn leaves the board, the game is drawn.',['d5e4','b5c4']),
 L(TB,'You are Black. Get rid of both white pawns.',
  ['d5e4','Trade one pawn.'],'d3e4',
  ['b5c4','The last white pawn goes too. A king and bishop cannot mate.']),
 L(TB2,'Do it again. White must be left without pawns.',
  ['e5d4','The first white pawn goes.'],'e3d4',
  ['g5f4','The last white pawn goes, and a lone bishop cannot win.']),
 C('4k3/8/8/5p2/6P1/5N2/4K3/8 b - - 0 1','Black is a knight down. Which move saves the game?',['Ke7','f4','fxg4'],2,
  'Taking the last white pawn leaves a king and knight, which cannot force mate.'),
 M('8/8/4k3/1p6/P7/2N1K3/8/8 b - - 0 1','Black to move. Save the game.','b5a4','Which pawn is White\'s last hope?',
  'bxa4 removes White\'s only pawn. Even after Nxa4, a knight alone cannot win.'),
 C(TB,'When you are behind, what should you try to trade?',['Pieces, leaving the pawns','Pawns','Your king\'s defenders'],1,
  'The stronger side needs pawns to win. Each pawn you exchange brings the draw closer.'),
 T('8/8/3k4/2p5/1P6/3BK3/8/8 b - - 0 1','Tap the white pawn Black must capture to draw.','b4','It is the only white pawn. Without it the game is drawn.')]);

const TW='6k1/5ppp/r7/P7/8/6P1/5PKP/R7 w - - 0 1';
const TW2='8/4kp2/r5p1/P6p/7P/4K1P1/5P2/R7 w - - 0 1';
const twoweak=U('twoweak','Two weaknesses in an ending','use a passed pawn to tie down the defender, then attack somewhere else',[
 S(TW,'Your a-pawn keeps Black\'s rook busy. That is one problem for Black. To win, you make a second one somewhere else.',['g2f3','f3e4']),
 L(TW,'Leave the pawn where it is and bring your king forward.',
  ['g2f3','The king heads out.'],'g8f8',
  ['f3e4','Towards the centre.'],'f8e7',
  ['f2f4','Now gain ground on the kingside.'],'e7d7',
  ['e4d4','Your king can turn either way, while Black\'s rook must watch the a-pawn.']),
 L(TW2,'The same idea with other pawns.',
  ['e3f4','The king steps forward.'],'f7f6',
  ['f4e3','No need to force it. Turn back towards the other side.'],'e7d8',
  ['e3d4','Head towards the a-pawn.'],'d8d7',
  ['d4c4','The king comes to challenge the blocking rook.']),
 T(TW,'Tap the black piece that is tied to a job.','a6','The rook stands in front of the a-pawn. If it leaves, the pawn runs.'),
 C(TW,'What is the winning idea?',['Trade your a-pawn at once','Attack a second target with your king','Wait until Black makes a mistake'],1,
  'One weakness can often be held. Two weaknesses far apart are too many to guard.'),
 C(TW2,'Why is your rook well placed on a1?',['It guards your king','It attacks the black king','It stands behind your passed pawn'],2,
  'Behind the pawn it supports it, while Black\'s rook is stuck in front.'),
 P(TW,'win',60,'Win this one against the engine.')]);

const FO='8/5pk1/4r3/8/8/8/5K2/3Q4 b - - 0 1';
const FO2='8/1kp5/3r4/8/8/8/2K5/4Q3 b - - 0 1';
const fortress=U('fortress','Build a fortress','hold a queen with a rook and pawn by keeping everything protected',[
 S(FO,'A fortress is a setup the stronger side cannot break. Here the rook stays on the sixth rank, guarded by the pawn, and the king stays by the pawn.',undefined,['e6','f7','g7']),
 L(FO,'You are Black. Keep the rook guarded.',
  ['e6f6','A check first, while it is safe.'],'f2g3',
  ['f6e6','Back to e6, where the f7 pawn guards the rook.'],'d1d4',
  ['g7g8','Step out of the check and stay near the pawn.'],'g3f4',
  ['e6g6','The rook moves along the sixth rank, still guarded by the pawn.']),
 L(FO2,'Now build it on the other side.',
  ['d6c6','A check, and the rook is guarded.'],'c2b3',
  ['c6d6','Return to the square the c7 pawn protects.'],'e1e4',
  ['b7b8','The king stays close to the pawn.'],'b3c4',
  ['d6b6','Shuffle the guarded rook. White cannot break in.']),
 T(FO,'Tap the black pawn that holds the whole fortress together.','f7','It guards e6 and g6, the squares your rook uses.'),
 C(FO,'What must the rook avoid?',['Giving any check','Standing where nothing guards it','Moving along the sixth rank'],1,
  'A rook with no guard can be forked by the queen. Let the pawn or the king look after it.'),
 C(FO,'Why can the white king not get through?',['White has no queen left','Black keeps giving check for ever','The rook on the sixth rank bars the way'],2,
  'The rook cuts off the rank, so the white king cannot come up to help its queen.'),
 P(FO,'draw',30,'Hold the fortress against the engine.')]);

export default {id:'endgames2',name:'Endgames: pieces',blurb:'Rook, minor piece and queen endings, and how to turn an edge into a win.',sections:[
 sec('rook-active','Rook endings: stay active',2,[active,behind,cutoff]),
 sec('practical','Winning and saving endings',2,[nohurry,tradeahead,tradebehind]),
 sec('rook-key','Rook endings: two key positions',3,[lucena,philidor]),
 sec('minor','Bishop against knight and pawns',3,[badbishop,bishopknight,knightvpawn]),
 sec('bishops','Bishop endings: draw or win',3,[wrongbishop,oppdraw,oppwin]),
 sec('queens','Queen endings',3,[perpetual,queenpasser]),
 sec('rook-hard','Rook endings: defence and extra pawns',4,[extra,shortside,knightpawn]),
 sec('exchange','Rook against bishop or knight',4,[exchange,rookbishop,rookknight]),
 sec('plans','Two weaknesses and fortresses',4,[twoweak,fortress]),
 sec('expert','Vancura and queen against rook',5,[vancura,queenrook])
]};
