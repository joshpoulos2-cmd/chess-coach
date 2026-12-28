// Strategy track: structures, weaknesses and judgement. Data only.
/** Seen from White's side, whoever is to move. */
const fromWhite = (b) => ({ ...b, side: 'w' });
/** Which side's piece it is, is the question: a tap on the other side's counts as wrong. */
const bySide = (b) => ({ ...b, sides: true });
const S=(fen,text,more={})=>({k:'show',fen,text,...more});
// moves: [move, why] is the learner, a string or {r,say} is the reply
const L=(fen,ask,...moves)=>({k:'line',fen,ask,moves:moves.map(m=>Array.isArray(m)?{u:m[0],why:m[1]}:typeof m=='string'?{r:m}:m)});
const C=(fen,ask,options,answer,why)=>({k:'choice',fen,ask,options,answer,why});
const T=(fen,ask,squares,why)=>({k:'tap',fen,ask,squares,why});
const unit=(id,title,can,bites,more={})=>({id:'strategy-'+id,title,can,...more,bites});

const count=()=>{
 const storm='2r3k1/pp3ppp/1q6/8/8/8/PPPQ1P1P/3R2K1 w - - 0 1';
 const active='r5k1/pp1R1ppp/n7/3N4/8/8/PP3PPP/6K1 w - - 0 1';
 return unit('count','Four things to check','judge who is better from material, king safety, activity and pawns',[
  S(storm,'Judge a position by four things: material, king safety, how active the pieces are, and the pawns. Here material is level, but one king has less cover.',{marks:['g1','g8']}),
  bySide(T(storm,'Material is level. Tap the king that is less safe.',['g1'],'White has no g-pawn, so nothing shields that king on the g-file. Black still has all three pawns at home.')),
  C('2r3k1/pp3ppp/4pn2/8/8/1NN1P3/PP3PPP/3R2K1 w - - 0 1','Count the material. Who is ahead?',['Level','White, by a knight','Black, by a pawn'],1,'Each side has a rook and six pawns, but White has two knights against one.'),
  L(active,'Material is level, but your pieces are far more active. Make it count.',
   ['d7b7','Your rook is on the seventh rank and takes a pawn that nothing protects.'],'a6c5',
   ['b7c7','The rook steps away from the knight and attacks it in return.'],'c5e6',
   ['d5e7','Your knight joins in with check.'],'g8f8',
   ['c7c8','A check that offers to swap rooks while you are a pawn up.'],'a8c8',
   ['e7c8','You are a clean pawn up, and the knight on c8 already attacks a7.']),
  bySide(T('6k1/pp3ppp/n7/3N4/8/8/PP3PPP/6K1 w - - 0 1','Tap the knight that is doing less work.',['a6'],'On the edge it reaches four squares. The knight in the middle reaches eight.')),
  L('2r3k1/pp3ppp/4p3/8/8/4P3/PP3PPP/3R2K1 w - - 0 1','Nothing is weak yet. Make your pieces the better ones.',
   ['g2g3','Give your king air first, so the rook can leave the back rank safely.'],'a7a5',
   ['d1d7','A rook on the seventh rank attacks pawns from the side and keeps the enemy busy.'],'c8b8',
   ['g1g2','Your king steps out and can now walk towards the middle.']),
  C('2r3k1/pp3ppp/1q6/8/8/8/PPPQ1P1P/3R2K1 b - - 0 1','Black to move. What should Black aim at?',['White’s king, which is short of cover','Swapping every piece off quickly','Only winning the pawn on a2'],0,'The missing g-pawn gives Black’s queen a way in. Swapping everything would make that weakness matter much less.'),
  C('4k3/pp3ppp/8/8/8/2P5/P1P2P1P/4K3 w - - 0 1','Five pawns each. Whose pawns are better?',['White’s, they cover more files','They are equally good','Black’s, they stand together'],2,'Black’s pawns can protect each other. Not one of White’s pawns has a friendly pawn on a file beside it.'),
 ]);
};

const target=()=>{
 const d6='r2r2k1/1p3ppp/p2p4/4p3/4P3/8/PPPR1PPP/3R2K1 w - - 0 1';
 const c6='2r2rk1/p4ppp/2p5/8/8/4P3/P4PPP/2R2RK1 w - - 0 1';
 return unit('target','Find the target','pick out a target and aim your pieces at it',[
  S(d6,'A target is something that cannot easily run or be defended: a weak pawn or an open king. Here it is the pawn on d6.',{marks:['d6']}),
  L(d6,'Two of your rooks attack d6 and only one rook defends it. Take it.',
   ['d2d6','Two attackers against one defender wins the pawn.'],'d8d6',
   ['d1d6','You are a pawn up and the rook already looks at a6.'],'g8f8',
   ['g1f1','Step off the back rank and start bringing the king in.']),
  T(c6,'Tap the black pawn White can attack down a file right now.',['c6'],'White has no c-pawn, so the rook on c1 looks straight at c6. No black pawn can protect it.'),
  L(c6,'Build up against c6.',
   ['c1c4','The rook steps up so that the other rook can come in behind it.'],'f8d8',
   ['f1c1','Two rooks now attack c6, so Black must find a second defender.'],'d8d6',
   ['h2h3','Black is tied to c6. You have time to give your king some air.']),
  C('r5k1/3n1p1p/4p1p1/p7/8/1N2P2P/3B1PP1/R5K1 w - - 0 1','Which black pawn is the target?',['The pawn on a5','The pawn on f7','The pawn on g6'],0,'Your rook, knight and bishop all reach a5, and only the black rook defends it.'),
  L('r5k1/3n1p1p/4p1p1/p7/8/1N2P2P/3B1PP1/R5K1 w - - 0 1','Count attackers and defenders, then win the pawn.',
   ['a1a5','Taking with the rook swaps rooks too, and your other pieces can take back.'],'a8a5',
   ['b3a5','You have won the pawn. Three attackers were too many for one defender.']),
  T('3r2k1/pp1q1p2/2p1p3/3p4/8/4P3/PP1Q1PPP/3R2K1 w - - 0 1','Tap the biggest target in Black’s camp.',['g8'],'The g and h pawns are gone, so the king has little cover. A king is the most valuable target of all.'),
 ]);
};

const iso=()=>{
 const start='3r2k1/pp3ppp/4bn2/3p4/8/1N2P3/PP2BPPP/3R2K1 w - - 0 1';
 return unit('isolated','The isolated pawn','block an isolated pawn and then attack it',[
  S(start,'A pawn with no friendly pawn on the files beside it is isolated. Only pieces can defend it. First block it, then attack it.',{marks:['d5','d4']}),
  T(start,'Tap the square where a white piece blocks the pawn.',['d4'],'A piece on d4 stops the pawn, and no black pawn can ever chase it away.'),
  L(start,'Block the pawn, then point pieces at it.',
   ['b3d4','The knight sits right in front of the pawn, safe from black pawns.'],'a7a6',
   ['e2f3','The bishop aims at d5, so Black’s pieces have to stay on guard.'],'g8f8',
   ['g1f1','There is no hurry. The pawn cannot move, so improve your king.']),
  T(start,'Tap every black piece that is defending d5.',['d8','e6','f6'],'Rook, bishop and knight are all guarding one pawn. Pieces on guard duty cannot do much else.'),
  L('3r2k1/pp3ppp/4bn2/3p4/3N4/4PB2/PP3PPP/2R3K1 w - - 0 1','The pawn is blocked and Black is passive. Use the open c-file.',
   ['c1c7','While Black guards d5, your rook walks in.'],'e6c8',
   ['d4b5','The knight protects your rook and attacks a7 as well.'],'f6e8',
   ['c7c5','The rook drops back and still hits d5.'],'c8e6',
   ['b5a7','You have won a pawn. Black could not cover everything.']),
  C(start,'White to move. What is the best plan against d5?',['Put a piece on d4 and then attack d5','Push e3 to e4 and swap the pawns','Leave d5 alone and attack the king'],0,'Blocking comes first. Swapping the pawn off would end Black’s problem.'),
  C('3r2k1/pp3ppp/4bn2/3p4/8/1N2P3/PP2BPPP/3R2K1 b - - 0 1','You own the d5 pawn. What would you most like to do with it?',['Keep it on d5 for ever','Swap your defending pieces and keep the pawn','Get it to d4 and trade it off'],2,'An isolated pawn that can advance and be swapped is no weakness. That is why White tries to block d4 first.'),
 ]);
};

