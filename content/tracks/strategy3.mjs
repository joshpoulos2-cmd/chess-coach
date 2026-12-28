// Strategy track, the upper rungs: pawn structures in depth. Data only.
// Every position was reached by playing a real opening forward, then checked with the engine.
const S=(fen,text,more={})=>({k:'show',fen,text,...more});
const fromWhite=(step)=>({...step,side:'w'});
// moves: [move, why] is the learner, a string or {r,say} is the reply
const L=(fen,ask,...moves)=>({k:'line',fen,ask,moves:moves.map(m=>Array.isArray(m)?{u:m[0],why:m[1]}:typeof m=='string'?{r:m}:m)});
const M=(fen,ask,best,hint,why)=>({k:'move',fen,ask,best:[best],hint,why});
const C=(fen,ask,options,answer,why)=>({k:'choice',fen,ask,options,answer,why});
const T=(fen,ask,squares,why)=>({k:'tap',fen,ask,squares,why});
const unit=(id,title,can,bites)=>({id:'structures-b-'+id,title,can,bites});

/* ---------- The isolated pawn ---------- */

const iqpBreak=()=>{
 const build='r1bqr1k1/pp2bppp/2n1pn2/8/3P4/P1NB1N2/1P3PPP/R1BQR1K1 w - - 1 12';
 const open='2r1r1k1/5ppp/Qpq1pb2/8/3P4/2N4P/PP3PP1/3RR1K1 w - - 0 21';
 const ripe='r1r1b1k1/pp2bppp/2n1pn2/q7/3P1B1P/2N2N2/PP3PP1/1BRQR1K1 w - - 1 15';
 const wait='r2qrbk1/pb3pp1/1pn1pn1p/8/3PN3/P2QBN1P/BP3PP1/2R1R1K1 w - - 4 19';
 const black='5rk1/5pp1/1qn2n1p/p2p4/1P4P1/2B4P/1P3PQ1/RB4K1 b - - 1 26';
 return unit('iqp-break','Isolated pawn: push d5','tell a winning d5 push from one that loses a pawn',[
  S(open,'The d4 pawn has no neighbour, and its dream is d5. Before pushing, count who covers d5, then ask which lines open and whose pieces stand on them.',{marks:['d4','d5'],arrows:['d4d5']}),
  T(build,'Tap every black piece and pawn that attacks d5.',['e6','f6','d8'],'The pawn on e6, the knight on f6 and the queen down the d-file. Count these before you even think about pushing.'),
  C(build,'White to move. Which move is right?',['d5','Bg5','Nd5'],1,'Black still has too many guards, so d5 just drops a pawn to exd5. Bg5 first puts pressure on one of those guards.'),
  L(open,'Black’s queen is on the line the pawn can open. Push.',
   ['d4d5','The pawn hits the queen, and the d-file and e-file are about to open.'],'e6d5',
   ['c3d5','The knight takes back and attacks the bishop on f6 and the pawn on b6.'],'g7g6',
   ['e1e8','Swap a pair of rooks first, which pulls the other black rook off the c-file.'],'c8e8',
   ['d5f6','The knight takes the bishop with check, so there is no time for tricks.'],'c6f6',
   ['b2b3','A calm move. The b2 pawn is safe, and Black’s loose pawns are the problem now.']),
  T(ripe,'If the pawn reaches d5, which two black units does it attack?',['c6','e6'],'From d5 your pawn hits the knight on c6 and the pawn on e6 at once. That double hit is why the timing is good.'),
  M(ripe,'Your pieces are all out. Find the move that uses them.','d4d5',
   'Your rooks and bishops are aimed at the middle but something of yours is in their way.',
   'd5 exd5 Bg5 and every piece works, with the b1 bishop eyeing h7. After a quiet a3, Rd8 arrives and d5 gets much harder.'),
  C(wait,'White to move. Is it time to push?',['d5','Bb1','Bxh6'],1,'After d5, Nxd5 simply takes the pawn. Bb1 first lines the bishop up with the queen towards h7, and the push can wait.'),
  L(black,'You are Black, and the isolated pawn is yours. Use it now.',
   ['d5d4','The pawn attacks the bishop on c3 and opens the d5 square.'],'c3d2',
   ['c6e5','The knight comes with an attack on the loose g4 pawn.'],'g4g5',
   ['h6g5','Take before moving anything, so White has to spend a move taking back.'],'d2g5',
   ['a5b4','Now collect the b4 pawn, and the a-file opens for your rook.']),
 ]);
};

const iqpAttack=()=>{
 const build='r1bqr1k1/pp2bppp/2n1pn2/8/3P4/P1NB1N2/1P3PPP/R1BQR1K1 w - - 1 12';
 const post='r2qr1k1/pb2bppp/1pn1pn2/1B4B1/3P4/2N2N1P/PP3PP1/R2QR1K1 w - - 2 14';
 const strike='r1b2rk1/1p2bppp/2p1pn2/3nN3/3P4/2q3B1/PQBN1PPP/R1R3K1 w - - 0 18';
 const lift='r1br1k2/1p3pp1/4pn1p/p3B3/P1qP4/R7/1P3PPP/1B1QR1K1 w - - 4 20';
 const sac='r2q1r1k/4n1pp/p3bp2/1p2R3/3P1B1P/5Q2/PP3PP1/3R2K1 w - - 0 22';
 const soon='2b2rk1/1q2bppp/r3p1n1/pN1nN1P1/P2PB3/7P/1P3P2/R1BQR1K1 w - - 3 19';
 const storm='r1bq1r1k/4nppp/p3p3/1p2R1N1/3P1B1P/2Q5/PP3PP1/3R2K1 w - - 4 20';
 return unit('iqp-attack','Isolated pawn: attack the king','build an attack on the king with an isolated queen pawn',[
  S(build,'The d4 pawn gives you e5 for a knight and room behind it. Line up queen and bishop towards h7, bring a rook over, and keep the pieces on.',{marks:['d4','e5','h7'],arrows:['f3e5','d3h7']}),
  T(build,'Tap the square near Black’s king that your d4 pawn holds for a knight.',['e5'],'The pawn on d4 guards e5. A knight there looks at f7 and g6, and no black pawn can easily push it away for now.'),
  L(build,'Set up the queen and bishop line towards h7.',
   ['d3c2','The bishop steps back so that the queen can stand in front of it.'],'a7a6',
   ['d1d3','Queen and bishop now aim at h7 together.'],'g7g6',
   ['c1h6','The pawn move left holes behind it, and your bishop moves into one.']),
  L(post,'Black has developed well. Put a knight on its best square.',
   ['f3e5','The knight sits on a square your d-pawn guards, and it attacks c6.'],'a8c8',
   ['d1a4','The queen adds a second attacker to c6, so Black has to keep watching it.']),
  M(strike,'Your knight is on e5 and your bishop points at h7. Act.','c2h7',
   'Black’s queen has wandered deep. Is there a check that makes it pay?',
   'Bxh7+ is check and it uncovers your c1 rook against Black’s queen. The knight has to take the bishop, and then Rxc3 wins the queen.'),
  L(lift,'The black king is stuck on f8. Swing a rook over.',
   ['a3g3','This is the rook lift: the rook travels along your third rank to the king.'],'c4b4',
   ['g3g7','The rook gives itself for the pawn that shelters the king.'],'f8g7',
   ['e1e3','The second rook follows, and the g-file is waiting for it.'],'g7f8',
   ['e5f6','The bishop removes the knight, the last close defender.']),
  C(soon,'White to move. Which move is right?',['Qd3','Nxf7','Bxd5'],0,'Nxf7 Rxf7 just leaves you a knight down. Qd3 puts the queen behind the bishop, so both bear on g6.'),
  M(sac,'Your rook on e5 is attacked. Find the best reply.','e5e6',
   'Before you retreat, look at what the attacked rook can take with it.',
   'Rxe6 removes the bishop that holds Black together, and d5 follows. A retreat such as Re3 lets Bd5 shut your attack down.'),
  L(storm,'Your pieces crowd the king. Finish the build up.',
   ['c3f3','The queen looks at the a8 rook and joins the pressure on f7.'],'e7d5',
   ['f3h5','Now the queen and knight both point at the king.'],'d5f6',
   ['g5f7','Check, with the knight taking the pawn next to the king.'],'h8g8',
   ['h5f3','The queen goes back to the long diagonal and attacks the rook on a8.']),
 ]);
};

