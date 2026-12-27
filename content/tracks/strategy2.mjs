// Strategy, the upper rungs: trades, blockades, files, prevention, uneven material, time and the exchange sacrifice. Data only.
const S=(fen,text,more={})=>({k:'show',fen,text,...more});
// moves: a [move, why] pair is the learner; a string or {r,say} is the reply.
const L=(fen,ask,...moves)=>({k:'line',fen,ask,moves:moves.map(m=>Array.isArray(m)?{u:m[0],why:m[1]}:typeof m=='string'?{r:m}:m)});
const M=(fen,ask,best,hint,why)=>({k:'move',fen,ask,best:[].concat(best),hint,why});
const C=(fen,ask,options,answer,why)=>({k:'choice',fen,ask,options,answer,why});
const T=(fen,ask,squares,why)=>({k:'tap',fen,ask,squares,why});
const unit=(id,title,can,bites)=>({id,title,can,bites});

// ---------- Trade the right pieces ----------
const badbishop=()=>{
 const adv='rn2kbnr/pp1b1ppp/1q2p3/2ppP3/3P4/2P2N2/PP2BPPP/RNBQK2R b KQkq - 4 6';
 const ind='r1bq1rk1/5ppp/1pn1pn2/p1pp4/3PP3/2PB1NP1/PP1N1PP1/2RQK2R b K - 0 11';
 const win='rnb1k1nr/p1pq2pp/1p2p3/3pPp2/3P4/P1P3Q1/2P2PPP/R1B1KBNR b KQkq - 1 8';
 const take='r1bqr1k1/pp2bp1p/2p2npB/3pNB2/3P4/2N1PP2/PPQ3PP/4RRK1 b - - 0 15';
 const trap='rn2kbnr/pp1b1ppp/1q2p3/2PpP3/8/2P2N2/PP3PPP/RNBQKB1R b KQkq - 0 6';
 return unit('strategy-b-badbishop','Trade your bad bishop','find the bishop your own pawns shut in, and swap it for a better one',[
  S(adv,'Black’s centre pawns on d5 and e6 stand on light squares. The bishop on d7 moves on that colour too, so its own pawns shut it in. That is a bad bishop.',{marks:['d7','d5','e6']}),
  T(win,'Tap the black bishop that is stuck behind its own pawns.',['c8'],'It moves on light squares, and pawns on e6, d5 and f5 stand on light squares all round it.'),
  L(adv,'Swap your shut-in bishop for White’s free one.',
   ['d7b5','The bishop steps outside the pawn chain and offers itself for the bishop on e2.'],'e2b5',
   ['b6b5','White’s good bishop has gone, and so has your bad one. Your queen is active on b5.']),
  L(win,'Your pawns block the bishop again. Find the diagonal that lets it out.',
   ['c8a6','From a6 the bishop looks along an open diagonal at White’s bishop on f1.'],'f1a6',
   ['b8a6','You have lost your worst piece and White has lost a good one.']),
  M(take,'White’s bishop has just captured your knight. Choose how to take it back.',['c8f5'],
   'One way of taking back also gets rid of your worst piece.',
   'Bxf5 swaps the hemmed-in bishop for White’s active one. gxf5 would wreck your king’s pawns and leave the bad bishop at home.'),
  L(ind,'White is about to push e5 and shut you in. Trade first.',
   ['c8a6','The pawns on d5 and e6 block this bishop, so send it out on the queenside.'],'d3a6',
   ['a8a6','The bad bishop is gone. Your knights and pawn breaks can do the work now.']),
  M(trap,'White has just taken your pawn on c5. Is this the moment to swap bishops?',['f8c5'],
   'Look at what the pawn that captured is now attacking. Deal with that before any trade.',
   'Bxc5 removes the pawn that attacked your queen. Offering the swap with ...Bb5 first would lose the queen to cxb6.'),
  C(adv,'How do you spot your bad bishop?',['It has not moved yet','Your own centre pawns stand on its colour','It is on the back rank'],1,'Look at your d and e pawns. The bishop that moves on their colour is the one to improve or swap.'),
 ]);
};

const guard=()=>{
 const sv='r1bqkb1r/5ppp/p1np1n2/1p2p1B1/4P3/N1N5/PPP2PPP/R2QKB1R w KQkq - 0 9';
 const gr='r2q1rk1/pp2ppbp/2n3p1/2p5/3PP1b1/2P1BN2/P2QBPPP/2R1K2R b K - 7 11';
 const fr='r1bq1rk1/pp4pp/2nbpn2/3p4/3P4/3B1N2/PP2NPPP/R1BQ1RK1 w - - 4 12';
 const inv='r2qk2r/1b1nb1pp/p2Np3/1p2Pp2/3P4/3B4/P4PPP/R1BQ1RK1 b kq - 1 16';
 const dr='r1bq1rk1/pp2ppbp/2np1np1/8/3NP3/2N1BP2/PPPQ2PP/R3KB1R w KQ - 3 9';
 return unit('strategy-b-guard','Trade the key defender','swap off the piece that guards the square or pawn you want',[
  S(sv,'White would love to get a knight to d5, where no black pawn can chase it. The knight on f6 guards that square, so White can remove it first.',{arrows:['g5f6','c3d5'],marks:['d5']}),
  T(sv,'Tap the black knight that guards d5.',['f6'],'The knight on c6 does not reach d5. Only this one does, so this is the piece to trade.'),
  L(sv,'Remove the guard, then use the square.',
   ['g5f6','The bishop gives itself up for the one knight that watched d5.'],'g7f6',
   ['c3d5','Now the knight arrives, and no black pawn can push it away.']),
  L(fr,'Black’s bishop on d6 guards e5 and is their best minor piece. Trade it.',
   ['c1f4','Offer your bishop for the one that guards the dark squares near the centre.'],'d6f4',
   ['e2f4','The guard has gone, and your knight comes forward, eyeing e6 as well.']),
  L(gr,'You are Black. The pawn on d4 is White’s pride. Which piece is holding it up?',
   ['g4f3','The knight on f3 guards d4, so trade your bishop for it.'],'e2f3',
   ['c5d4','Now open the centre while d4 has one defender fewer.'],'c3d4',
   ['g7d4','The pawn falls, because its knight is no longer there.']),
  M(inv,'You are Black. A white knight sits deep on d6. Deal with it.',['e7d6'],
   'The invader is the piece holding White’s bind together. Which of your pieces can give itself for it?',
   'Bxd6 removes the knight that cramps everything. Leaving it there lets White build round it while your king waits.'),
  C(dr,'White wants to trade off the bishop on g7. Which move is sound right now?',['Bh6','g4','Nf5'],1,
   'Bh6 lets Black take on h6, then win the loose knight on d4. A good trade must not drop something on the way.'),
 ]);
};