const doubled=()=>{
 const ruy='r1bqkbnr/1pp2ppp/p1p5/4p3/4P3/5N2/PPPP1PPP/RNBQ1RK1 b kq - 1 5';
 const ending='4k3/ppp2ppp/2p5/8/4P3/8/PPP2PPP/4K3 w - - 0 1';
 const cc='2r3k1/p2nbppp/2p5/2p5/8/1N2P3/PP1B1PPP/2R3K1 w - - 0 1';
 return unit('doubled','Doubled pawns','use doubled pawns against your opponent, and live with your own',[
  S(ending,'Black’s c-pawns are doubled. Four pawns against three on that side cannot make a passed pawn by force. White’s four against three can.',{marks:['c6','c7']}),
  L(ending,'You have the healthy majority. Start using it.',
   ['e1e2','With no queens on, the king belongs in the middle.'],'e8e7',
   ['e2e3','Keep walking towards the action.'],'f7f6',
   ['e3f4','The king leads. Your kingside pawns can make a passed pawn, while Black’s queenside pawns cannot.']),
  T(cc,'Tap both of Black’s doubled pawns.',['c5','c6'],'They are isolated as well, so only pieces can protect them.'),
  C(cc,'What makes these doubled pawns weak?',['The queens are already off','No black pawn can protect them','Black has a knight and a bishop'],1,'With no b-pawn or d-pawn, pieces must do all the defending, and the front pawn cannot be helped by the back one.'),
  C(ruy,'Black has doubled pawns. What does Black get in return?',['Two bishops and open lines','An extra pawn','A much safer king than White'],0,'White gave up a bishop for a knight. Black keeps both bishops and gets a half-open d-file.'),
  L(ruy,'Now you have the doubled pawns. Show what you got for them.',
   ['f7f6','Protect e5 first and keep both bishops.'],'d2d4',
   ['e5d4','Opening the centre suits the side with two bishops.'],'f3d4',
   ['c6c5','Your doubled pawn earns its keep by chasing the knight.'],'d4b3',
   ['d8d1','The d-file is open. Swapping queens keeps your king safe.'],'f1d1',
   ['c8g4','The bishop comes out and hits the rook. Your pieces are very active.']),
  C(cc,'You are White. How do you go about winning a pawn here?',['Swap everything into a king ending at once','Attack on the kingside','Bring more pieces to bear on c5'],2,'The pawn on c5 has no pawn to help it. Add attackers until Black runs out of defenders.'),
 ]);
};

const backward=()=>{
 const d6='r4rk1/1p2bppp/p2p1n2/4p3/4P3/1NN5/PPP2PPP/3R1RK1 w - - 0 1';
 const free='3r1rk1/1p2bppp/p2pbn2/4p3/4P3/2N1B3/PPP1BPPP/3R1RK1 b - - 0 1';
 return unit('backward','The backward pawn','spot a backward pawn, press it, and free your own',[
  S(d6,'d6 is backward: the pawns beside it have gone past or gone, so no pawn can protect it. The square in front of it is weak too.',{marks:['d6','d5']}),
  T(d6,'Tap the weak square in front of the backward pawn.',['d5'],'No black pawn can ever attack d5, so a white piece can settle there.'),
  L(d6,'Take the square, then lean on the pawn.',
   ['c3d5','The knight takes the square that no black pawn can cover.'],'f6d5',
   ['d1d5','The rook takes back and presses on d6.'],'a8c8',
   ['c2c3','A calm move that keeps the black rook out of c2.'],'g7g6',
   ['f1d1','Two rooks on the file. Black has to keep guarding d6.']),
  C(free,'Black to move. How can Black get rid of the weakness?',['Push d6 to d5 and trade it','Guard d6 with every piece and wait','Push the a-pawn further'],0,'A backward pawn that can advance safely is only weak for a moment. Black has enough pieces watching d5.'),
  L(free,'You are Black. Advance the backward pawn before White blocks it.',
   ['d6d5','Black has enough pieces watching d5 to push now.'],'e4d5',
   ['f6d5','Take back with the knight. The weak d-pawn has gone and your pieces are active.']),
  T('3r1rk1/ppp2ppp/8/4p3/2P1P3/3P4/1P3PPP/2R2RK1 w - - 0 1','Now it is White’s problem. Tap White’s backward pawn.',['d3'],'The pawns on c4 and e4 have gone ahead, so neither can protect d3. Black has the half-open d-file to attack it.'),
  C(d6,'You are White. Which piece trade helps you most?',['Both pairs of rooks','The defenders of d5, then pile up on d6','Every piece, straight into a king ending'],1,'Once d5 is yours for good, your pieces can use it while the rooks attack d6 down the file.'),
 ]);
};

const passed=()=>{
 const b5='r5k1/5ppp/8/1P6/8/8/5PPP/1R4K1 w - - 0 1';
 const d5='2r3k1/5ppp/8/3P4/8/8/5PPP/3R2K1 b - - 0 1';
 return unit('passed','Passed pawns','make a passed pawn, support it and block your opponent’s',[
  S(b5,'A passed pawn has no enemy pawn ahead of it, on its own file or the ones beside it. A rook belongs behind it, gaining room with each step.',{marks:['b5'],arrows:['b1b5']}),
  fromWhite(T(d5,'Tap the white passed pawn.',['d5'],'No black pawn stands on the c, d or e file, so only pieces can stop it.')),
  L(b5,'Your rook is behind the pawn. Bring up the king to help.',
   ['g1f1','Start the king on its way to the pawn.'],'g8f8',
   ['f1e2','Another step. There is no need to rush the pawn.'],'f8e7',
   ['e2d3','The king heads for the squares around the pawn.'],'e7d6',
   ['d3c4','Now king and rook both support it, and it is ready to go.']),
  L('7k/ppp5/8/PPP5/8/8/8/7K w - - 0 1','Three against three. Break through and make a passed pawn.',
   ['b5b6','Offer a pawn to pull a black pawn off its file.'],'a7b6',
   ['c5c6','A second offer. If the b7 pawn takes it, a5 to a6 runs through.'],'b6a5',
   ['c6b7','The pawn is now one step from the end and nothing can stop it.'],'h8g7',
   ['b7b8q','A new queen. The black king was too far away to help.']),
  T(d5,'Black wants to stop the pawn. Tap the best square to block it.',['d6'],'A piece right in front stops the pawn, and a pawn cannot capture straight ahead.'),
  L(d5,'You are Black. Get your king in front of the pawn.',
   ['g8f8','The king sets off towards the pawn.'],'g1f1',
   ['f8e7','Your king now covers d6, the square in the pawn’s path.'],{r:'d5d6',say:'White checks and pushes the pawn, with the rook behind it.'},
   ['e7d7','The king stands in front. The pawn cannot pass while it stays there.']),
  C(b5,'Why is the white rook so well placed on b1?',['It gains room every time the pawn steps forward','It guards the king on g1','It is attacking the black rook'],0,'A rook behind a passed pawn supports it all the way. A rook in front of it would get more cramped with each step.'),
 ]);
};