const iqpStop=()=>{
 const held='r5k1/pp2rpp1/1b2b2p/3p4/3N4/P3PBP1/1P3P1P/R2R2K1 w - - 3 21';
 const early='r1bqk2r/pp2nppp/2nb4/1B1p4/8/1N3N2/PPP2PPP/R1BQ1RK1 w kq - 4 10';
 const ripe='r1bq1rk1/p2n1pp1/1p3n1p/3p4/1bB5/2N2N2/PP2QPPP/R1BR2K1 w - - 0 13';
 const black='r1bq1rk1/pp2bppp/2n1p3/3n4/3P4/2NB1N2/PP3PPP/R1BQR1K1 b - - 5 10';
 const last='2r1r1k1/5ppp/Qpq2b2/3p4/8/2N4P/PP3PP1/3RR1K1 w - - 0 22';
 return unit('iqp-stop','Against it: block and trade','block an isolated pawn, trade pieces off and then win it',[
  S(held,'The knight on d4 stands in front of Black’s pawn. No black pawn can chase it away, and the d5 pawn can no longer move. Now it is only a target.',{marks:['d4','d5']}),
  T(early,'Black’s d5 pawn is alone. Tap the square your knight wants to hold.',['d4'],'The square straight ahead of the pawn. A knight there blocks it and cannot be driven off by a pawn.'),
  L(early,'Get a knight in front of the pawn, and welcome a swap.',
   ['f1e1','Develop first, on the file that will open.'],'e8g8',
   ['b5d3','The bishop steps back and makes room for the knight.'],'c6b4',
   ['b3d4','The knight settles in front of the pawn.'],'b4d3',
   ['d1d3','A knight and a bishop have gone, and the pawn has less help.']),
  M(ripe,'White to move. Black’s lone pawn has lost its cover. Act.','c3d5',
   'Count what attacks the lone pawn and what defends it. Think about which of your pieces should go in first.',
   'Your knight, bishop and rook hit d5, and Black has too few guards. Taking with the knight keeps the bishop for the recapture.'),
  C(black,'You are Black, facing the pawn. Which move is right?',['Bf6','Nxc3','Nxd4'],0,'Keep the blocker on d5. After Nxc3 bxc3, a pawn joins d4, so it is isolated no more. Nxd4 Nxd4 gives a knight for a pawn.'),
  L(held,'The pawn is blocked. Now take it.',
   ['f3d5','If the e6 bishop takes back, your knight jumps to f5 and wins material.'],'e6g4',
   ['d1d2','The rook steps out of the attack and stays on the file.'],'a8d8',
   ['d5g2','The bishop goes home a pawn up, and the knight still sits on d4.']),
  M(last,'White to move. Cash in on the loose pawn.','c3d5',
   'Black’s d5 pawn has nothing but the queen. Look for the capture that also attacks something else.',
   'Nxd5 wins the pawn and hits the bishop on f6 and the pawn on b6. After Rxe8+ Rxe8 first, Nxd5 runs into Bxb2.'),
  T(black,'You are Black. Tap your piece that is blocking White’s pawn.',['d5'],'The knight on d5 is the blocker. Keep it, or replace it with another piece that can hold the same square.'),
 ]);
};

/* ---------- The exchange structure ---------- */

const minority=()=>{
 const start='r1bqrnk1/pp2bppp/2p2n2/3p2B1/3P4/2NBPN2/PPQ2PPP/1R3RK1 b - - 10 11';
 const hit='r1b1r1k1/1p2qppp/p1p3n1/1P1p4/P2Pn3/2NBPN2/2Q2PPP/1R3RK1 b - - 0 15';
 const recap='r1bqr1k1/pp1nBpp1/2p4p/3p4/3Pn3/2NBP3/PPQ1NPPP/R4RK1 b - - 0 12';
 const kside='r1b1r1k1/1p2qppp/2p3n1/1P1p4/3Pn3/2NBPN2/2Q2PPP/1R3RK1 b - - 0 16';
 const sixth='1r2rnk1/p4p2/1Ppq1npp/3p4/3P4/2NRP2P/1PQ2PP1/R4BK1 b - - 0 25';
 return unit('minority','Meet the minority attack','answer White’s queenside pawn advance in the exchange structure',[
  S(start,'White plans b4 and b5 to leave you a weak pawn. Do not sit and watch. Bring a knight to e4, trade a piece or two, and look towards the king.',{marks:['b2','c6','e4'],arrows:['b2b4','f6e4']}),
  T(start,'Tap the black pawn that White’s b-pawn is heading for.',['c6'],'After b4 and b5 the b-pawn bites on c6. That pawn, or the one that replaces it, is what White wants to attack.'),
  L(start,'You are Black. Meet the plan with active pieces.',
   ['f8g6','The knight leaves its quiet square and looks at the kingside.'],'b2b4',
   ['a7a6','Now a b5 push can be met by taking it.'],'a2a4',
   ['f6e4','The knight jumps into the middle and offers a trade.'],'g5e7',
   ['d8e7','Take with the queen, so the rook stays behind your knight.'],'b4b5',
   ['e4c3','Swap off the knight that was hitting d5 and supporting b5.']),
  C(hit,'White has played b5. How should Black answer?',['axb5','cxb5','c5'],0,'axb5 keeps your centre pawns together. After cxb5 or c5, Nxd5 wins a pawn and hits your queen.'),
  M(recap,'White has just taken on e7. Which recapture?','d8e7',
   'Take the bishop back, but first see what your knight in the middle relies on.',
   'Qxe7 keeps the rook on e8 behind the knight. After Rxe7, Nxe4 wins a pawn when you take back.'),
  L(kside,'The pawns have met. Turn to the kingside.',
   ['e4c3','Trade first, so that your bishop and queen have room.'],'c2c3',
   ['c8g4','The bishop comes out and leans on the f3 knight.'],'f3d2',
   ['e7g5','The queen crosses to the side where White has few pieces.'],'f1c1',
   ['g4h3','This threatens mate on g2, so White has to weaken the kingside.']),
  M(sixth,'White’s pawn has reached b6. Deal with it.','a7b6',
   'Take the pawn in the way that leaves your c6 pawn still protected.',
   'axb6 keeps your queenside pawns together and your pieces working. Rxb6 drops a pawn to Rxa7.'),
 ]);
};