const keep=()=>{
 const ita='r1bqk2r/bpp2ppp/p2p1n2/n3p3/P1B1P3/2PP1N2/1P3PPP/RNBQR1K1 w kq - 3 9';
 const iqp='r1bq1r1k/pp2nppp/4p3/1N6/3b4/P2B4/1PQB1PPP/4RRK1 b - - 3 15';
 const lon='r1bqk2r/pp3ppp/2nbpn2/2pp4/3P1B2/2P1PN2/PP1N1PPP/R2QKB1R w KQkq - 2 7';
 const nf4='2rr2k1/5pp1/p2q3p/1p6/4pnP1/1N6/1PP1BPP1/R1QN2K1 w - - 4 27';
 const dr='r2r4/p4pkp/6p1/5b2/Q4pqP/3B4/PPPR2P1/2K4R w - - 3 23';
 return unit('strategy-b-keep','Keep the piece they fear','say no to a trade when your piece is better than the one offered for it',[
  S(ita,'The black knight has come to a5 to swap itself for your bishop on c4. That bishop aims at f7. It is worth more than the knight, so step back.',{arrows:['a5c4','c4a2']}),
  T(ita,'Tap the black piece that wants to trade itself for your best bishop.',['a5'],'A knight on the edge does little. Taking that bishop would be its best job in the game.'),
  L(ita,'Keep the bishop, then chase the knight back.',
   ['c4a2','From a2 the bishop still looks at f7 down the same diagonal.'],'e8g8',
   ['b2b4','Now the knight must go back, so its trip was wasted.']),
  M(iqp,'You are Black. A white knight is hitting your bishop on d4. Where should it go?',['d4f6','d4b6'],
   'Do not let the knight trade itself for this bishop. Keep it on a long diagonal.',
   'The bishop stays alive and active, still eyeing the king side or f2. Letting the knight take it would hand White an easy game.'),
  L(lon,'Black offers to swap your bishop on f4. Keep it working.',
   ['f4g3','Stepping back declines. If Black takes on g3, your h-pawn takes back and the h-file opens.'],'e8g8',
   ['f1d3','Both bishops stay useful, and this one points towards the black king.']),
  M(nf4,'A black knight attacks your bishop on e2. Save the right thing.',['e2f1'],
   'That bishop holds your king side together. Find the retreat that keeps g2 guarded.',
   'Bf1 keeps the defender and covers g2. Grabbing on b5 gives the bishop away, and Black’s attack rolls in.'),
  M(dr,'White to move. Black’s bishop on f5 is aimed at c2. Keep your bishop, or swap?',['d3f5'],
   'Your bishop is good, but ask which of the two bishops is doing more harm.',
   'Bxf5 is right. Their bishop was the attacker, so this swap helps you. Keeping pieces is never a rule, only a question.'),
  C(ita,'When is refusing a trade most likely to be right?',['When your piece does more than theirs','Whenever you have the bishop','When you are short of time'],0,'Compare the two pieces that would leave the board. Keep yours when it is doing the bigger job.'),
 ]);
};

// ---------- Blockade ----------
const blockade=()=>{
 const d5='3r2k1/pp3ppp/5n2/3P4/8/2N5/PP3PPP/3R2K1 b - - 0 1';
 const d4='3r2k1/pp3ppp/2n5/8/3p4/5N2/PP3PPP/3R2K1 w - - 0 1';
 const run='r5k1/5ppp/8/2n5/1P1P4/5N2/5PPP/2R3K1 b - - 0 1';
 const fork='r5k1/5ppp/8/8/1P1P4/3n1N2/5PPP/1R4K1 b - - 2 2';
 const free='2r3k1/pp1r1ppp/5n2/3P4/2N5/8/PP3PPP/2RR2K1 b - - 0 1';
 return unit('strategy-b-blockade','Block a passed pawn','stop a passed pawn by putting a piece, ideally a knight, on the square in front',[
  S(d5,'No black pawn can stop the pawn on d5, so it is a passed pawn. Put a piece on d6, the square in front. Then the pawn cannot move at all.',{marks:['d6'],arrows:['f6e8','e8d6']}),
  T(d4,'You are White. Tap the square where a piece would blockade the black pawn.',['d3'],'Blockade the square directly in front of the pawn, seen from the side that is pushing it.'),
  L(d5,'Bring the knight round to the square in front of the pawn.',
   ['f6e8','The knight steps back to reach d6 next time.'],'f2f3',
   ['g8f8','The king comes towards the centre while nothing is urgent.'],'g1f2',
   ['e8d6','The knight blocks the pawn, and from d6 it still watches many squares.']),
  L(d4,'Black’s d-pawn wants to run. Get your knight in front of it.',
   ['f3e1','The knight heads for d3 by the back way.'],'g8f8',
   ['g1f1','Your king starts towards the middle too.'],'f8e7',
   ['e1d3','The blockade is in place. The d-pawn is stopped and can now be attacked.']),
  M(run,'You are Black. Two white pawns want to advance. Where does your knight go?',['c5d3'],
   'Find a square where the knight gets in among the pawns and attacks something on arrival.',
   'Nd3 hits the rook and the b4 pawn. Retreating lets the pawns roll, and then nothing stops them.'),
  L(fork,'Finish the job. Take what you can, then block what is left.',
   ['d3b4','One white pawn goes.'],'g1f1',
   ['b4d5','The knight settles in front of the last passed pawn and cannot be moved by it.']),
  C(free,'The pawn on d5 is passed. What is Black’s best move?',['Ne8','Nxd5','Ne4'],1,'Two black pieces attack d5 and only one white piece guards it. Do not blockade a pawn you can simply win.'),
  C(d5,'Why is a knight usually the best blocker?',['It is worth less than a bishop','It still attacks over the pawns while it blocks','It can never be attacked'],1,'A knight jumps over pieces, so standing still in front of a pawn costs it very little.'),
 ]);
};