const protectedPasser=()=>{
 const a='8/8/3k2p1/3P4/2P5/8/5KP1/8 w - - 0 1';
 const make='6k1/6pp/8/3p4/3PP3/8/6PP/6K1 w - - 0 1';
 return unit('protected','The protected passed pawn','make a protected passed pawn and win with it',[
  S(a,'d5 is passed and c4 protects it. The black king cannot capture it, yet has to stay close in case it runs. That leaves your king free.',{marks:['d5','c4']}),
  T(a,'Tap the white pawn that is keeping the passed pawn safe.',['c4'],'While c4 stands, the king cannot take d5.'),
  L(a,'The black king is stuck watching d5. March your king forward.',
   ['f2f3','Bring the king towards the middle.'],'d6e7',
   ['f3e4','The king moves up beside your pawns.'],'e7d6',
   ['e4f4','Step aside and make the black king choose.'],'d6e7',
   ['f4e5','Your king has taken over the centre and your pawns can now advance.']),
  L(make,'Make a passed pawn that has a bodyguard.',
   ['e4e5','Now e5 is passed, and d4 protects it.'],'g8f7',
   ['g1f2','The king comes to help.'],'f7e6',
   ['f2e3','The black king must block e5, while yours can still choose where to go.']),
  C(a,'Why is a protected passed pawn so strong in a king ending?',['It can move backwards if attacked','The enemy king is tied to it while yours is free','It is worth as much as a knight'],1,'The defender must never let it run. Your own king does not need to babysit it.'),
  T(make,'Which square should a white pawn go to, to make a protected passer?',['e5'],'On e5 no black pawn is ahead of it on the d, e or f files, and d4 guards it.'),
  {k:'play',fen:'8/6p1/3k4/3P4/2P5/8/6P1/5K2 w - - 0 1',goal:'win',maxMoves:30,ask:'Win it. Keep d5 protected and use your king.'},
 ]);
};

const majority=()=>{
 const two='8/pp3k2/8/8/8/8/PPP2K2/8 w - - 0 1';
 const ruy='4k3/ppp2ppp/2p5/8/4P3/8/PPP2PPP/4K3 w - - 0 1';
 return unit('majority','Use your pawn majority','turn an extra pawn on one side into a passed pawn',[
  S('8/4kppp/8/pp6/8/8/PPP2PPP/4K3 w - - 0 1','On the queenside White has three pawns against two. A majority like that can make a passed pawn.',{marks:['a2','b2','c2']}),
  T(two,'Tap the pawn that has no black pawn in front of it.',['c2'],'That is the one to lead with. It is the pawn most likely to become passed.'),
  L(two,'Three pawns against two. King first, then the free pawn.',
   ['f2e3','The king comes up before the pawns.'],'f7e6',
   ['e3d4','A king in the middle can help on either side.'],{r:'b7b6',say:'Black moves a pawn up to slow you down.'},
   ['c2c4','Lead with the pawn that has nobody in front of it.']),
  L('6k1/pp3ppp/8/8/8/8/PPP2PPP/6K1 w - - 0 1','You have three against two on the queenside. Get your king there.',
   ['g1f1','With no other pieces left, the king is your best attacker.'],'f7f6',
   ['f1e2','Head for the middle.'],'g8f7',
   ['e2e3','One more step towards the queenside.'],'f7e6',
   ['e3d4','Now your king supports the pawns before they advance.']),
  C(ruy,'Black has four queenside pawns against three. Can they force a passed pawn?',['Yes, four always beats three','No, the doubled c-pawns spoil it','Yes, by pushing the a-pawn first'],1,'A majority with doubled pawns is often crippled: it cannot force a passed pawn against healthy pawns.'),
  C(two,'Which plan uses White’s extra pawn best?',['Keep all the pawns at home and wait','Swap the a-pawns and stop there','Make a passed pawn with king and queenside pawns'],2,'A passed pawn pulls the enemy king away, or queens. Waiting lets the extra pawn count for nothing.'),
  {k:'play',fen:two,goal:'win',maxMoves:30,ask:'Win it. Use your king and make a passed pawn.'},
 ]);
};

const sixth=()=>{
 const d='4r1k1/pp3ppp/3P4/8/8/8/PP3PPP/2R3K1 w - - 0 1';
 return unit('sixth','A pawn on the sixth','use an advanced pawn to tie your opponent down and break through',[
  S(d,'A passed pawn on the sixth rank is a wedge. It is two steps from queening, so something must watch it all the time.',{marks:['d6','d8']}),
  T(d,'Tap the black piece that is guarding d8, where the pawn wants to queen.',['e8'],'The rook is the only piece covering d8. It has a job it cannot leave.'),
  L(d,'Push, then bring your rook.',
   ['d6d7','The pawn hits the rook and threatens to queen.'],'g8f8',
   ['c1c8','Pin the rook to its king and add an attacker to d8.'],'e8d8',
   ['c8d8','Take the defender, with check.'],'f8e7',
   ['d8f8','If the king takes the rook, the pawn queens. If it takes the pawn, f7 falls.'],'e7d7',
   ['f8f7','Check, and you collect pawns with a rook against none.']),
  L('2r3k1/5p1p/5Pp1/8/8/4Q3/5PPP/6K1 w - - 0 1','A wedge near the king can give mate. Aim your queen at g7.',
   ['e3h6','Now the queen threatens mate on g7, with the f6 pawn supporting it.'],'c8c1',
   ['h6c1','Simply take the checking rook.'],'h7h5',
   ['c1h6','The same idea again, and Black has no good answer.'],'h5h4',
   ['h6g7','Mate. The pawn on f6 protects the queen.']),
  C(d,'White to move. How should White use the wedge?',['Push it to d7 and bring the rook to help','Give it up at once to open the d-file','Ignore it and only push pawns on the kingside'],0,'The pawn is worth most going forward with support. Black has to spend pieces holding it back.'),
  L('2r3k1/pp3ppp/3P4/8/8/8/PP3PPP/3R2K1 b - - 0 1','You are Black. Stop the pawn before it gets help.',
   ['g8f8','The king hurries over to the pawn.'],'d6d7',
   ['c8d8','The rook stands in front, on the queening path.'],'d1d3',
   ['f8e7','Now the king attacks d7 and the pawn is in trouble.']),
  T(d,'Tap the square the pawn wants to reach next.',['d7'],'On d7 it attacks c8 and e8 and is one step from queening.'),
 ]);
};