const centreE4=()=>{
 const go='r1bqr1k1/pp2bppp/2p2nn1/3p2B1/3P4/2NBPP2/PPQ1N1PP/R4RK1 w - - 1 12';
 const hang='r1bqrnk1/pp2bppp/2p5/3p2Bn/3P4/P1NBP3/1PQ1NPPP/R4RK1 w - - 1 12';
 const big='r2q2k1/1p1r1pnp/2p1b1pn/p2p4/P2P4/2N1PPN1/1P1Q2PP/1B1RR1K1 w - - 1 22';
 const five='r2qr1k1/3bbppp/2p3n1/1p1p3n/p2PP3/2NB1P1P/PPQ1NBP1/2R2R1K w - - 1 18';
 const hold='r3rqk1/pp4pp/2p3p1/3p4/3PP1b1/P1N5/1P1Q1PPP/3RR1K1 w - - 1 19';
 const again='r3rk2/1b1nqpp1/2p2n1p/p2p1B2/Np1P4/4PP2/PPQ1N1PP/4RR1K w - - 4 19';
 return unit('e4','The other plan: play e4','prepare the central e4 advance and know when it is ready',[
  S(go,'Instead of attacking on the queenside, White has built up for e4: the f3 pawn supports it and the knights and bishops stand ready. Now count.',{marks:['e4','f3'],arrows:['e3e4']}),
  T(go,'Tap the black knight and pawn that guard e4.',['d5','f6'],'The d5 pawn and the f6 knight. You need enough on e4 to meet both, and your f3 pawn helps.'),
  L(go,'Everything is ready. Take the centre.',
   ['e3e4','The pawn advances with the knight, bishop, queen and f3 pawn behind it.'],'d5e4',
   ['f3e4','Take back with the f-pawn, keeping two pawns side by side.'],'c8e6',
   ['g5f6','Remove the knight that could have held up the next step.'],'e7f6',
   ['e4e5','The pawn gains space and hits the bishop on f6.']),
  C(hang,'White to move. Is e4 ready?',['e4','Bxe7','Ng3'],1,'The bishop on g5 is only held by the e3 pawn, so e4 loses it to Bxg5. Swap on e7 first.'),
  M(big,'White to move. Black’s knights look clumsy. Act in the centre.','e3e4',
   'Which pawn advance uses the support you have built, while Black’s pieces are tangled at the side?',
   'e4 opens lines against the loose knight on h6. A slow move like Nge2 lets Black untangle with Qg5.'),
  C(hold,'Your e-pawn is already on e4. What now?',['f3','e5','b4'],0,'f3 keeps the centre and chases the bishop. Both e5 and b4 leave your rook on d1 to be taken by Bxd1.'),
  M(again,'White to move. Black’s queen and knights crowd the e-file.','e3e4',
   'Your rooks stand behind a pawn that is ready to move. What is hit once lines open?',
   'e4 opens the e-file with Black’s queen on it. Ng3 first gives Black time for g6, hitting your bishop.'),
  L(five,'The centre pawns are side by side. Drive on.',
   ['e4e5','The advance locks in the knights and takes space around the king.'],'e7g5',
   ['c1e1','The rook lines up behind the e-pawn so that it cannot be won.']),
 ]);
};

/* ---------- Solid centres: Slav and Caro ---------- */

const free=()=>{
 const meran='r1bq1rk1/p2n1ppp/2pbpn2/1p6/3P4/2NBPN2/PPQ2PPP/R1B2RK1 b - - 1 10';
 const ready='r2q1rk1/pb1n1ppp/2pbpn2/1p6/3PP3/2NB1N2/PPQ2PPP/R1B2RK1 b - - 0 11';
 const pin='r2qkb1r/pp3ppp/2p1pn2/8/2BP2b1/2P2N2/PP2QPPP/R1B2RK1 b kq - 0 10';
 const now='r2q1rk1/pp1n1ppp/2p1pn2/8/Pb1PP3/2NB1Q1P/1P3PP1/R1B2RK1 b - - 0 13';
 const caro='r2q1rk1/pp2bpp1/2p1pn1p/4N2P/3P4/3Q4/PPPB1PP1/2KR3R b - - 1 15';
 const late='r4rk1/ppq1bpp1/4pn1p/7P/3p2P1/3Q1N1R/PPPB1P2/1K4R1 b - - 2 19';
 return unit('free','Free yourself with c5 or e5','choose the pawn break that frees a solid Slav or Caro position',[
  S(meran,'Your c6 and e6 pawns are solid, but your pieces need room. Two breaks give it: c5 and e5. Get the pieces ready before you play either one.',{marks:['c5','e5'],arrows:['c6c5','e6e5']}),
  T(meran,'Tap the white pawn that both of your breaks are aimed at.',['d4'],'The pawn on d4 holds White’s space. A black pawn that reaches c5 or e5 attacks it.'),
  C(meran,'Black to move. Which move is right?',['Bb7','e5','c5'],0,'Neither break is ready: e5 and c5 both run into Ne4 before you are ready. Bb7 finishes developing first.'),
  L(ready,'Your bishop is on b7 now. Break.',
   ['e6e5','The pawn hits d4 and opens the way for your pieces.'],'f3e5',
   ['d7e5','Take back with the knight and keep pressing on the middle.'],'d4e5',
   ['d6e5','The bishop takes the pawn, and your cramped position has gone.']),
  C(pin,'Black to move, king still in the middle. What now?',['Bd6','c5','e5'],0,'Develop with Bd6 and castle first. Here c5 is met by d5, and e5 loses to Bxf7+ followed by Nxe5+.'),
  M(now,'White has two big central pawns. Free your game.','e6e5',
   'Which of your two breaks can be played at once, with your knights ready to recapture?',
   'e5 hits d4 while your bishop and knights stand ready. A quiet move such as a5 lets White play e5 and squeeze you.'),
  L(caro,'You are Black against a White knight on e5. Strike.',
   ['c6c5','This break attacks d4, the pawn that holds up the knight.'],'g2g4',
   ['d8d4','Take on d4 and offer to swap queens, which ends the attack.'],'d3d4',
   ['c5d4','You take back, and your d-pawn takes space in White’s half.']),
  L(late,'Queens are still on and your pawn stands on d4. Act.',
   ['e6e5','The pawn backs up d4 and threatens to step on and fork two pieces.'],'g4g5',
   ['e5e4','Now it forks the queen and the knight.'],'d3b3',
   ['h6g5','Take the pawn that came to open lines at your king.']),
 ]);
};