const unblock=()=>{
 const duo='3r2k1/pp3ppp/3n4/3P4/2P5/5B2/P4PPP/3R2K1 w - - 0 1';
 const nb='r2q2k1/pn3ppp/1p1b4/3Pr3/6B1/1PN2QP1/P4P1P/2R2RK1 w - - 2 10';
 const rc='2r3k1/pp1b1ppp/3P4/8/1n6/5NB1/PP3PPP/2R3K1 w - - 0 1';
 const soon='2b3k1/pp3ppp/3P4/8/1n6/5NB1/PP3PPP/6K1 w - - 0 2';
 const deep='2r3k1/pp1n1ppp/3P4/8/8/5N2/PP3PPP/2R3K1 w - - 0 1';
 return unit('strategy-b-unblock','Chase the blocker away','shift the piece in front of your passed pawn so it can run again',[
  S(duo,'The knight on d6 blockades your passed pawn. Do not push at it. Attack it, or trade off what helps it, until the square in front is free.',{marks:['d6'],arrows:['c4c5']}),
  T(duo,'Tap the black piece that is blockading your pawn.',['d6'],'It sits on the square in front. Every plan here starts with moving or removing it.'),
  L(duo,'Use your other pawn to kick the knight.',
   ['c4c5','A pawn attack is the cheapest way to move a blocker, because the knight cannot stay.'],'d6c4',
   ['d5d6','The square is free, so the passed pawn steps forward at once.'],'c4a5',
   ['d1d4','The rook lines up behind the pawn and watches the fourth rank too.']),
  M(nb,'Black’s bishop blockades on d6. How do you get at it?',['c3b5'],
   'Bring a piece to where it attacks the blocker itself.',
   'Nb5 goes straight at the bishop on d6. Once the blocker is traded or driven away, the d-pawn has nothing in front of it.'),
  L(rc,'The bishop on d7 stops your pawn. Get it off that square.',
   ['c1c8','Black has to take back with the bishop, which pulls it off d7.'],'d7c8',
   ['f3e5','The knight aims at d7, the square the pawn wants to use.'],'f7f6',
   ['d6d7','Now push: the bishop cannot both stop the pawn and stay alive.'],'c8d7',
   ['e5d7','You have turned the passed pawn into an extra piece.']),
  M(deep,'Black’s knight is in front of your pawn. Find the move that breaks the guard.',['c1c8'],
   'Look for a capture with check that drags the knight away from its post.',
   'Rxc8+ forces the knight to f8, where it is pinned. Then d7 follows and the pawn cannot be stopped.'),
  C(soon,'Your pawn is on d6 and the bishop watches d7. What now?',['d7','Ne5','a3'],1,'d7 at once just loses the pawn to the bishop. Ne5 adds support to d7 first, then the push wins.'),
 ]);
};

// ---------- Open files ----------
const file=()=>{
 const show='2r3k1/pp1r1ppp/1qn1p3/3p4/3P4/4PN2/PPQ2PPP/2RR2K1 w - - 0 1';
 const entry='3r2k1/pp1rnppp/4p3/3p4/3P4/4PN2/PPR2PPP/2R3K1 w - - 0 1';
 const rc8='4r1k1/5pp1/1p2bn2/pB1pN2p/3P4/1P2Q2P/q4PP1/2R3K1 b - - 4 24';
 const hold='3rr1k1/pp3ppp/1q6/nQ1P4/8/bPN2B2/P1R2PPP/5RK1 b - - 8 7';
 const back='2r3k1/pp3ppp/5n2/3p4/3P4/4PN2/PPR2PPP/2R3K1 w - - 0 1';
 return unit('strategy-b-file','Win the only open file','double on an open file, make an entry square and know when to swap rooks',[
  S(show,'An open file is a column with no pawns on it. Here only the c-file is open. Put your rooks and queen on it, one behind another, and you can own it.',{arrows:['d1d3','d3c3']}),
  T(entry,'Tap the square on the c-file where a white rook would love to land.',['c7'],'It is the entry square: on the seventh rank, next to Black’s pawns. Win that square and the file pays.'),
  L(show,'Stack your pieces on the open file.',
   ['d1d3','The rook lifts, ready to swing across to the c-file.'],'c6e7',
   ['d3c3','Now rook, rook and queen line up. This is called doubling, or here tripling.'],'c8c3',
   ['c2c3','You take back with the queen and keep your grip on the file.']),
  L(entry,'You own the file, but the rook on d7 watches the entry square. Make it safe.',
   ['f3e5','The knight attacks that rook, so it has to move off its guard.'],'d7d6',
   ['c2c7','Now the rook arrives on the seventh rank.'],'e7c6',
   ['e5f7','With the rook on c7, the pawn on f7 falls.']),
  M(rc8,'You are Black. White’s rook is alone on the open file. Challenge it.',['e8c8'],
   'Do not leave the file to them. Put your own rook where it looks straight down it.',
   'Rc8 contests the file before White can use c6 and c7. Quiet moves elsewhere let the white pieces pour in.'),
  M(hold,'You are Black and under pressure. White has the c-file. What now?',['d8c8'],
   'The enemy rook is your problem. Offer it something of the same size on the same line.',
   'Rc8 fights for the file, and a swap would take White’s most active rook. Waiting lets it walk in.'),
  M(back,'Both sides want the c-file. It is your move.',['c2c8'],
   'You have two rooks on the file to one. Look at what stands behind the black rook.',
   'Rxc8+ Ne8 Rxe8 is mate. Winning the file can mean the game at once, so check for that before the slow Rc7.'),
  C(back,'When should you swap rooks on your open file?',['Whenever it is possible','When the swap leaves you in control or wins something','Never'],1,'A swap that leaves their rook on the file is a gift. One that keeps yours there, or breaks through, is good.'),
 ]);
};