const makeOutpost=()=>{
 const d5='r1bq1rk1/pp2bppp/2np1n2/4p3/4P3/2N1BN2/PPPQBPPP/R4RK1 w - - 0 1';
 const d4='r4rk1/pppqbppp/2n1bn2/4p3/4P3/2NPBN2/PP2BPPP/R2Q1RK1 b - - 0 1';
 return unit('outpost-make','Make an outpost','remove the defenders of a square and put a knight on it',[
  S(d5,'An outpost is a square no enemy pawn can attack, where your piece can settle. d5 is one here. A black knight on f6 still guards it.',{marks:['d5','f6']}),
  T(d5,'Tap the central square that no black pawn can ever attack.',['d5'],'Black’s c-pawn has gone and the e-pawn has passed it.'),
  L(d5,'Get rid of a guard, then take the square.',
   ['e3g5','Attack the knight that watches d5.'],'c8e6',
   ['g5f6','Give up the bishop to remove the defender.'],'e7f6',
   ['c3d5','Your knight arrives, and no black pawn can ever push it away.']),
  C(d5,'Why swap your bishop for the knight on f6?',['A bishop is always worse than a knight','That knight is one of the guards of d5','It wins a pawn at once'],1,'To own a square, trade off the pieces that can contest it.'),
  L(d4,'You are Black. This time d4 is your outpost square. Clear a way in.',
   ['e6g4','Attack the knight that guards d4.'],'h2h3',
   ['g4f3','Take the guard off the board.'],'e2f3',
   ['c6d4','No white pawn can hit d4, and if a piece takes your knight, the e5 pawn takes back.']),
  T(d4,'Tap the two white pieces that guard d4.',['f3','e3'],'The knight and the bishop both cover d4. The fewer guards, the easier the square is to use.'),
  C('2r2rk1/pp3ppp/3p1b2/3Np3/4P3/8/PPP2PPP/3R1RK1 w - - 0 1','What makes d5 such a good home for this knight?',['No black pawn can attack it and e4 protects it','It is close to the white king','The black bishop can never move'],0,'A safe, protected square in the centre is what you are looking for. The black bishop moves on dark squares and cannot touch d5.'),
 ]);
};

const useOutpost=()=>{
 const a='2r2rk1/pp3ppp/3p1b2/3Np3/4P3/8/PPP2PPP/3R1RK1 w - - 0 1';
 const b='3r2k1/pp3ppp/4b3/8/3N4/4P2P/PP3PP1/2R3K1 w - - 0 1';
 return unit('outpost-use','Use your outpost','get the most from a knight that cannot be chased away',[
  S(a,'The knight on d5 cannot be attacked by pawns, and the dark bishop can never reach it. Keep it there and improve everything around it.',{marks:['d5']}),
  T(a,'Tap the black piece that can never attack the knight on d5.',['f6'],'d5 is a light square and that bishop only moves on dark squares.'),
  L(a,'Take away Black’s ideas while your knight watches.',
   ['c2c3','This takes b4 and d4 away from Black’s pieces, so they have less to do.'],'c8c4',
   ['f2f3','Protect e4, the pawn that holds your knight up. There is no hurry.']),
  C(a,'Which piece is doing more here?',['The bishop on f6, as bishops are long range','Neither, they are exactly equal','The knight on d5, which hits squares all round it'],2,'The knight is central and safe. The bishop looks at its own pawn on e5 and has little to aim at.'),
  L(b,'Sometimes you trade the outpost knight for a lasting weakness.',
   ['d4e6','Swap the knight now, because Black must take back with a pawn.'],'f7e6',
   ['g1f1','e6 now stands alone. Bring your king up and take your time.'],'d8d7',
   ['f1e2','With a fixed weakness to aim at, you can improve every piece first.']),
  T('3r2k1/pp4pp/4p3/8/8/4P2P/PP3PP1/2R3K1 w - - 0 1','Tap Black’s new weakness.',['e6'],'With no d-pawn or f-pawn left, only pieces can protect e6.'),
  C(a,'When is it right to give up a strong knight?',['When you get something lasting in return','As soon as the opponent attacks anything','Never, whatever happens'],0,'An outpost is an advantage you can swap for another: a weak pawn, material, or an attack.'),
 ]);
};

const colour=()=>{
 const holes='2r2rk1/pp3p1p/4pBp1/8/8/4Q3/PP3PPP/6K1 w - - 0 1';
 const dragon='r1bq1rk1/pp1nppbp/3p1np1/8/3NP3/2N1BP2/PPPQ2PP/R3KB1R w KQ - 0 1';
 const gone='3r2k1/ppq2p1p/2n1p1p1/8/8/2N1P2P/PP2QPP1/3R2K1 w - - 0 1';
 return unit('colour','Weak colour squares','use the squares left weak when a bishop has been swapped',[
  S(holes,'Black’s kingside pawns stand on light squares and there is no dark-squared bishop. So the dark squares near the king, like f6 and g7, are holes.',{marks:['f6','g7','h6']}),
  T(gone,'Black has no dark bishop. Tap the two holes beside the g6 pawn.',['f6','h6'],'The pawn on g6 guards f5 and h5. It can never guard f6 or h6.'),
  L(holes,'Your bishop sits in a hole. Bring the queen to the dark squares.',
   ['e3h6','The queen threatens mate on g7, protected by the bishop.'],'c8c1',
   ['h6c1','Take the rook that gave check.'],'f8d8',
   ['f6d8','You have won a rook, and Black’s king is still short of dark-square cover.']),
  L(dragon,'Swap Black’s best defender of the dark squares.',
   ['e3h6','Offer to trade the dark-squared bishops.'],'g7h6',
   ['d2h6','The dark squares around the king have lost their main guard.']),
  C(dragon,'Which black piece looks after the dark squares near the king?',['The rook on f8','The bishop on g7','The queen on d8'],1,'With pawns on g6 and f7, the bishop on g7 covers the gaps. Trade it and they are exposed.'),
  C(gone,'White to move. Which piece plan fits the dark squares?',['Put a knight on e4 and head for f6','Trade the knight for a pawn','Move the knight back to b1'],0,'From e4 the knight can jump to f6 with check. A hole is only useful if a piece can get there.'),
  T(holes,'Tap the white piece that already sits in a hole.',['f6'],'No black pawn can attack f6, and Black has no dark bishop to challenge it.'),
 ]);
};

const iqp=()=>{
 const brk='2r1r1k1/pp1qbppp/2n1bn2/8/3P4/P1N2N2/BP2QPPP/R1BR2K1 w - - 0 1';
 const build='r1bq1rk1/pp2bppp/2n1pn2/8/3P4/P1NB1N2/1P3PPP/R1BQ1RK1 w - - 0 1';
 return unit('iqp','Play with an isolated queen pawn','use the space and activity an isolated queen pawn gives',[
  S(build,'White’s d4 pawn is isolated. In return it gives space, the e5 square and open lines. Keep pieces on and attack before an ending.',{marks:['d4','e5']}),
  T(build,'Tap the two squares your isolated pawn guards for a knight.',['e5','c5'],'The pawn on d4 guards both e5 and c5.'),
  L(build,'Develop actively, with your eye on the kingside.',
   ['c1f4','The bishop takes a strong diagonal and helps control e5.'],'b7b6',
   ['f1e1','The rook takes the e-file and backs up the e5 square.'],'c8b7',
   ['d3c2','The bishop steps back so that the queen can line up in front of it later.']),
  L(brk,'Your pieces are all ready. Push the pawn.',
   ['d4d5','The break opens lines for White’s pieces.'],'c6d4',
   ['d1d4','Take the knight that jumped in.'],'e6g4',
   ['f3e5','Leave your queen where it is and hit Black’s queen and bishop.'],'g4e2',
   ['e5d7','Take the queen first.'],'f6d7',
   ['c3e2','When the swaps end, you are a piece ahead.']),
  C(build,'As White, which kind of position do you want?',['Lots of pieces on and chances to attack','Every piece swapped into a pawn ending','A locked centre with no open files'],0,'The pawn is a strength while pieces can use the space it gives. In a bare ending it is just a target.'),
  C(build,'You are Black here. What helps you?',['Keep every piece and attack the queenside at once','Block d5 and swap pieces off','Let the pawn advance to d5 freely'],1,'With fewer pieces, White cannot attack and the pawn needs more care.'),
  T(build,'Tap the square Black wants to control to stop the pawn.',['d5'],'A piece on d5 stops the break and blocks the pawn.'),
 ]);
};