const tied=()=>{
 const why='r2qkb1r/pp3ppp/2p1pn2/8/2BP2b1/2P2N2/PP2QPPP/R1B2RK1 b kq - 0 10';
 const clamp='r2qr1k1/pp1n1ppp/2p1pnb1/8/Pb1PP3/2NB1N2/1P2QPPP/R1B2RK1 w - - 3 12';
 const calm='r4rk1/pp2bpp1/2p1pn1p/3q3P/3P1B2/5N2/PPP1QPP1/1K1R3R w - - 3 17';
 const early='r2qkb1r/pp3ppp/4pn2/2p5/2BP2b1/2P2N2/PP2QPPP/R1B2RK1 w kq - 0 11';
 const rash='r1bq1rk1/p2n1ppp/2pb1n2/1p2p3/3P4/2NBPN2/PPQ2PPP/R1B2RK1 w - - 0 11';
 const trade='r2q1rk1/pp2bpp1/4pn1p/2p4P/3P1B2/5N2/PPP1QPP1/1K1R3R w - - 0 17';
 return unit('tied','Keep them tied up','stop Black’s freeing breaks, or punish one played too soon',[
  fromWhite(S(why,'You are White with more room. Black longs for c5 or e5. Watch both. Meet a break at once, because it only works when their pieces are ready.',{marks:['c5','e5']})),
  T(why,'Tap the two squares Black’s freeing pawn moves would go to.',['c5','e5'],'The c6 pawn wants c5 and the e6 pawn wants e5. Each would hit your d4 pawn.'),
  L(calm,'Black’s queen is active. Stay in control of the middle.',
   ['f3e5','The knight takes a strong square and watches c6 and f7.'],'d5e4',
   ['e2e4','Swap the queen that was giving Black activity.'],'f6e4',
   ['f4e3','The bishop holds d4, so c5 is still not easy.']),
  C(early,'Black has played c5 before castling. How do you punish it?',['d5','h3','Bf4'],0,'d5 blows the middle open while Black’s king is still on e8. h3 allows Bxf3 and Bf4 allows Bd6, and Black is fine.'),
  M(rash,'Black has broken with e5 while undeveloped. Reply.','c3e4',
   'Black’s c8 bishop and a8 rook are still asleep. Find the piece move that hits the loose bishop.',
   'Ne4 attacks d6 and f6 before Black is developed, so Black has to give up the d6 bishop. The break has turned against them.'),
  L(clamp,'Black is ready for a break. Take the space first.',
   ['e4e5','The pawn pushes on, gaining room and hitting the f6 knight.'],'g6d3',
   ['e2d3','Take back with the queen, which looks at h7.'],'f6d5',
   ['c3d5','Swapping here is fine, because Black is left without an easy pawn break.']),
  L(trade,'Black has played c5 at a good moment. Answer it well.',
   ['d4c5','Take, and make Black spend time winning the pawn back.'],'d8a5',
   ['f4d6','The bishop holds the extra pawn and offers a swap.'],'e7d6',
   ['c5d6','The pawn lands deep in Black’s half and gets in the way.']),
 ]);
};

/* ---------- Pawn chains ---------- */

const base=()=>{
 const set='r1bqkb1r/pp1n1ppp/2n1p3/3pP3/3P4/3B4/PP1NNPPP/R1BQK2R b KQkq - 0 8';
 const first='rnbqkb1r/pppn1ppp/4p3/3pP3/3P4/3B4/PPPN1PPP/R1BQK1NR b KQkq - 2 5';
 const head='2r1kb1r/pp1bn1p1/1qn1pp1p/3pP3/3P2PP/5N2/PPN1BP2/R1BQ1RK1 b k - 2 14';
 const soon='r2qkb1r/pp1b1ppp/4p3/3pPn2/1n1P4/5N2/PPNBBPPP/R2QK2R b KQkq - 4 10';
 const swap='r3kbnr/1p1b2pp/1qn1pp2/pBppP3/P2P3P/2P2N2/1P3PP1/RNBQK2R b KQkq - 1 9';
 const other='r1bq1rk1/ppp1n1bp/3p1n2/3Pp1p1/2P1Pp2/2NN1P2/PP1BB1PP/2RQ1RK1 w - - 0 14';
 return unit('base','Hit the base, then the head','attack a pawn chain at its back and then at its front',[
  S(set,'White’s pawns d4 and e5 form a chain. d4 is the base and e5 the head. You hit the base with c5 already; now f6 goes for the head.',{marks:['d4','e5'],arrows:['f7f6']}),
  T(set,'Tap the white pawn at the base of this chain.',['d4'],'d4 holds up e5. When no other pawn can support d4, the whole chain is in doubt.'),
  L(first,'You are Black. Break the chain in the right order.',
   ['c7c5','Strike at the base first.'],'c2c3',
   ['b8c6','A second attacker on d4.'],'g1e2',
   ['c5d4','Trade so the base is fixed on d4.'],'c3d4',
   ['f7f6','Now hit the head of the chain.'],'e5f6',
   ['d7f6','The head is gone and your pieces have room.']),
  M(head,'White is pushing on the kingside. Act on the chain.','f6e5',
   'White’s head pawn is under your nose. What does taking it open for your pieces?',
   'fxe5 removes the head, leaves e5 weak and opens the f-file for castling. A quiet move like Qc7 lets White play exf6 first.'),
  C(soon,'Black to move. Which move is right?',['Qb6','f6','g5'],0,'Qb6 defends your b4 knight and presses on d4. After f6 or g5, Nxb4 Bxb4 Bxb4 wins a piece for White.'),
  C(swap,'You have pressed on d4 for a while. What now?',['cxd4','g5','f5'],0,'cxd4 fixes a white pawn on d4 to attack. g5 drops a pawn to hxg5, and f5 lets White hit your centre with c4.'),
  L(other,'Now you are White, and Black’s chain points the other way.',
   ['c4c5','Black’s base is d6. Your c-pawn goes straight at it.'],'e7g6',
   ['c5d6','Take on the base, so that it has to move.'],'c7d6',
   ['c3b5','The knight attacks d6, the pawn that holds up e5.']),
  T(other,'You are White. Tap the black pawn at the base of Black’s chain.',['d6'],'The chain runs d6, e5, f4. The d6 pawn is at the back, and c5 attacks it.'),
 ]);
};