const outpost=()=>{
 const d5='r4rk1/1p2bppp/p2p1n2/4p3/4P3/1NN5/PPP2PPP/R4RK1 w - - 0 1';
 const e6='r3k2r/pp1qn1pp/5p2/3p4/8/5N2/PP2QPPP/2R1R1K1 w - - 0 18';
 const f5='1r2r1k1/1bn1qpb1/p2p1n2/1ppP4/P3p2N/7P/1PQB1NP1/R3RBK1 w - - 0 25';
 const e4='2r2rk1/1p3p2/4p1qp/1Pnp4/p2P1PP1/R5P1/1P2R1KN/3Q4 b - - 0 28';
 const soon='r2q1rk1/pp2bppp/3pbn2/4p3/4P3/1NN1B3/PPPQ1PPP/R4RK1 w - - 0 1';
 return unit('strategy-b-outpost','An outpost on the file','plant a piece on a safe square on a file, and line up rooks behind it',[
  S(d5,'No black pawn can ever attack d5. A square like that is an outpost. A piece there blocks the d-file, and your rooks can gather behind it.',{marks:['d5'],arrows:['c3d5','f1d1']}),
  T(d5,'Tap the outpost: the square on the d-file that no black pawn can attack.',['d5'],'The black pawns on the c and e files are gone or already past it, so only pieces can contest d5.'),
  L(d5,'Bring a rook to the file first, then plant the knight.',
   ['f1d1','The rook takes the d-file, ready to support whatever lands on it.'],'b7b5',
   ['c3d5','The knight takes the outpost in front of Black’s weak d-pawn.'],'f6d5',
   ['d1d5','The rook takes its place, and now presses d6 from an outpost of its own.']),
  L(e6,'The black king has not castled. Find the knight’s route to a great square.',
   ['f3d4','The knight heads for e6, a square no black pawn can attack.'],'e8f7',
   ['d4e6','Deep in Black’s camp, the knight splits the position in two.'],'e7c6',
   ['e6c5','It moves on with tempo, hitting the black queen.']),
  M(f5,'White to move. Where is the knight’s dream square?',['h4f5'],
   'Look for a square beside the black king that no black pawn can challenge.',
   'Nf5 sits where no pawn can reach it and hits g7. Pawn moves on either wing let Black take over the centre.'),
  M(e4,'You are Black. White has a rook on the e-file. Which square shuts it down?',['c5e4'],
   'Find a protected square in front of the rook where your knight cannot be chased by a pawn.',
   'Ne4 plants the knight on the file, backed by the pawn on d5. It blocks the rook and attacks g3.'),
  C(soon,'White wants d5 for a knight. Is it time?',['Nd5','Rfd1','Bh6'],1,'Nd5 at once drops e4, because the knight was guarding it. Support the outpost first, then occupy it.'),
  C(e6,'What makes a square an outpost?',['It is in the middle of the board','Their pawns can never attack it','A rook can see it'],1,'Pieces can be exchanged for your piece there, but it can never be pushed away by a cheap pawn.'),
 ]);
};

// ---------- Stop it before it starts ----------
const ask=()=>{
 const qid='rnbqkb1r/p1pp1ppp/1p2pn2/8/2PP4/5N2/PP2PPPP/RNBQKB1R w KQkq - 0 4';
 const acc='r2q1rk1/pp1bppbp/2np1np1/8/2PNP3/2N1B3/PP2BPPP/R2Q1RK1 w - - 2 10';
 const fork='2rr1k2/1p3p2/p5p1/2Pp4/3N2P1/4P3/1P2B1K1/5R2 b - - 0 13';
 const mate='r2r2k1/ppq2pp1/2n1p2p/7P/5PQ1/1PP3R1/P5P1/R3NK2 b - - 2 25';
 const own='r1bqr1k1/1p2bpp1/2n2n1p/p2p4/3N4/1QN1B1P1/PP2PPBP/2R2RK1 b - - 1 13';
 return unit('strategy-b-ask','What would they play next?','imagine your opponent moving twice, then take their best idea away',[
  S(qid,'Before you choose, give Black an extra move in your head. What would they like to do? Here ...Bb4 is a natural idea, pinning or checking.',{arrows:['f8b4'],marks:['b4']}),
  T(qid,'Tap the square the black bishop would like to use.',['b4'],'From b4 the bishop would check or pin. One small pawn move can take that square away.'),
  L(qid,'Take away the bishop’s square, then develop in comfort.',
   ['a2a3','The pawn guards b4, so the bishop cannot come there.'],'c8b7',
   ['b1c3','Now the knight can come out with no pin to worry about.']),
  L(acc,'You have more space. Black wants to swap knights to get more room.',
   ['d4c2','Stepping back refuses the trade, so the black pieces stay crowded.'],'d8a5',
   ['g1h1','With nothing urgent, the king steps off the open diagonal.'],'f6e8',
   ['e3d2','The bishop drops back behind the knight and faces the black queen.']),
  M(fork,'You are Black. Give White a free move. What would it be, and how do you stop it?',['d8e8'],
   'Find the white knight’s most painful jump, then cover that square or make the jump harmless.',
   'White wanted Ne6+, forking king and rook. Re8 takes a rook off the fork and watches e6 before it happens.'),
  M(mate,'You are Black. What is White threatening? Choose your reply with care.',['f7f5'],
   'White’s queen and rook line up at one pawn. Block the line in a way that also hits the queen.',
   'f5 attacks the queen and opens the seventh rank, so your queen helps to guard g7. f6 is slower and weaker.'),
  M(own,'You are Black. White has ideas against d5. Can you make a bigger one first?',['a5a4'],
   'Ask what White wants, then look for a threat of your own that must be answered now.',
   'a4 hits the white queen before White can use d5. Stopping a plan is best when the move does it with gain of time.'),
  C(acc,'What question should you ask before every quiet move?',['What would they do if it were their move?','Which check can I give?','How can I trade queens?'],0,'Their best idea tells you where to look. If it matters, stop it. If it does not, carry on with your own.'),
 ]);
};

const freeing=()=>{
 const esp='r2qrbk1/1b1n1pp1/p2p1n1p/1ppPp3/4P3/2P2N1P/PPBN1PP1/R1BQR1K1 w - - 0 1';
 const pirc='rnbq1rk1/pp2ppbp/2pp1np1/8/3PP3/2N2N2/PPP1BPPP/R1BQ1RK1 w - - 0 7';
 const qid='rn1q1rk1/pbppbppp/1p2pn2/8/2PP4/2N2NP1/PP2PPBP/R1BQ1RK1 b - - 6 7';
 const h5='3q1rk1/4bppp/2bp1nn1/2p2N2/4PP1P/N1P5/2B3P1/2BQR1K1 b - - 0 21';
 const car='r1bqrnk1/pp2bppp/2p2n2/3p2B1/3P4/2NBP3/PPQ1NPPP/R4RK1 w - - 9 11';
 return unit('strategy-b-break','Take away the freeing break','stop the one pawn push that would free your opponent’s game',[
  S(esp,'Black is cramped. A break is a pawn push that opens things up, and here ...c4 would give Black room. Stop it first and the squeeze goes on.',{arrows:['c5c4','b2b3']}),
  T(esp,'Tap the black pawn that would like to advance and take more room.',['c5'],'The pawn on c5 wants to step to c4. A white b-pawn moved up one step would meet it there.'),
  L(esp,'Stop ...c4, then press on the queenside.',
   ['b2b3','The pawn covers c4, so the break loses its point.'],'f6h5',
   ['a2a4','Now you attack Black’s pawns while they cannot gain space.'],'a8b8',
   ['d2f1','With the queenside quiet, the knight starts for the king side.']),
  L(pirc,'Black has two ideas: ...b5 for space and ...Bg4 to loosen your grip.',
   ['a2a4','This stops ...b5 before it happens.'],'b8d7',
   ['h2h3','Now the bishop cannot come to g4 either.'],'e7e5',
   ['d4e5','Black breaks in the centre, so take and keep an open game on your terms.']),
  L(qid,'You are Black. White wants to push e4 and take the whole centre.',
   ['f6e4','The knight sits on e4 itself, so the pawn cannot get there.'],'c1d2',
   ['e7f6','The bishop presses d4 and keeps the knight’s post secure.']),
  M(h5,'You are Black. White’s h-pawn wants to run at your king. What do you do?',['h7h5'],
   'Ask which pawn move would hurt most, then make that square unavailable.',
   'h5 stops the h-pawn where it stands and gives your knight g4. Retreating lets h5 drive your pieces back.'),
  C(car,'White would like to stop ...c5. Which move keeps a good position?',['f3','b4','g4'],0,'b4 would stop ...c5, but the bishop on e7 takes it for free. A break is only worth stopping if the cure is safe.'),
 ]);
};