const hanging=()=>{
 const w='r2q1rk1/pb1nbppp/1p2p3/8/2PP4/P2B1N2/1B2QPPP/R4RK1 w - - 0 1';
 const b='2rq1rk1/pb1nbppp/1p2p3/8/2PP4/P2B1N2/1B2QPPP/3R1RK1 b - - 0 1';
 return unit('hanging','Hanging pawns','push hanging pawns when you have them, and pressure them when you do not',[
  S(w,'c4 and d4 stand side by side with no pawns on the b or e files. They control many squares, but no pawn is protecting them.',{marks:['c4','d4']}),
  T(w,'Tap the two white hanging pawns.',['c4','d4'],'They are a pair with no friendly pawn on either side.'),
  L(w,'Put the rooks behind them, then pick your moment.',
   ['a1d1','A rook comes to the d-file, ready behind the pawns.'],'f8e8',
   ['f1e1','The other rook joins in before you push a pawn.'],'a8c8',
   ['d4d5','The push opens the long diagonal for your bishop on b2.']),
  C(w,'What makes hanging pawns strong?',['They control central squares and can advance','They can never be attacked','They protect the white king'],0,'Side by side they cover b5, c5, d5 and e5. A push at the right time opens lines.'),
  L(b,'You are Black. Aim your pieces at the pawns.',
   ['e7f6','The bishop leans on d4.'],'f1e1',
   ['f8e8','The rook comes in and supports your e-pawn.']),
  T(b,'Tap the white pawn the black rook on c8 is looking at.',['c4'],'The c-file is half-open for Black, and no white pawn can protect c4.'),
  C(b,'You are facing hanging pawns. What is your aim?',['Trade your bishop on b7 and wait','Pressure them until one has to advance','Ignore them and push your own h-pawn'],1,'Once one pawn moves, the square beside it often becomes a home for your pieces.'),
 ]);
};

const minority=()=>{
 const s='r3r1k1/pp1nqppp/2p1bn2/3p4/3P4/2NBPN2/PPQ2PPP/1R3RK1 w - - 0 1';
 const after='1rr3k1/3nqppp/2p1bn2/3p4/3P4/2NBPN2/2Q2PPP/1R3RK1 w - - 0 1';
 return unit('minority','The minority attack','use two pawns against three to leave a weakness behind',[
  S(s,'White has two queenside pawns against three. Pushing them looks odd, but the aim is to swap a pawn and leave Black’s c6 pawn weak.',{marks:['b2','a2','c6'],arrows:['b2b4','b4b5']}),
  T(s,'Tap the black pawn this plan is aimed at.',['c6'],'After b4 and b5 it must be exchanged or left behind without support.'),
  L(s,'Start the minority attack.',
   ['b2b4','The rook on b1 is already behind this pawn.'],'a7a6',
   ['a2a4','The a-pawn supports the next step.'],'g7g6',
   ['f1e1','No rush. Bring the other rook to the middle first.'],'f6h5',
   ['h2h3','A quiet move that keeps pieces off g4.'],'h5g7',
   ['b4b5','Now the pawns make contact.'],'a6b5',
   ['a4b5','Black’s c6 pawn will soon be a target.']),
  L(after,'The c6 pawn is weak. Add attackers.',
   ['c3a4','The knight heads for c5.'],'b8b1',
   ['f1b1','Take back with the rook.'],'g7g6',
   ['b1c1','The rook lines up behind the queen on the file leading to c6.'],'e7b4',
   ['a4c5','The knight arrives and blocks Black’s c-pawn.'],'d7c5',
   ['c2c5','c6 is still weak and your queen is very active.']),
  C(s,'Why does White push the side with fewer pawns?',['To make a passed pawn at once','To open the white king','To leave Black with a weak pawn'],2,'Two pawns hit three. When the dust settles, Black has a pawn that needs looking after.'),
  T(after,'Tap the weak black pawn.',['c6'],'No black pawn can protect it, and it sits on a file White can use.'),
  C(after,'What should White do now?',['Pile up on c6 with pieces','Swap rooks and offer a draw','Push the d4 pawn at once'],0,'A weak pawn that cannot safely move is a fixed target. Add attackers one at a time.'),
 ]);
};

const chain=()=>{
 const adv='rnbqkbnr/ppp2ppp/4p3/3pP3/3P4/8/PPP2PPP/RNBQKBNR b KQkq - 0 3';
 const br='r1bq1rk1/pp1nbppp/2n1p3/2ppP3/3P4/2P2N2/PP1NBPPP/R1BQ1RK1 b - - 0 1';
 return unit('chain','Pawn chains','attack a pawn chain at its base and at its head',[
  S(adv,'d4 and e5 form a chain. d4 is the base that holds e5 up. Attack the base first, and the head of the chain later.',{marks:['d4','e5'],arrows:['c7c5','f7f6']}),
  T(adv,'Tap the base of White’s chain.',['d4'],'The pawn on d4 protects e5. If d4 falls, e5 is left on its own.'),
  L(adv,'You are Black. Attack the base.',
   ['c7c5','Hit d4 straight away.'],'c2c3',
   ['b8c6','A second attacker on d4.'],'g1f3',
   ['d8b6','The queen backs up the c-pawn and looks at b2 as well.']),
  L(br,'Now strike at both ends of the chain.',
   ['c5d4','Swap first, so that White’s pawn chain is fixed on d4.'],'c3d4',
   ['f7f6','Attack the head of the chain.'],'e5f6',
   ['e7f6','The head has gone and your bishop presses on d4.']),
  C(adv,'Which black pawn move attacks the base of White’s chain?',['...h6','...c5','...a6'],1,'The c-pawn hits d4, the pawn that holds up e5.'),
  C(br,'Why is ...f6 a useful break?',['It wins a piece at once','It makes the black king completely safe','It attacks e5 and wakes up the f8 rook'],2,'The rook on f8 gets a half-open file, and White’s space in the centre shrinks.'),
  T(br,'Tap the white pawn that ...f6 attacks.',['e5'],'A pawn on f6 attacks e5, the front of the chain.'),
 ]);
};