const closedRace=()=>{
 const start='r1bq1rk1/pppnnpbp/3p2p1/3Pp3/2P1P3/2N5/PP2BPPP/R1BQNRK1 w - - 3 10';
 const run='r1bq1rk1/ppp1npbp/3p1np1/3Pp3/2P1P3/2N5/PP2BPPP/R1BQNRK1 b - - 2 9';
 const brace='r1bq1rk1/ppp1n1bp/3p1np1/3Ppp2/2P1P3/2NN4/PP1BBPPP/R2Q1RK1 w - - 2 12';
 const wall='r3qrk1/2pb2bn/1p1p3p/p1nPppp1/2P1P3/1PN2P2/P1BN1BPP/R2Q1R1K b - - 1 18';
 return unit('closedrace','Closed centre: race on both wings','play on your own wing when the centre is locked',[
  S(start,'The centre is locked. White’s pawns point to the queenside, so White plays c5. Black’s point at White’s king, so Black plays f5.',{marks:['c5','f5'],arrows:['c4c5','f7f5']}),
  T(start,'Tap the black pawn that White’s c5 break is aimed at.',['d6'],'c5 attacks d6, the back of Black’s chain. When that falls, the queenside is White’s.'),
  L(run,'You are Black. Start your race at the king.',
   ['f6d7','The knight steps out of the way of the f-pawn.'],'c1e3',
   ['f7f5','Black’s pawns point at the kingside, so this is the break.'],'f2f3',
   ['f5f4','Gain space and take g3 and e3 from White.'],'e3f2',
   ['g6g5','The pawns roll on, and the attack on White’s king has begun.']),
  C(start,'White to move. Which move is right?',['f3','c5','Bh6'],0,'f3 holds e4 so you can prepare the queenside. c5 drops a pawn to dxc5, and Bh6 loses the bishop to Bxh6.'),
  L(start,'You are White. Build first, then advance.',
   ['f2f3','Make e4 solid before Black can hit it with the f-pawn.'],'f7f5',
   ['c1e3','The bishop helps to prepare c5.'],'g8h8',
   ['b2b4','The queenside advance gets going, gaining space.']),
  M(brace,'Black has just played f5. White to move.','f2f3',
   'Before you start on the queenside, which quiet pawn move holds your centre firm?',
   'f3 holds e4, so the centre stays shut and you can play on the queenside. A move like Ne1 drops the e-pawn to Nxe4.'),
  T(wall,'You are Black. Tap the pawn that leads your kingside advance.',['g5'],'The g5 pawn can go on to g4 and open a file against White’s king.'),
 ]);
};

const lock=()=>{
 const kid='r1bq1rk1/ppp2pbp/2np1np1/4p3/2PPP3/2N2N2/PP2BPPP/R1BQ1RK1 w - - 2 8';
 const keep='r4rk1/2qbbppp/2np1n2/1p2p3/p2PP3/4BN1P/PPBN1PP1/R2QR1K1 w - - 2 17';
 const strike='r2q1rk1/1b3ppp/4pn2/ppb5/4P3/3B1N2/PPQ2PPP/R1B2RK1 w - - 1 16';
 const shut='2r2rk1/2qbbppp/p1np1n2/1p2p3/3PP3/4NN1P/PPB2PP1/R1BQR1K1 w - - 3 16';
 const loose='rnbqr1k1/pp3pbp/2pp1np1/8/2PNP3/2N2P2/PP2B1PP/R1BQ1RK1 w - - 0 10';
 return unit('lock','When to lock the centre','decide whether pushing past helps your attack or theirs',[
  S(kid,'White can push d5 and lock the centre. That is good here, because White’s queenside plan is ready and simple. A locked pawn never goes back.',{marks:['d5'],arrows:['d4d5']}),
  T(kid,'Tap the two black pawns that would hold a locked centre.',['d6','e5'],'With d5 played, e4 and d5 face e5 and d6. Nothing in the middle can move.'),
  L(kid,'You are White. Close the centre and go to work on your wing.',
   ['d4d5','The centre is locked, and Black’s knight has to move.'],'c6e7',
   ['a1b1','The rook gets ready to support the b-pawn.'],'f6e8',
   ['b2b4','The queenside advance starts before Black’s f-pawn gets far.']),
  T(keep,'Imagine White pushes d5. Tap the square where the c6 knight would jump to hit your bishop.',['b4'],'After d5 the knight has b4, where it attacks c2 and gets in your way. Look for jumps like this before you lock.'),
  C(keep,'White to move. Should you lock the centre?',['Rc1','d5','g4'],0,'Keep the tension. After d5, Nb4 gets in your way and your choices are gone. Develop with Rc1.'),
  M(strike,'White to move. Your pieces look at Black’s king.','e4e5',
   'A pawn move in the centre can drive the defender away. What opens for your bishop?',
   'e5 pushes the knight from f6 and frees your bishop towards h7. A quiet h3 gives Black time to reorganise with Rc8.'),
  L(shut,'Black’s pieces are lined up against your centre. Close it.',
   ['d4d5','Now it gains time, because the knight must move.'],'c6b4',
   ['c2b1','Keep the bishop for the kingside.'],'a6a5',
   ['a2a3','Push the knight back before it settles.'],'b4a6',
   ['b2b4','Stop Black getting a knight to c5.']),
  C(loose,'White to move. Should you push the e-pawn?',['Kh1','e5','g4'],0,'e5 only throws the pawn away: dxe5 takes it and opens lines for Black. Tuck the king into the corner first.'),
 ]);
};

/* ---------- Hanging pawns ---------- */

const hangPush=()=>{
 const build='r2qrbk1/pb1n1ppp/5n2/2pp4/8/1PNBPN2/PB2QPPP/3RR1K1 b - - 1 14';
 const ripe='r4bk1/pb3ppp/2q5/2ppr3/4n3/1P2P2B/PBQ1NPPP/3R1RK1 b - - 3 19';
 const wait='r2qrbk1/pb1n1ppp/B4n2/2pp4/8/1PN1PN2/PB2QPPP/3R1RK1 b - - 1 14';
 const trade='r2qrbk1/pb1n1ppp/5n2/2pp4/N7/1P1BPN2/PB2QPPP/3R1RK1 b - - 1 14';
 return unit('hang-push','Hanging pawns: time the push','judge when the d-pawn advance in a hanging pair is ready',[
  S(build,'Black’s c5 and d5 pawns hang side by side. They are targets while they stand still, but with a rook on e8 and two bishops behind them, d4 is ready.',{marks:['c5','d5'],arrows:['d5d4']}),
  T(build,'Tap the two black hanging pawns.',['c5','d5'],'No black pawn stands on the b-file or the e-file, so these two can only be helped by pieces.'),
  L(build,'You are Black. Push, then follow up at the king.',
   ['d5d4','The pawn gains space and opens the b7 bishop’s diagonal.'],'c3b1',
   ['f6h5','The knight heads for the kingside, where White has few defenders.'],'e2f1',
   ['b7f3','Take the knight that guards the king, so the pawn shelter must break.'],'g2f3',
   ['d8h4','The queen moves in on the damaged side.']),
  M(ripe,'Black to move. Your pieces are very active.','d5d4',
   'Count what would open if one of the hanging pawns stepped forward. Your queen wants the long diagonal.',
   'd4 prepares Ng5, uncovering queen and bishop towards g2, with Nxh3+ and Qg2 mate to follow. White must give up a piece.'),
  C(wait,'Black to move. Is it time to push?',['Bc6','d4','c4'],0,'Bc6 keeps a bishop and leaves both pawns flexible. After d4 or c4, Bxb7 comes first and White wins material.'),
  L(trade,'The knight on a4 is away on the side. Strike in the middle.',
   ['d5d4','The pawn advances while White’s knight cannot help.'],'d3a6',
   ['b7a6','Trade off the bishop and keep your queen active.'],'e2a6',
   ['d4e3','Trade, so that White is left with a weak e-pawn in front of your rook.'],'f2e3',
   ['d8c7','The queen steps to a safe square and keeps an eye on h2.']),
  T(ripe,'Tap the white pawn that the advance d4 would attack.',['e3'],'From d4 your pawn hits e3. If White takes, your c5 pawn or your pieces take back with open lines.'),
 ]);
};