const ready=()=>{
 const last='r1rq1bk1/Bnnb1p1p/3p2p1/1p1Pp3/1Pp1P3/2P2NNP/R1BQ1PP1/4R1K1 w - - 6 26';
 const bind='b1n1r3/r4kp1/p1ppNp1p/1p3P2/1P2P1P1/P1N5/2PR1K1P/3R4 w - - 0 24';
 const hfile='b5r1/4rk2/1nppNp2/1p3Pp1/1P2P1P1/2N2KR1/2P5/3R4 w - - 0 32';
 const now='4k1r1/1b1r4/1nppNp2/1p3Pp1/1P2P1P1/2N3KR/2P5/7R w - - 6 35';
 return unit('strategy-b-ready','Improve everything first','bring every piece to its best square before you strike',[
  S(last,'Black can do very little here, so there is no hurry. Find your least useful piece and give it a better job. Strike only when they all help.',{arrows:['e1a1']}),
  T(last,'White wants to use the a-file. Tap the white rook that has not joined in yet.',['e1'],'The other rook is already on a2. This one can go to a1 and stand behind it.'),
  L(last,'Improve your pieces one at a time. Start with the idle rook.',
   ['e1a1','Now both rooks work on the a-file, with the bishop on a7 shielding them.'],'f8g7',
   ['c2d1','The bishop steps back, so your queen now supports the rook on a2.'],'d8f8',
   ['f3h2','The knight heads to a better square, and the f-pawn is free to move later.']),
  L(bind,'Black is tied down by your knight. Improve on the king side and down the middle.',
   ['h2h4','The pawn gains space and prepares to open lines later, when you choose.'],'g7g6',
   ['h4h5','The next pawn comes up and presses on the g6 pawn.']),
  M(hfile,'Your e-pawn could advance, but one piece can do more first. Which?',['g3h3'],
   'Look for the rook that has nothing left to do where it stands, and a file it could own.',
   'Rh3 takes the h-file and threatens to enter. e5 at once is tempting, but it lets Black’s rook loose on h8.'),
  L(now,'Every piece is in place. Now find the break that lets them in.',
   ['e4e5','The pawn opens the e4 square for a knight and lines for your rooks.'],'d6e5',
   ['c3e4','A knight arrives at once, because it was ready for this.']),
  C(last,'When is the right time to strike?',['As soon as you see any attack','When your pieces cannot be improved and theirs cannot answer','Only in the ending'],1,'If they have no counterplay, waiting costs you nothing and each improving move makes the blow stronger.'),
 ]);
};

// ---------- Uneven trades ----------
const twominor=()=>{
 const pre='r1bq1rk1/pppp1ppp/2n2n2/2b1p1N1/2B1P3/8/PPPP1PPP/RNBQ1RK1 w - - 8 6';
 const it='r1bq4/pppp1kpp/2n2n2/2b1p3/4P3/3P4/PPP2PPP/RNBQ1RK1 b - - 0 8';
 const nf4='3r2k1/pp2qppp/1n2b3/3n4/2P5/5B2/P3QPPP/2RR2K1 b - - 0 3';
 const c4='3r2k1/pp2qppp/4bn2/3n4/8/2P2B2/P3QPPP/2RR2K1 w - - 0 3';
 const end='6k1/5pp1/4n2p/3b4/P7/1P6/5PPP/2R3K1 w - - 0 1';
 return unit('strategy-b-twominor','Two pieces for rook and pawn','judge when two minor pieces beat a rook and pawn, and when the rook wins',[
  S(it,'White has just traded a knight and bishop for your rook and f-pawn. Points look level, but two pieces attack two things at once. You are better.',{marks:['c5','c6','f6']}),
  T(it,'Tap the white pawn that your bishop on c5 is aiming at.',['f2'],'Two minor pieces and a queen find soft spots like this, while a lone rook has no targets yet.'),
  L(it,'You are Black. Use your extra pieces before White’s rooks find open files.',
   ['d7d5','Open the centre, so that every minor piece gets into the game.'],'c1e3',
   ['c5e7','Keep the two bishops. The one on e7 stays safe and the other comes out next.']),
  C(pre,'White can take on f7 with knight and bishop, winning rook and pawn. Best?',['Nxf7','Nc3','Qh5'],1,'Develop instead. Giving two working pieces for a rook that has no open file is a poor deal in the middlegame.'),
  L(nf4,'You have two pieces against a rook. Make them work together.',
   ['d5f4','The knight hits the queen and opens the d-file for your rook.'],'d1d8',
   ['e7d8','Trade one pair of rooks, and your two pieces are left against one rook.']),
  M(c4,'Now you have the rooks against two pieces. What should White do?',['c3c4'],
   'The pieces are dangerous while they have good squares. Push one of them away.',
   'c4 kicks the knight and gains space. Rooks do well when the enemy minor pieces lose their posts.'),
  L(end,'Few pieces, two passers ready and an open board. Show that the rook is better here.',
   ['c1c8','Start with a check, so the black king has to move.'],'g8h7',
   ['b3b4','Passed pawns on an open board are what rooks love.'],'h6h5',
   ['a4a5','The pawns run while the pieces struggle to stop them.']),
 ]);
};