const maroczy=()=>{
 const a='r1bq1rk1/pp2ppbp/2np1np1/8/2PNP3/2N1B3/PP2BPPP/R2Q1RK1 w - - 0 1';
 const b='2rq1rk1/pp2ppbp/2bp1np1/8/2P1P3/1PN1BP2/P2QB1PP/2R2RK1 w - - 0 1';
 return unit('maroczy','The Maroczy bind','use pawns on c4 and e4 to hold Black back',[
  S(a,'Pawns on c4 and e4 watch d5. This is the Maroczy bind: Black has little room and finds the freeing moves ...b5 and ...d5 hard.',{marks:['c4','e4','d5']}),
  T(a,'Tap the square that both white pawns control.',['d5'],'c4 and e4 both attack d5, so Black cannot easily push the d-pawn there.'),
  L(a,'With more space, avoid easy trades.',
   ['d4c2','Keep the knight. Swaps would give Black’s pieces more room.'],'f6d7',
   ['d1d2','Connect the rooks and support the bishop.'],'d7c5',
   ['f2f3','Protect e4 firmly. The bind stays.']),
  L(b,'Gain space on the queenside.',
   ['b3b4','Extend your space and take c5 away.'],'b7b6',
   ['c3b5','The knight attacks the pawns on a7 and d6.'],'d8d7',
   ['b5d4','Back to the centre, hitting the bishop.']),
  C(a,'Why should White usually avoid swapping pieces here?',['The side with less room is helped by swaps','White is a pawn down','Black’s king is stuck in the centre'],0,'Fewer pieces means Black’s remaining ones have space to move.'),
  C(a,'Which pawn break does Black most want to make?',['...h5','...d5','...a5'],1,'A safe ...d5 or ...b5 would free Black’s position. The bind is there to stop it.'),
  T(b,'Tap the two white pawns that make the bind.',['c4','e4'],'Together they control b5, d5 and f5.'),
 ]);
};

const closed=()=>{
 const w='r1bq1rk1/pppnn1bp/3p4/3Pp1p1/2P1Pp2/2N2P2/PP2BBPP/R2QNRK1 w - - 0 13';
 const b='r1bq1rk1/pppnnpbp/3p2p1/3Pp3/2P1P3/2N1B3/PP2BPPP/R2QNRK1 b - - 0 10';
 return unit('closed','Closed centres','choose the right side to attack when the centre is locked',[
  S(w,'The centre is locked. White’s pawns point to the queenside, Black’s to the kingside. Each side plays where its pawns give more room.',{marks:['d5','e4','e5','d6'],arrows:['c4c5','g5g4']}),
  L(w,'You are White. Break through on your side.',
   ['b2b4','Prepare the push to c5.'],'d7f6',
   ['c4c5','The break hits d6, the pawn that holds up e5.'],'e7g6',
   ['c5c6','Press on before Black’s attack arrives.'],'b7c6',
   ['d5c6','Lines open on the side where you are stronger.']),
  L(b,'You are Black. Your break is on the other side.',
   ['f7f5','Attack the white chain at e4.'],'f2f3',
   ['f5f4','Gain space and lock the kingside pawns.'],'e3f2',
   ['g6g5','With the centre shut, these pawns can march at the king.']),
  C(w,'Where should White look for play?',['On the kingside, near Black’s pawns','On the queenside, where the pawns point','In the centre, which is still open'],1,'White has more room on the queenside, and c5 opens a file there.'),
  C(b,'Why is it less risky for Black to push the pawns in front of the king?',['The locked centre stops White striking back there','The black king cannot be checked any more','White has no pieces left'],0,'A wing attack is usually met in the centre. When the centre cannot open, that reply is missing.'),
  T(w,'Tap the white pawn that will attack Black’s centre from c5.',['c4'],'c4 moves to c5 and hits the pawn on d6.'),
  T(w,'Tap the black pawn that is holding up e5.',['d6'],'c5 goes straight at d6. If d6 gives way, e5 is weaker.'),
 ]);
};

const space=()=>{
 const ruy='r4rk1/2qbbppp/p2p1n2/nppPp3/4P3/2P2N1P/PPB2PP1/RNBQR1K1 w - - 1 13';
 const french='r1bq1rk1/pp1nbppp/2n1p3/2ppP3/3P4/2PB1N2/PP1N1PPP/R1BQ1RK1 w - - 0 1';
 return unit('space','Use your space','regroup behind your pawns and keep your opponent short of room',[
  S(ruy,'The pawn on d5 gives White more room. White can move pieces from side to side behind it, while Black’s pieces get in each other’s way.',{marks:['d5']}),
  T(ruy,'Tap the white pawn that takes c6 and e6 away from Black’s pieces.',['d5'],'d5 covers c6 and e6, so Black’s pieces cannot use them.'),
  L(ruy,'You have room. Bring your sleeping knight to the kingside.',
   ['b2b3','First stop Black’s knight from coming to c4.'],'g7g6',
   ['b1d2','Now your own knight starts a long but safe journey.'],'f8c8',
   ['d2f1','Behind your pawns there is time to regroup. Next the knight can go to g3 or e3.']),
  C(ruy,'With more space, which approach is usually right?',['Regroup calmly and keep pieces on','Swap as many pieces as possible','Leave your pieces where they are'],0,'A cramped opponent suffers most when there are many pieces to get in each other’s way.'),
  L(french,'Your e5 pawn gives you room on the kingside. Keep it strong.',
   ['f1e1','Two black knights attack e5, so the rook adds another defender.'],'f7f6',
   ['e5f6','Swap, and your rook gets a half-open e-file.'],'d7f6',
   ['a2a3','A quiet move that takes b4 away from Black.']),
  T(french,'Tap the pawn that keeps a black knight away from f6.',['e5'],'e5 covers both d6 and f6, two squares Black’s pieces would like.'),
  C(french,'Why can White attack more easily on the kingside?',['Black has no king there','White has no pawns on that side','e5 keeps Black’s pieces from coming back to help'],2,'With f6 covered, defenders find it hard to reach the kingside.'),
 ]);
};

const cramped=()=>{
 const phil='r1bq1rk1/pppnbppp/3p1n2/4p3/2BPP3/2N2N2/PPP2PPP/R1BQR1K1 b - - 0 1';
 const kid='r1bqr1k1/pppn1pbp/3p1np1/4p3/2PPP3/2N2N2/PP2BPPP/R1BQR1K1 b - - 0 1';
 return unit('cramped','Playing with less space','free a cramped position by swapping pieces and breaking with a pawn',[
  S(phil,'Black has less room. The answer is to swap some pieces, so the rest can breathe, and to challenge the big pawns.',{marks:['d4','e4'],arrows:['e5d4']}),
  T(phil,'Tap the white pawn Black can swap off right now.',['d4'],'The e5 pawn can take on d4 and open lines.'),
  L(phil,'You are Black. Make some room.',
   ['e5d4','Challenge the centre and clear your own e-file.'],'f3d4',
   ['d7e5','The knight jumps out with a hit on the bishop.'],'c4f1',
   ['f8e8','The rook comes to the e-file, behind your pieces.'],'h2h3',
   ['e7f8','The bishop steps back out of the rook’s way. Your pieces have jobs now.']),
  C(phil,'Why does a cramped side like to trade pieces?',['It always wins material','The pieces left over get more squares','The opponent is not allowed to take back'],1,'Fewer pieces share the same small space, so each one moves more freely.'),
  L(kid,'This time the freeing move even wins a pawn.',
   ['e5d4','Open the centre while your rook faces e4.'],'f3d4',
   ['f6e4','The knight takes, because the rook backs it up.'],'c3e4',
   ['e8e4','A pair of knights has gone, you are a pawn up and your rook is active.']),
  C(kid,'Black plays ...exd4 and pawns come off. What helps Black most?',['The centre opened for the rook and bishop','Black’s king moved to the middle','White’s queen was trapped'],0,'A cramped position often holds hidden power. A pawn break lets it out.'),
  T(kid,'Tap the black rook that the pawn swap on d4 wakes up.',['e8'],'With the e5 pawn gone, the rook looks straight down the e-file.'),
 ]);
};