const hangHit=()=>{
 const aim='r2qrbk1/pb1n1ppp/5n2/2pp4/8/1PNBPN2/PB2QPPP/3R1RK1 w - - 0 14';
 const c4='r2qrbk1/pb1n1ppp/5n2/3p4/2p5/1PNBPN2/PBQ2PPP/3R1RK1 w - - 0 15';
 const d4='r3rbk1/pbqn1ppp/5n2/2p5/3p4/1PNBPN1P/PBQ2PP1/3R1RK1 w - - 0 16';
 const open='rn3rk1/p4pp1/3qb2p/2p5/Q2p4/4PN1P/PP2BPP1/2R1K2R w K - 0 16';
 return unit('hang-hit','Hanging pawns: make one move','provoke a hanging pawn forward and then use the hole',[
  S(aim,'Black has pawns on c5 and d5 and no pawn beside them. Aim at both. When one of them steps forward, sit in front of it and use the square it left.',{marks:['c5','d5']}),
  T(aim,'Tap the white rook, and the piece that stands in its way to d5.',['d1','d3'],'The d3 bishop blocks the rook. When it moves, the rook joins the c3 knight against d5.'),
  L(aim,'Remove a defender of d5, then line up.',
   ['d3a6','The bishop offers to swap the one that guards d5.'],'d8b6',
   ['a6b7','Trade it, so that d5 loses a defender.'],'b6b7',
   ['e2c2','The queen leaves the rook’s file and gets ready to build up against the two pawns.']),
  M(c4,'Black has just pushed c4. Answer it.','b3c4',
   'A hanging pawn has moved. What happens to the other one if you take first?',
   'After bxc4 dxc4 Bxc4 the pawn is gone and Black has nothing to show. A retreat like Be2 lets cxb3 end your pressure.'),
  C(aim,'White to move. Which move is right?',['Qc2','e4','Ne5'],0,'Keep improving while the pawns stand still. e4 allows dxe4, forking knight and bishop, and Ne5 drops to Rxe5.'),
  L(d4,'Black has pushed d4. Use the squares that leaves before you take.',
   ['c3b5','The knight hits the queen. Taking at once, exd4 Bxf3, would break up your king.'],'c7b6',
   ['f3g5','The second knight comes forward and looks at h7.'],'g7g6',
   ['e3d4','Now take the pawn, with your knights active.']),
  L(open,'Black has pushed d4 while your king is still in the middle.',
   ['e3d4','Take, and the pawns that stood together are split.'],'c5c4',
   ['e1g1','Bring the king to safety before anything else.'],'b8d7',
   ['f1d1','The rook backs up the d-pawn, which is now your asset.']),
 ]);
};

/* ---------- Sicilian centres ---------- */

const d5=()=>{
 const dragon='r1bq1rk1/pp2ppbp/2np1np1/8/3NP3/2N1BP2/PPPQ2PP/2KR1B1R b - - 4 9';
 const early='r1b2rk1/2q1bppp/ppnppn2/8/P2NPPP1/2N1BB2/1PP4P/R2Q1RK1 b - - 1 12';
 const calm='r2q1rk1/1p2bppp/2npbn2/p7/4PB2/PNN5/1PP1B1PP/R2Q1R1K b - - 0 12';
 const not='r1b2rk1/1pq1bppp/p2ppn2/n7/P2NPP2/2N1B3/1PP1B1PP/R3QRK1 b - - 4 12';
 const tactic='2rqrbk1/1p1b1pp1/P2p1n1p/8/P1BQPP2/2N4P/1BP3P1/R4RK1 b - - 0 19';
 return unit('d5','Sicilian: play d5 in time','free your game with d5 once enough pieces cover it',[
  S(dragon,'Black dreams of d6 to d5. It frees the pieces and hits e4. It needs enough support: count your pieces on d5 against White’s before you go.',{marks:['d5'],arrows:['d6d5']}),
  T(dragon,'Tap the white knight and pawn that guard d5.',['c3','e4'],'The e4 pawn and the c3 knight. Black has the f6 knight and the d8 queen, with help after the swaps.'),
  L(dragon,'You are Black. The king is castled long. Strike now.',
   ['d6d5','The break opens the centre while White’s king is near the middle.'],'e4d5',
   ['f6d5','The knight takes back and attacks the bishop on e3.'],'d4c6',
   ['b7c6','Take back towards the middle and open the b-file.'],'e3d4',
   ['g7d4','Trade off White’s good defender.'],'d2d4',
   ['d8b6','The queen offers a swap and hits b2.']),
  C(early,'Black to move. Is d5 ready?',['Nxd4','d5','Nd5'],0,'d5 runs into Nxc6 and then exd5, and White is well ahead. Swap on d4 first and take some attackers off.'),
  T(calm,'Before d5, tap the three black pieces that will back it up.',['f6','e6','d8'],'The knight, the bishop and, once the pawn moves, the queen. That is enough support against White’s guards.'),
  L(calm,'Black has the pieces for it here. Break and follow up.',
   ['d6d5','The pawn advances with the knight, queen and bishop behind it.'],'e4e5',
   ['f6e4','The knight jumps to the middle.'],'c3e4',
   ['d5e4','Take back with the pawn, which now cramps White.'],'b3d2',
   ['e7g5','Offer to swap the bishop that defends the e5 pawn.']),
  C(not,'Black to move. Which move is right?',['Nc4','d5','Nd5'],0,'White covers d5 too well: after d5, e5 drives your f6 knight back and starts an attack. Nc4 brings the other knight in.'),
  M(tactic,'Black to move. White’s queen stands on the d-file.','d6d5',
   'The break can gain time on a big piece. Look at what stands opposite your d-pawn and your f8 bishop.',
   'd5 Nxd5 Bc5 pins White’s queen to the king, so it goes for the bishop. A slow move like Qc7 allows Nd5.'),
 ]);
};