const tworooks=()=>{
 const look='3r1rk1/pp3ppp/4p3/8/3P4/1Q6/PP3PPP/6K1 b - - 0 1';
 const split='1r4kr/pp3pp1/7p/8/8/2Q3P1/PP3P1P/6K1 w - - 0 1';
 const loose='r2r2k1/pp3p1p/6p1/8/8/1Q4P1/PP3P1P/6K1 w - - 0 1';
 const back='2rr2k1/pp3ppp/4p3/8/8/1Q2P3/PP3PPP/6K1 b - - 0 1';
 return unit('strategy-b-tworooks','Queen against two rooks','know when the queen wins and when the two rooks do',[
  S(look,'Two rooks against a queen is nearly level on points. Rooks that guard each other, with a safe king, are strong. A queen feeds on loose pawns and checks.',{marks:['d8','f8','b3']}),
  T(split,'Tap the black rook that is doing no work.',['h8'],'It sits in the corner behind its own king. Rooks that do not work together are what a queen wants.'),
  L(split,'You have the queen. Hit things while the rooks are apart.',
   ['c3c7','The queen attacks b7 and f7 from one square.'],'g8h7',
   ['c7f7','The black king has stepped away, so f7 has no guard left.'],'h8f8',
   ['f7c7','Step back to a square that still eyes b7.']),
  L(look,'Now you have the rooks. Win a pawn and keep your pieces together.',
   ['d8d4','One rook takes the pawn that no pawn defends.'],'g2g3',
   ['b7b6','Give your queenside pawns cover before the queen reaches them.'],'b3a3',
   ['d4d7','The rook comes back to guard your pawns on a7 and f7.']),
  L(loose,'Nothing protects Black’s pawn on b7. Collect, then make your king safe.',
   ['b3b7','The queen takes a pawn and attacks into the queenside.'],'a7a5',
   ['h2h4','Give your king air, so that back-rank checks are no danger.'],'h7h5',
   ['a2a4','Fix Black’s pawn on a5, so that your queen can pick it off later.']),
  M(back,'You have the rooks. White’s back rank is bare. Find the blow.',['c8c1'],
   'Two rooks can follow each other down a file. Look at what the white king can reach.',
   'Rc1+ forces Qd1, and Rcxd1 is mate. Two rooks on open files beat a queen when the king has no air.'),
  C(split,'What does the side with the queen want most?',['Quiet positions with the rooks doubled','An exposed king and loose pieces to fork','To swap the queen for a rook'],1,'A queen attacks in many directions at once, so scattered pawns, rooks and an open king give it work.'),
  C(look,'What makes two rooks strong?',['They protect each other on open lines','They can jump over pawns','They are safest on the edge'],0,'Connected rooks cannot be picked off one at a time, and together they attack the same target twice.'),
 ]);
};

const three=()=>{
 const roll='2r3k1/5ppp/4bn2/8/PPP5/8/4BPPP/2R3K1 w - - 0 1';
 const race='6k1/5ppp/2n5/8/PPP5/8/5PPP/6K1 w - - 0 1';
 const back='2r3k1/5ppp/3b4/8/PPP5/8/5PPP/2R3K1 b - - 0 1';
 const king='2b3k1/5ppp/8/1P6/P1P5/8/5PPP/6K1 b - - 0 1';
 const sac='r1bqkb1r/3n1ppp/p2ppn2/1p4B1/3NP3/2N2P2/PPPQ2PP/2KR1B1R w kq - 0 9';
 return unit('strategy-b-three','A piece for three pawns','tell when three pawns are worth more than a knight or bishop',[
  S(roll,'White has three pawns for a knight. Points are level. The pawns are connected and can move together with rook support, so here they are the stronger side.',{marks:['a4','b4','c4']}),
  T(roll,'Tap the three pawns that pay for the missing knight.',['a4','b4','c4'],'Side by side they protect each other and take squares from the knight and bishop.'),
  L(roll,'Push the pawns before Black can set up a blockade.',
   ['a4a5','The pawns advance together, keeping each other safe.'],'g8f8',
   ['a5a6','A pawn this far up ties a black piece to stopping it.'],'e6d5',
   ['b4b5','The second pawn joins in, and the knight runs short of squares.']),
  M(race,'Your pawns are racing a knight. Which move gives it the hardest job?',['b4b5'],
   'Push with a threat against the knight, so that it cannot rest and take a pawn.',
   'b5 hits the knight and drives it to the edge. Waiting lets it gobble a pawn, and then the piece is worth more.'),
  L(back,'You are Black with the bishop. Cut the pawn group down.',
   ['d6b4','Take a pawn while it is not protected. Two pawns are far easier to stop than three.'],'g1f1',
   ['g8f8','The king heads towards the queenside to help the bishop.'],'f1e2',
   ['b4d6','The bishop drops back to a safe square and watches the passers.']),
  M(king,'You are Black and the pawns are coming. Which piece must hurry over?',['g8f8'],
   'A bishop alone covers only one colour of square. Think which piece can cover the other.',
   'Kf8 sends the king to help blockade. Moving kingside pawns first lets the passers run through.'),
  C(sac,'Should White give a bishop for the b5 pawn to start an attack?',['Bxb5','a3','Nxe6'],1,'Black has developed soundly, so a pawn or two and a vague attack are not enough for a bishop. Prepare first.'),
  C(roll,'When are the three pawns usually better than the piece?',['In a crowded middlegame','When they are passed, connected and supported','When they are doubled'],1,'Passed pawns that move together grow in strength. Scattered or blocked pawns do not.'),
 ]);
};