const pair=()=>{
 const knights='6k1/pp3ppp/4pn2/8/1n6/4B3/PP2BPPP/6K1 w - - 0 1';
 const swap='3r2k1/pp3ppp/2n1pn2/8/8/4BB2/PP3PPP/2R3K1 w - - 0 1';
 return unit('pair','The bishop pair','use two bishops to restrict knights, and know when to give one up',[
  S(knights,'Two bishops cover both colours and reach across the board. Knights need safe squares, so take those away with pawns.',{marks:['e3','e2']}),
  T(knights,'Tap White’s two bishops.',['e3','e2'],'One moves on dark squares and the other on light squares. Together they can reach any square.'),
  L(knights,'Push the knights back and give your bishops room.',
   ['a2a3','Ask the knight on b4 to leave.'],'b4c6',
   ['b2b4','The pawns gain ground and take squares from the knight.'],'a7a6',
   ['b4b5','Hit the knight again.'],'a6b5',
   ['e2b5','The bishop comes to an active diagonal.'],'g8f8',
   ['e3c5','Check. Your bishops are running the game.']),
  C(knights,'What do knights need in order to do well against bishops?',['Open diagonals','Protected squares they cannot be chased from','Pawns far from the centre'],1,'A knight is short range. Without a safe home it gets pushed around.'),
  L(swap,'Sometimes one bishop is worth swapping. Damage the pawns.',
   ['f3c6','Give up a bishop to split Black’s queenside pawns.'],'b7c6',
   ['g1f1','Bring the king in, ready for the ending.'],'c6c5',
   ['c1c5','The split pawns are targets, and you have won one.']),
  C(swap,'What did White want in return for the bishop?',['An immediate checkmate','A safer back rank','Weak black pawns'],2,'The bishop pair is one advantage. It can be traded for another, such as a lasting weakness.'),
  T('3r2k1/p4ppp/2p1pn2/8/8/4B3/PP3PPP/2R3K1 w - - 0 1','Tap Black’s two weak queenside pawns.',['a7','c6'],'Neither has a pawn beside it, so pieces must look after both.'),
 ]);
};

const opposite=()=>{
 const hold='8/8/3bk3/8/4PP2/4K3/2B5/8 b - - 0 1';
 const att='r4rk1/pp3ppp/2qb4/8/2B5/1Q4P1/PP3P1P/3RR1K1 w - - 0 1';
 return unit('opposite','Opposite-coloured bishops','hold endings with opposite bishops and attack with them in the middlegame',[
  S(hold,'The bishops live on different colours, so neither can ever challenge the other. In endings that helps the defender to block the pawns.',{marks:['d6','c2']}),
  L(hold,'You are two pawns down. Hold the draw.',
   ['e6f6','Stay in front of the pawns.'],'e4e5',
   ['d6e5','Give the bishop for one pawn.'],'f4e5',
   ['f6e5','The last pawn falls. A bishop alone cannot give mate, so it is a draw.']),
  C(hold,'Why can the side with two extra pawns struggle to win here?',['Its bishop cannot touch the defender’s squares','Bishops are worth less than pawns','The pawns can move backwards'],0,'The defender holds squares of one colour and the attacking bishop can do nothing about it.'),
  S(att,'With queens and rooks on, it is the other way round. The attacker’s bishop hits squares the defender’s bishop cannot cover.',{marks:['c4','f7'],arrows:['c4f7']}),
  T(att,'Tap the pawn White’s bishop is aiming at.',['f7'],'Black’s bishop moves on dark squares and can never guard a light square like f7 directly.'),
  L(att,'Bring a rook to join the bishop.',
   ['e1e3','The rook comes up, ready to swing across.'],'c6c7',
   ['e3f3','Now rook and bishop both point at f7.'],'a8d8',
   ['h2h4','The h-pawn starts forward, to loosen the pawns in front of Black’s king.']),
  C(att,'Who is helped by opposite bishops in this kind of position?',['Always the defender','Neither side at all','The side that is attacking'],2,'It is like having an extra piece on the squares the other bishop cannot reach.'),
 ]);
};

const prophylaxis=()=>{
 const sic='r1bq1rk1/1p2bppp/p1np1n2/4p3/4P3/1NN1B3/PPP1BPPP/R2Q1RK1 w - - 0 1';
 const ita='r1bq1rk1/ppp2ppp/2np1n2/2b1p3/2B1P3/2PP1N2/PP3PPP/RNBQ1RK1 w - - 0 1';
 return unit('prophylaxis','Stop their next idea','find your opponent’s plan and stop it before it starts',[
  S(sic,'Before choosing a move, ask what your opponent wants. Here ...b5 and ...Ng4 are both useful for Black.',{arrows:['b7b5','f6g4']}),
  T(sic,'Tap the white piece that ...Ng4 would bother.',['e3'],'From g4 the knight attacks the bishop on e3.'),
  L(sic,'Stop the knight first, then take over d5.',
   ['f2f3','This covers g4 and protects e4 too.'],'c8e6',
   ['c3d5','Now put your own knight on the key square.'],'e6d5',
   ['e4d5','You gain space and the c6 knight must move.']),
  L(ita,'Black would like to pin your knight. Deal with that and develop.',
   ['h2h3','A bishop that comes to g4 would now simply be taken.'],'a7a5',
   ['c4b3','The bishop steps back before it can be chased.'],'c5a7',
   ['a2a4','Stop the a-pawn from going further.'],'c6e7',
   ['f1e1','With Black’s ideas slowed down, carry on developing.']),
  C(ita,'What is White preventing with h3?',['...Bg4, pinning the knight','...Re8','...d5 for ever'],0,'The bishop on c8 would love to pin the knight on f3 against the queen.'),
  C(sic,'What is a good use for the move a4 here?',['To checkmate on the a-file','To discourage ...b5','To make room for the white king'],1,'With a pawn on a4, ...b5 can be met by a capture.'),
  T(ita,'Tap every black piece that could move to g4.',['c8','f6'],'The bishop and the knight can both go there. The bishop is the one that would pin your knight.'),
 ]);
};

const restrict=()=>{
 const trap='6k1/5ppp/8/n7/4B3/1P6/P4PPP/6K1 w - - 0 1';
 const push='6k1/p4ppp/1p6/n7/8/1P2B3/P4PPP/6K1 w - - 0 1';
 return unit('restrict','Restrict a piece','take squares away from a piece until it cannot help',[
  S(trap,'A knight on the edge has few squares. Take them one by one. Here it can only think about b7, c6, c4 and b3.',{marks:['b7','c6','c4','b3']}),
  T(trap,'Tap the square where your bishop takes all the knight’s exits.',['d5'],'From d5 the bishop covers b7, c6, c4 and b3.'),
  L(trap,'Trap the knight.',
   ['e4d5','Every square the knight can reach is now covered.'],'g8f8',
   ['b3b4','Attack the knight that cannot run.'],'f8e7',
   ['b4a5','You have won a piece by restricting it first.']),
  L(push,'This knight has a way out. Attack it and push it back.',
   ['e3d2','Attack it and make it choose.'],'a5c6',
   ['g1f1','The knight has been pushed back, so bring in the king.'],'f7f6',
   ['f1e2','Improve calmly and bring your king towards the middle.']),
  C(trap,'What made the trap work?',['The knight started on the edge','White had a queen','The black king was in check'],0,'A knight on the rim has at most four moves, so it is much easier to shut in.'),
  C(push,'Which pawn stops the black knight from using c4?',['The f2 pawn','The b3 pawn','The h2 pawn'],1,'A pawn on b3 attacks a4 and c4.'),
  T(push,'Tap the white piece, not a pawn, that can attack the knight in one move.',['e3'],'The bishop on e3 goes to d2 and hits a5 along the diagonal.'),
 ]);
};