const hole=()=>{
 const sv='r1bqk2r/4bppp/p1np1n2/1p1Np1B1/4P3/N7/PPP2PPP/R2QKB1R w KQkq - 2 10';
 const nj='rn1q1rk1/1p2bppp/p2pbn2/4p1B1/4P3/1NN5/PPP1BPPP/R2Q1RK1 w - - 6 10';
 const rash='r2q1rk1/1p1nbppp/p2pbn2/4p1B1/4P3/1NN5/PPPQBPPP/2KR3R w - - 8 11';
 const sit='r2q1rk1/3nbppp/p2pbn2/4p3/Pp2P3/1NN1B3/1PPQBPPP/R2R2K1 w - - 0 13';
 const win='r2r2kb/1p3p1p/p2pbnpB/q3p3/2P1P3/2NB4/PPnQ1PPP/3R1K1R w - - 0 17';
 return unit('hole','Sicilian: the hole on d5','remove the guards of d5 and then occupy it with a knight',[
  S(nj,'Black’s pawn went to e5 and the c-pawn is gone. No black pawn guards d5 now. It is a hole, and White’s job is to own it.',{marks:['d5','e5'],arrows:['c3d5']}),
  T(nj,'Tap the black knight and bishop that guard d5.',['e6','f6'],'The bishop on e6 and the knight on f6. Trade them off and the hole is yours.'),
  L(nj,'Remove a guard first, then keep the pressure.',
   ['g5f6','The knight that guarded d5 goes.'],'e7f6',
   ['a2a4','Stop b5, which would drive your c3 knight away.'],'f6g5',
   ['a4a5','Fix the queenside and keep b6 under control.']),
  C(rash,'White to move. Should a knight jump to d5 now?',['f4','Nd5','Nc5'],0,'f4 hits e5 first and prepares. Jumping now loses a piece: Nd5 meets Nxd5, and Nc5 meets Nxc5.'),
  M(sit,'Your c3 knight is attacked by a pawn. Where does it go?','c3d5',
   'The attacked knight has one square that keeps the initiative. Which square can no pawn challenge?',
   'Nd5 uses the hole. After Bxd5 exd5, your pawn gains space. A retreat like Nb1 drops a pawn to Nxe4.'),
  L(sv,'You are White in a Sveshnikov. Your knight already sits on d5.',
   ['g5f6','Take the knight that could challenge d5.'],'e7f6',
   ['c2c3','Guard d4 and b4, so that Black cannot chase your pieces.'],'a8b8',
   ['a3c2','The other knight heads for e3, ready to support its partner.']),
  M(win,'White to move. The d5 square is yours for the taking.','c3d5',
   'The knight can use d5 and hit something on the way. Look at Black’s queen.',
   'Nd5 uncovers your queen against Black’s and hits f6. Black cannot swap queens, as Ne7 would be mate, so Qxa5 follows.'),
 ]);
};

/* ---------- Coiled positions ---------- */

const hedgehog=()=>{
 const set='r4rk1/1bqnbppp/pp1ppn2/8/2PQP3/1PN2NP1/PB3PBP/R2R2K1 w - - 3 13';
 const wait='r3k2r/1bqnbppp/pp1ppn2/8/2PQP3/1PN2NP1/PB3PBP/R2R2K1 b kq - 2 12';
 const soon='r3k2r/1bqnbppp/pp1ppn2/8/2PQP3/1PN3P1/P4PBP/R1BRN1K1 b kq - 2 12';
 const go='br1r2k1/2q1bpp1/pp1pp1n1/7p/2P1P2P/1PN1BPP1/P1RRQ1B1/6K1 b - - 8 27';
 const meet='1qr1rbk1/1b1n1ppp/p2ppn2/1p6/2PNP3/1PN1Q1PP/PB3PB1/2RR2K1 w - - 0 18';
 return unit('hedgehog','The Hedgehog: wait, then spring','hold a low setup and break with b5 or d5 when it is ready',[
  S(set,'Black has pawns on a6, b6, d6 and e6 and pieces behind them. Little space, no weak points. Black waits and then strikes with b5 or d5.',{marks:['b5','d5'],arrows:['b6b5','d6d5']}),
  T(set,'Tap the two squares where Black’s freeing pawn moves would land.',['b5','d5'],'b5 hits c4 and d5 hits both c4 and e4. White’s space rests on those two pawns.'),
  L(wait,'You are Black. Improve without committing a pawn.',
   ['e8g8','The king is safe first.'],'d4e3',
   ['f8e8','The rook stands behind the e-pawn, ready for a later d5.'],'f3d4',
   ['a8c8','The other rook faces White’s c-pawn.'],'h2h3',
   ['e7f8','The bishop steps back, guarding g7 and keeping the pieces flexible.']),
  C(soon,'Black to move. Is it time to strike?',['Rc8','b5','d5'],0,'Neither break is ready: b5 drops a pawn to cxb5, and d5 meets cxd5. Rc8 adds support and waits.'),
  L(go,'White’s rooks are lined up but slow. Strike and follow up.',
   ['d6d5','The break wakes the a8 bishop and hits both c4 and e4.'],'f3f4',
   ['d5e4','Open the long diagonal for your bishop.'],'c3e4',
   ['a8e4','Trade into the middle, where your pieces are ready.'],'g2e4',
   ['e7c5','The bishop pins the piece on e3 to White’s king.']),
  L(meet,'You are White and Black has just played b5. Meet the spring.',
   ['c4b5','Take, and keep Black from fixing the position.'],'a6b5',
   ['d4b5','The knight takes the pawn while c7 and d6 look soft.'],'d7c5',
   ['b5d4','Step back to the middle, keeping the extra pawn.']),
  T(meet,'You are White. Tap the black pawn that has just sprung.',['b5'],'b5 is the break. Taking it with the c-pawn is right here, because your pieces are centralised.'),
 ]);
};

const stonewall=()=>{
 const main='rnb2rk1/pp2q1pp/2pbpn2/3p1p2/2PP4/1P3NP1/PB2PPBP/RNQ2RK1 b - - 4 9';
 const early='rnb1k2r/pp2q1pp/2pbpn2/3p1p2/2PP4/1P3NP1/P3PPBP/RNBQ1RK1 w kq - 1 8';
 const hole='rn1qbrk1/pp4pp/2pbpn2/3pNp2/2PP4/1P4P1/P1Q1PPBP/RNB2RK1 w - - 3 10';
 const swap='rnbq1rk1/pp4pp/2p1pn2/3p1p2/2PP1b2/5NP1/PPQ1PPBP/RN3RK1 w - - 0 9';
 return unit('stonewall','The Stonewall: one big hole','use the e5 hole, or play the Stonewall without letting it beat you',[
  S(hole,'Black’s pawns on c6, d5, e6 and f5 form a wall. It grips e4, but e5 can never be guarded by a pawn again. White’s knight already lives there.',{marks:['e5','e4'],arrows:['d6e5']}),
  T(hole,'Tap the hole in Black’s wall.',['e5'],'No black pawn can attack e5. The pawns that could have covered it have moved past, to d5 and f5.'),
  L(main,'You are Black. Free the shut-in bishop.',
   ['c8d7','The bishop starts its trip behind the wall.'],'b2a3',
   ['d7e8','It heads for h5, outside the pawns.'],'f3e5',
   ['b8d7','A knight challenges the one in the hole.'],'f1e1',
   ['e8h5','The once bad bishop is now active.']),
  L(early,'You are White. Get into the hole and trade the right bishop.',
   ['f3e5','The knight takes the hole.'],'e8g8',
   ['c1f4','Offer to swap Black’s good bishop, the one that guards e5.'],'b7b6',
   ['e2e3','Support the bishop and d4.']),
  C(hole,'White to move. Keep your grip on e5.',['Nd2','Nxc6','f3'],0,'Nd2 brings a second knight to back up e5. Nxc6 Nxc6 gives a knight for a pawn, and f3 lets Black hit back with c5.'),
  M(swap,'Black has traded bishops on f4. How do you take back?','g3f4',
   'One recapture keeps your grip on the hole, even if it looks ugly.',
   'gxf4 doubles the pawns but puts a second guard on e5, and your other f-pawn can still chase a knight from e4.'),
  T(main,'You are Black. Tap the square your wall gives your knight.',['e4'],'The d5 and f5 pawns both guard e4. A black knight there is your reward for leaving e5 weak.'),
 ]);
};