// ---------- Time against material ----------
const gambit=()=>{
 const qid='rn1q1rk1/pbppbppp/1p2pn2/8/2PP4/5NP1/PP2PPBP/RNBQ1RK1 w - - 5 7';
 const nf5='rn1q1rk1/pb1pbppp/1pp5/3n4/7N/6P1/PP2PPBP/RNBQ1RK1 w - - 0 10';
 const mar='r1bq1rk1/2ppbppp/p1n2n2/1p2p3/4P3/1BP2N2/PP1P1PPP/RNBQR1K1 b - - 0 8';
 const ev='r1bqk1nr/pppp1ppp/2n5/4p3/1bB1P3/5N2/P1PP1PPP/RNBQK2R w KQkq - 0 5';
 const mor='r1bqkbnr/1p3ppp/p1npp3/8/2B1P3/2N2N2/PP3PPP/R1BQ1RK1 w kq - 0 8';
 return unit('strategy-b-gambit','A pawn for open lines','offer a pawn only when you get lines, time or squares for it',[
  S(qid,'A gambit gives a pawn on purpose. You must get something for it quickly: open lines, extra developing moves or a strong square. Here the d-pawn can be offered.',{arrows:['d4d5','f3h4']}),
  L(qid,'Offer the d-pawn and use what it opens.',
   ['d4d5','The pawn gives itself up to blunt the bishop on b7 and open lines.'],'e6d5',
   ['f3h4','The knight heads for f5 and opens your bishop on g2.'],'c7c6',
   ['c4d5','Take on d5, so that Black has to spend a piece to win the pawn back.']),
  M(nf5,'Your pawn is still gone. What do you get for it now?',['h4f5'],
   'Look for a square near the black king that no black pawn can easily challenge.',
   'Nf5 plants a knight by the king. That is what the pawn bought. Slow moves let Black unwind a pawn ahead.'),
  L(mar,'You are Black. Give a pawn for a long lead in activity.',
   ['d7d5','Open the centre while White’s queenside pieces are still at home.'],'e4d5',
   ['f6d5','Your knight takes an active central post.'],'f3e5',
   ['c6e5','Trade knights, so the white rook has to come out where you can chase it.'],'e1e5',
   ['c7c6','Your knight is secure, and White’s pieces are slow to come out.']),
  L(ev,'White has given a wing pawn. Now collect the payment: centre and time.',
   ['c2c3','The bishop must move again, and you gain a tempo.'],'b4a5',
   ['d2d4','Now you have the centre and open diagonals for your bishops.'],'e5d4',
   ['e1g1','Your king is safe first, and your pieces come out faster than Black’s.']),
  T(mar,'If Black gives a pawn here, White’s queenside lags. Tap the knight still at home there.',['b1'],'Taking the pawn costs White time, while the knight on b1 and the bishop behind it still wait.'),
  C(mor,'White has given a pawn for activity. Which move keeps the pressure?',['Qe2','Bxe6','Ng5'],0,'Qe2 brings another piece into play and frees d1 for a rook. Bxe6 gives a bishop for one pawn, and h6 sends the knight on g5 straight back.'),
  C(qid,'What must a gambit give you?',['A guaranteed win','Something you can use soon, such as time or lines','A better pawn structure always'],1,'If you cannot name what you got for the pawn, you have simply lost it.'),
 ]);
};

const change=()=>{
 const las='r1b1r1k1/1pp1n1pp/p1pb1p2/8/4PP2/1NN5/PPP3PP/R1B2RK1 w - - 0 12';
 const nim='r1bqk2r/pp1p1ppp/2n1pn2/2p5/1bPP4/2NBPN2/PP3PPP/R1BQK2R b KQkq - 3 6';
 const ros='r1bqkbnr/pp1ppp1p/2n3p1/1Bp5/4P3/5N2/PPPP1PPP/RNBQK2R w KQkq - 0 4';
 const stn='r1b2rk1/1p1nq2p/2pb4/3PN1p1/p2P1p2/2P3P1/P1Q2PBP/R1B1R1K1 b - - 0 17';
 return unit('strategy-b-change','Swap one advantage for another','give up the bishop pair, a square or a pawn to gain something bigger',[
  S(las,'Advantages can be traded. White can push f5, handing Black the e5 square, to cramp the queenside bishop and take the e6 square for a knight.',{arrows:['f4f5'],marks:['e5','e6']}),
  T(las,'Tap the square Black gets if the f-pawn advances to f5.',['e5'],'No white pawn can cover it any more. That is the price of f5, so White must get more in return.'),
  L(las,'Give up a square and gain space and a bind.',
   ['f4f5','The pawn takes e6 away from the bishop on c8 and makes a home for a knight there.'],'b7b6',
   ['c1f4','Offer to trade off the piece that could use e5.'],'d6f4',
   ['f1f4','The rook takes over and guards your e-pawn, and your bind stays.']),
  L(nim,'You are Black. Give up the bishop pair for a target.',
   ['b4c3','The bishop goes so that White’s c-pawns become doubled.'],'b2c3',
   ['d7d6','Put a pawn on d6 and get ready to close the centre.'],'e3e4',
   ['e6e5','The centre is closing, and closed positions tend to suit knights more than bishops.']),
  L(ros,'Trade your bishop to spoil Black’s pawns.',
   ['b5c6','Give the bishop for the knight and double the c-pawns.'],'b7c6',
   ['e1g1','Black has the two bishops, you have the better pawns and quicker development.']),
  M(stn,'You are Black. Your knight or theirs: which swap gets your bishop going?',['d7e5'],
   'Trade off the piece that dominates your game, even if the pawn structure changes.',
   'Nxe5 swaps your knight for theirs. After dxe5 your bishop goes to c5, aiming at the f2 pawn near White’s king.'),
  C(las,'White wants to change the structure. Which pawn move works?',['f5','e5','g4'],0,'f5 gets space and e6 for the square given up. The other pushes give something away with no clear return.'),
  C(nim,'What should you ask before giving up an advantage?',['Is it the bigger advantage I am getting?','Can I swap the queens at once?','Does it give check?'],0,'Name what you give and what you get. If you cannot name the second, keep what you have.'),
 ]);
};

const lead=()=>{
 const op='r1bqkb1r/ppp2ppp/2n5/3p4/2Bpn3/5N2/PPP2PPP/RNBQR1K1 w kq - 0 7';
 const early='rn1qkb1r/ppp2ppp/5n2/4p3/2B1P3/5Q2/PPP2PPP/RNB1K2R w KQkq - 2 7';
 const ef='r1bqr1k1/pppp1ppp/2n2n2/8/1b2P3/2N3Q1/PPPB1PPP/2KR1BNR b - - 10 8';
 const nd='r1b1kb1r/ppqp1ppp/2n1p3/8/2B1P1n1/2N2N1P/PP2QPP1/R1B2RK1 b kq - 0 9';
 return unit('strategy-b-lead','Use a lead before it fades','turn extra developed pieces into something before the other side catches up',[
  S(op,'White has castled and a rook already faces the black king. A lead like this fades fast, because each quiet move lets the other side catch up.',{marks:['e1','e8']}),
  T(op,'Tap the two black bishops still on their starting squares.',['c8','f8'],'They do not yet help, and Black cannot castle until the one on f8 has moved.'),
  L(op,'Open lines and bring new pieces out with threats.',
   ['c4d5','The bishop takes a pawn and opens the way to attack the knight on e4.'],'d8d5',
   ['b1c3','A new piece hits the queen. If the d4 pawn takes it, your queen takes theirs.'],'d5a5',
   ['c3e4','You win back the piece, and your rook and knight are ready on the e-file.']),
  M(early,'White has pieces out and Black has not. Find the move that asks two questions.',['f3b3'],
   'Aim your queen at two weak points at once, so that Black cannot develop calmly.',
   'Qb3 attacks f7 along with your bishop, and b7 too. Castling is good but lets Black settle.'),
  L(ef,'You are Black with the better developed army. Break the centre open.',
   ['f6e4','The knight takes a centre pawn, using the rook on the e-file behind it.'],'c3e4',
   ['e8e4','The rook takes back and stands on an open line.'],'d2b4',
   ['e4b4','Win back the piece and keep a pawn extra.']),
  M(nd,'You are Black. White just pushed a pawn at your knight. What do you do?',['c6d4'],
   'Do not retreat at once. Look for a move that attacks something bigger.',
   'Nd4 hits the queen and the knight on f3 together. Moving the attacked knight away gives White time to finish developing.'),
  C(op,'What should you do with a lead in development?',['Swap pieces to keep it safe','Open the position and attack before they finish','Wait and improve slowly'],1,'A lead is time. Open lines let your extra pieces use it, while closed positions and swaps give it back.'),
 ]);
};