const fix=()=>{
 const b='6k1/3n1pp1/7p/8/7P/4B3/5PP1/6K1 w - - 0 1';
 const r='1r4k1/1p3ppp/p7/8/P7/8/1P3PPP/1R4K1 w - - 0 1';
 return unit('fix','Fix the pawn, then attack it','stop a weak pawn from moving before you aim at it',[
  S(b,'A pawn that can still move may get away. First stop it where it is, on a square your pieces can reach. Then attack.',{marks:['h6'],arrows:['h4h5']}),
  T(b,'Tap the black pawn that h4 to h5 would hold still.',['h6'],'With a white pawn on h5, the pawn on h6 cannot move forward at all.'),
  L(b,'Fix h6 on a dark square, where your bishop can reach it.',
   ['h4h5','Now the h6 pawn cannot move forward.'],'g8h7',
   ['g2g4','Support the pawn that is doing the fixing.'],'d7f6',
   ['f2f3','Keep g4 safe. Black has to keep an eye on h6.']),
  L(r,'The same idea with rooks.',
   ['g2g3','Give your king air before the rook leaves.'],'g7g6',
   ['a4a5','Now fix b7.'],'h7h5',
   ['b1c1','Take the open file.'],'b8d8',
   ['c1c7','Your rook attacks the pawn that cannot move comfortably.']),
  C(b,'Why play h5 before attacking h6?',['It stops the pawn from escaping','It wins a pawn at once','It gives check'],0,'A target that stays still is much easier to hit than one that can step away.'),
  C(b,'Your bishop moves on dark squares. Which pawns can it attack?',['Those on light squares','Those on dark squares','Only pawns on the edge'],1,'A bishop never leaves its colour, so fix the enemy pawns on squares it can reach.'),
  T(r,'White plays a4 to a5. Tap the pawn that then cannot safely step to b6.',['b7'],'With a white pawn on a5, a pawn going to b6 can be captured.'),
 ]);
};

const exchange=()=>{
 const att='2r2rk1/pp1q1pp1/4pb1p/3p4/3P4/3B1R2/PP1Q2PP/4R1K1 w - - 0 1';
 const drg='2r2rk1/pp1bppbp/3p1np1/q7/3BP2P/2N2P2/PPPQ4/2KR1B1R b - - 0 1';
 return unit('exchange','The exchange sacrifice','give a rook for a bishop or knight when you get enough back',[
  S(att,'Giving a rook for a bishop or knight is called sacrificing the exchange. It can pay when it removes a key defender or breaks up pawns.',{marks:['f6'],arrows:['f3f6']}),
  T(att,'Tap the black piece that covers the dark squares around its king.',['f6'],'The bishop on f6 covers the dark squares around the king.'),
  L(att,'Remove the defender.',
   ['f3f6','A rook for a bishop, to open up the king.'],{r:'g7f6',say:'Black takes the rook, and the king loses its cover.'},
   ['d2h6','The queen walks into the gap.'],'f6f5',
   ['e1e3','The second rook comes to join in.'],'f7f6',
   ['e3g3','Check, up the g-file, where no pawn is in the way.'],'g8f7',
   ['g3g7','Another check that drives the king into the open.'],'f7e8',
   ['g7d7','The rook takes the queen. Even after the king takes back, you are winning.']),
  L(drg,'You are Black. The knight on c3 guards a2 and e4. Give a rook for it.',
   ['c8c3','The knight was the guard. Without it, White’s pawns are much easier to reach.'],'d2c3',
   ['a5a2','Nothing guarded a2. You have a knight and two pawns for a rook.'],'d1e1',
   ['e7e5','The pawn attacks the bishop on d4, so White has to spend a move on it.']),
  T(drg,'Tap the white knight Black is ready to give a rook for.',['c3'],'It guards a2 and e4. Once it has gone, those pawns are loose.'),
  C(drg,'What does Black get for the exchange on c3?',['An extra queen','A knight, the a2 pawn and a queen beside White’s king','A forced mate in one'],1,'After ...Rxc3 and ...Qxa2, Black has two more pawns than White and much the safer king.'),
  C(att,'When is giving up the exchange worth thinking about?',['When you get lasting damage or a strong attack','Whenever a bishop is nearby','Whenever your rook has no moves'],0,'A rook is usually worth more. You need a clear return for it.'),
 ]);
};

const comp=()=>{
 const start='rnbqkb1r/pp1ppppp/5n2/2pP4/2P5/8/PP2PPPP/RNBQKBNR b KQkq - 0 3';
 const later='r2q1rk1/3nppbp/3p1np1/2pP4/P3P3/2N2NP1/1P3PKP/R1BQ3R b - a3 0 12';
 return unit('compensation','Long-term compensation','give a pawn for open lines that press for many moves',[
  S(start,'Black can offer the b-pawn here, the Benko Gambit. The pay-off is lasting: half-open a and b files and a strong bishop on g7.',{arrows:['b7b5']}),
  L(start,'You are Black. Offer the pawn and open the queenside.',
   ['b7b5','Hit c4, one of the supports of d5.'],'c4b5',
   ['a7a6','Offer a second capture to open the a-file.'],'b5a6',
   ['g7g6','Your bishop will go to g7 and look down the long diagonal.'],'b1c3',
   ['c8a6','Your bishop takes back on a6 and is active at once.']),
  L(later,'White is a pawn up. Make the queenside lines count.',
   ['d8b6','The queen looks at b2.'],'a1a3',
   ['f8b8','The rook joins on the b-file.'],'d1c2',
   ['b6b4','Queen and rook keep White tied to the defence.']),
  T(later,'Tap the white pawn on the b-file that Black will press.',['b2'],'It is backed by nothing but pieces, so White has to guard it for a long time.'),
  C(later,'What is Black’s compensation for the pawn?',['A check that wins the queen','Half-open files and steady pressure','An extra knight'],1,'This pressure does not vanish after a move or two. That is what makes it long term.'),
  C(later,'If White gets the queens off, does Black’s pressure end?',['Yes, always','Only if Black resigns','No, the rooks and bishop still use the open lines'],2,'The files stay open for the rooks. This kind of pressure often carries on into the ending.'),
  T(later,'Tap the black bishop that works on the long diagonal.',['g7'],'Once the f6 knight moves, it looks all the way to c3.'),
 ]);
};

export default {id:'strategy',name:'Strategy',blurb:'Weak pawns, strong squares and how to judge a position.',sections:[
 {id:'strategy-reading',title:'Reading a position',level:2,units:[count(),target()]},
 {id:'strategy-weak',title:'Weak pawns',level:2,units:[iso(),doubled(),backward()]},
 {id:'strategy-strong',title:'Strong pawns',level:2,units:[passed(),protectedPasser(),majority(),sixth()]},
 {id:'strategy-squares',title:'Weak squares and outposts',level:3,units:[makeOutpost(),useOutpost(),colour()]},
 {id:'strategy-structures',title:'Pawn structures',level:3,units:[iqp(),hanging(),minority(),chain(),maroczy(),closed()]},
 {id:'strategy-space',title:'Space and bishops',level:3,units:[space(),cramped(),pair(),opposite()]},
 {id:'strategy-stop',title:'Stopping plans',level:4,units:[prophylaxis(),restrict(),fix()]},
 {id:'strategy-comp',title:'Long-term compensation',level:5,units:[exchange(),comp()]},
]};