/* ---------- Uneven majorities ---------- */

const benoni=()=>{
 const set='r1bqr1k1/1p1n1pbp/p2p1np1/2pP4/P3P3/2N5/1P1NBPPP/R1BQ1RK1 w - - 1 12';
 const white='r1bqr1k1/p1n2pbp/1p1p1np1/2pP4/P3P3/2N2P2/1P1NB1PP/R1BQ1RK1 w - - 0 13';
 const black='r1bqr1k1/1p1n1pbp/p2p1np1/2pP4/P3P3/2N2P2/1P1NB1PP/R1BQ1RK1 b - - 0 12';
 const push='rnbqkb1r/5p1p/p2p1np1/1ppP4/4PB2/2N5/PP2QPPP/R3KBNR w KQkq - 0 9';
 const rash='r1bqr1k1/1p1n1pbp/p2p1np1/2pP4/P3P3/2N5/1PQNBPPP/R1B2RK1 b - - 2 12';
 return unit('benoni','Benoni: centre against queenside','use your majority first in a Benoni, as White or Black',[
  S(set,'White has the extra pawn in the middle and wants e5. Black has three pawns against two on the queenside and wants b5. It is a race.',{marks:['e4','b7'],arrows:['e4e5','b7b5']}),
  T(set,'Tap the two black queenside pawns that stand on the a-file and c-file.',['a6','c5'],'With the b7 pawn they outnumber White’s a and b pawns. That is Black’s majority.'),
  L(white,'You are White. Prepare the centre advance.',
   ['g1h1','The king steps off the dark diagonal before the pawns move.'],'d8e7',
   ['f1e1','The rook gets behind the e-pawn.'],'h7h6',
   ['d2c4','The knight hits d6, so Black’s pieces stay busy while you build.']),
  T(set,'You want e5. First tap the three black units that hit that square.',['d6','d7','e8'],'A pawn, a knight and a rook. You need more support before e5 can work.'),
  C(set,'White to move. Is e5 ready?',['Re1','e5','b4'],0,'e5 now drops the pawn to Nxe5 and opens lines for Black. Re1 puts a rook behind it first.'),
  L(black,'You are Black. Get your queenside moving.',
   ['a8b8','The rook supports the b-pawn.'],'g1h1',
   ['d7e5','The knight takes a strong square and frees the c8 bishop.'],'a4a5',
   ['b7b6','Offer the trade that opens the b-file.'],'a5b6',
   ['b8b6','Take with the rook and press on b2.']),
  M(push,'White to move. Black has grabbed queenside space too soon.','e4e5',
   'Your majority can move before Black castles. What does it open?',
   'e5 hits the f6 knight, and after dxe5 Bxe5 your d-pawn runs. A quiet Nf3 lets Be7 come, ready to castle.'),
  C(rash,'Black to move. Which move is right?',['Ne5','b5','Nxd5'],0,'Ne5 gets ready for b5, with Rb8 to back it up. b5 at once drops a pawn to axb5, and Nxd5 loses a knight to Nxd5.'),
 ]);
};

const doubled=()=>{
 const sam='r2qnrk1/p2p1ppp/bpn1p3/2p5/2PPP3/P1PB4/4NPPP/R1BQ1RK1 w - - 3 11';
 const stop='r2qnrk1/p2p1ppp/bpn1p3/2p5/2PPPP2/P1PB4/4N1PP/R1BQ1RK1 b - - 0 11';
 const hit='2rqnrk1/p4ppp/bpnpp3/2p5/Q1PPPB2/P1PB3P/4NPP1/R4RK1 b - - 2 13';
 const ending='8/1pp3pp/p1p2k2/8/4PK2/8/PPP2PPP/8 w - - 0 1';
 return unit('doubled','Doubled pawns: weak or strong?','tell when doubled pawns help you and when they lose the ending',[
  S(sam,'White’s c3 and c4 pawns are doubled. They give a big centre and the open b-file. The price is c4, which no pawn can protect again.',{marks:['c3','c4'],arrows:['f2f4']}),
  T(sam,'Tap White’s two doubled pawns.',['c3','c4'],'Both on the c-file. They cannot guard each other, but together they help control b5, d4 and d5.'),
  L(sam,'You are White. Use what the doubled pawns give: the centre.',
   ['f2f4','Take more space while Black is still getting organised.'],'f7f6',
   ['f1f3','The rook swings towards the king.'],'c6a5',
   ['f4f5','The pawns roll forward, and now Black has to defend.']),
  M(hit,'You are Black. Show that c4 is weak.','c6a5',
   'Which piece move adds a second attacker to the doubled pawn that cannot be protected by a pawn?',
   'Na5 and the a6 bishop both attack c4. A waiting move like Bb7 lets White support the centre with Rad1.'),
  C(stop,'Black to move. White is about to play f5. What now?',['f5','e5','g5'],0,'f5 stops the pawns before they reach your king. e5 drops a pawn to fxe5, and g5 drops one to fxg5.'),
  S(ending,'Now the pieces are gone. Black’s doubled c-pawns mean Black’s queenside can never make a passed pawn. White’s kingside can.',{marks:['c6','c7','e4']}),
  T(ending,'Tap Black’s two doubled pawns.',['c6','c7'],'On the queenside Black’s four pawns are held by White’s three. That is like being a pawn down.'),
  L(ending,'White to move. Cash in your healthy majority.',
   ['b2b4','Fix Black’s queenside first, so that it cannot get going.'],'g7g5',
   ['f4e3','Keep the king in touch with both wings.'],'f6e5',
   ['f2f3','Your e-pawn and f-pawn are now a healthy pair.']),
 ]);
};

export default {sections:[
 {id:'structures-b-iqp',title:'The isolated pawn, both sides',level:4,units:[iqpBreak(),iqpAttack(),iqpStop()]},
 {id:'structures-b-carlsbad',title:'The exchange structure',level:4,units:[minority(),centreE4()]},
 {id:'structures-b-solid',title:'Solid centres: Slav and Caro',level:4,units:[free(),tied()]},
 {id:'structures-b-chain',title:'Pawn chains in depth',level:4,units:[base(),closedRace(),lock()]},
 {id:'structures-b-hang',title:'Hanging pawns in depth',level:5,units:[hangPush(),hangHit()]},
 {id:'structures-b-sicilian',title:'Sicilian centres',level:5,units:[d5(),hole()]},
 {id:'structures-b-spring',title:'Coiled positions',level:5,units:[hedgehog(),stonewall()]},
 {id:'structures-b-uneven',title:'Uneven majorities',level:5,units:[benoni(),doubled()]},
]};