// ---------- The positional exchange sacrifice ----------
const dark=()=>{
 const bol='rqrb2k1/5pp1/p2pbn1p/1p2p3/1P2P3/P1N3QP/2PBBPP1/R3R1K1 b - - 8 19';
 const naj='2rr2k1/1p3pp1/pq1b1n1p/4p3/6b1/RNN2B1P/1PP2PP1/2QR2K1 w - - 0 22';
 const blk='5rk1/p2n1ppp/q1B1b3/1Rn5/2P5/4Q2P/5PP1/2R3K1 w - - 4 14';
 return unit('strategy-b-dark','A rook for the key piece','give a rook for a bishop or knight that holds the other side together',[
  S(bol,'Giving a rook for a bishop or knight is called an exchange sacrifice. It can be right with no attack at all, if that piece holds the squares that matter.',{marks:['c3','e4','d5']}),
  T(bol,'Tap the white knight that guards both e4 and d5.',['c3'],'It stands on a dark square and keeps your pawns and pieces out of the centre.'),
  L(bol,'Black to move. Take out the knight and use what it was guarding.',
   ['c8c3','The rook gives itself for the knight that held the centre.'],{r:'g3c3',say:'With that knight gone, nothing defends the e4 pawn.'},
   ['f6e4','Your knight takes a centre pawn and jumps to a strong square.'],'c3d3',
   ['f7f5','The pawn supports the knight, and your centre pawns can roll.']),
  T(naj,'Tap the black bishop that looks after the dark squares.',['d6'],'It guards the dark squares and shields the d-file. The other black bishop moves on light squares.'),
  L(naj,'White to move. Give the rook for that bishop and collect.',
   ['d1d6','The rook takes the bishop that held Black’s position together.'],'b6d6',
   ['h3g4','Now you take the other bishop too, so two bishops have gone for one rook.']),
  M(blk,'Your c-pawn cannot move. What would you give to free it?',['b5c5'],
   'Something stands directly in front of your passed pawn. Ask what it is worth to you to remove it.',
   'Rxc5 removes the knight that was stopping the pawn. Taking the other knight first leaves the blocker in place.'),
  C(bol,'When can a rook for a bishop or knight be right without an attack?',['When it was the only piece holding their position','Whenever the piece is near your king','Only when you are losing'],0,'The piece you take must be worth more here than its points, and you must see what you gain afterwards.'),
 ]);
};
const hold=()=>{
 const main='2rr2k1/pp2qppp/1n2bn2/3P4/8/2N2B2/PP2QPPP/2RR2K1 b - - 0 1';
 const two='1q4k1/pp3ppp/4b1n1/8/2nQ4/5B2/P4PPP/2R3K1 w - - 0 8';
 const cz='2bqk2r/3nbp1p/p2p2p1/2pPp2n/1rB1P3/P1N1B1PP/1P2QP2/R4KNR b k - 0 14';
 return unit('strategy-b-hold','The exchange sacrifice in defence','give back a rook to stop a passed pawn or a strong piece, then block',[
  S(main,'White’s pawn on d5 is passed and looks dangerous. Sometimes the best defence is to give a rook for a knight, then stop the pawn with pieces that are hard to shift.',{marks:['d5','c3']}),
  T(main,'Tap the white knight that defends the passed pawn.',['c3'],'The bishop on f3 helps too, but removing the knight leaves the pawn short of friends.'),
  L(main,'Black to move. Give the rook and leave a knight on the blocking square.',
   ['c8c3','The rook takes the knight that held up the d5 pawn.'],'c1c3',
   ['b6d5','Your knight takes the pawn and stands on d5, where it cannot be pushed by a pawn.'],'c3d3',
   ['d8d7','The rook guards your seventh rank and backs up the knight.']),
  L(two,'White is under pressure. Give the rook to remove two attackers.',
   ['c1c4','The rook takes the knight that had dug in near your queen.'],'e6c4',
   ['d4c4','The queen takes the bishop, so two pieces have gone for your rook.']),
  L(cz,'Black is cramped and the rook on b4 is attacked. Do not simply run.',
   ['b4c4','The rook takes White’s strong bishop instead of retreating.'],'e2c4',
   ['f7f5','Now your pawns can break out, with the light-squared bishop gone.']),
  C(main,'What do you need before a defensive exchange sacrifice?',['A blocking square your piece can keep','A check next move','A queen swap'],0,'The rook is worth giving if the piece that stays behind shuts the position. Without that square it is just a loss.'),
  T(two,'Tap the black knight that has pushed forward into White’s camp.',['c4'],'A piece this far forward, supported by the bishop, is worth a rook to remove when your position is squeezed.'),
 ]);
};

// ---------- sections ----------
export default {sections:[
 {id:'strategy-b-trade',title:'Trade the right pieces',level:4,units:[badbishop(),guard(),keep()]},
 {id:'strategy-b-block',title:'Blockade',level:4,units:[blockade(),unblock()]},
 {id:'strategy-b-files',title:'Open files',level:4,units:[file(),outpost()]},
 {id:'strategy-b-prevent',title:'Stop it before it starts',level:4,units:[ask(),freeing(),ready()]},
 {id:'strategy-b-odd',title:'Uneven trades',level:5,units:[twominor(),tworooks(),three()]},
 {id:'strategy-b-dynamic',title:'Time against material',level:5,units:[gambit(),change(),lead()]},
 {id:'strategy-b-exchange',title:'The positional exchange sacrifice',level:5,units:[dark(),hold()]},
]};
