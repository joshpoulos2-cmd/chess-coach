import { Chess } from 'chess.js';
// Moves are written in SAN here and turned into from-to form, checking each on the board.
const uci=(c,m)=>{const x=c.move(m);return x.from+x.to+(x.promotion||'')};
// F(moves) gives the position after real opening moves.
const F=(line)=>{const c=new Chess();for(const m of line.split(' '))c.move(m);return c.fen()};
const S=(fen,text,arrows,marks)=>({k:'show',fen,text,arrows,marks});
const L=(fen,ask,seq)=>{const c=new Chess(fen);return{k:'line',fen,ask,moves:seq.map(([m,t],i)=>i%2?{r:uci(c,m),...(t&&{say:t})}:{u:uci(c,m),why:t})}};
const M=(fen,ask,best,hint,why)=>({k:'move',fen,ask,best:best.map(m=>uci(new Chess(fen),m)),hint,why});
const C=(fen,ask,options,answer,why)=>({k:'choice',fen,ask,options,answer,why});
const T=(fen,ask,squares,why)=>({k:'tap',fen,ask,squares,why});
const W=' w - - 0 1', B=' b - - 0 1';

const time=[
{id:'attack-count',title:'Count attackers and defenders',can:'count attackers against defenders before you attack a square',bites:[
 S('r4rk1/ppq1bppp/2p1pn2/6B1/3P4/3B4/PPQ2PPP/R3R1K1'+W,'Before attacking h7, count. White has the bishop with the queen behind it. Black has the king and the f6 knight. Two against two.',['d3h7','f6h7']),
 T('r4rk1/pp1nqppp/4pn2/6B1/3P4/3B4/PPQ2PPP/4RRK1'+W,'Tap every black piece that guards the h7 pawn.',['g8','f6'],'The king and the f6 knight guard h7. The d7 knight and the queen do not reach it.'),
 M('r4rk1/pp2qppp/2p1b3/8/3P4/3B4/PPQ2PPP/R3R1K1'+W,'Count the attackers and defenders of h7. Then act.',['Bxh7+'],'Two of your pieces point at h7. How many black pieces guard it?','Bishop and queen against the king alone. The pawn falls.'),
 L('r4rk1/pp2qppp/2p1b3/8/3P4/3B4/PPQ2PPP/R3R1K1'+W,'Win the h7 pawn and keep it.',[
  ['Bxh7+','Two attackers, one defender. The bishop goes first and the queen backs it up.'],['Kh8'],
  ['Bf5','The bishop steps out of the king\'s reach, to a square your queen guards.'],['Bxf5'],
  ['Qxf5','You are a pawn up and your queen is close to the black king.']]),
 L('r4rk1/pp1bqppp/4pn2/8/3PN3/3B4/PPQ2PPP/R4RK1'+W,'h7 is guarded twice. Remove a defender first.',[
  ['Nxf6+','The knight on f6 was the second defender, so trade it off.'],['Qxf6'],
  ['Bxh7+','Now only the king guards h7.'],['Kh8'],
  ['Be4','The bishop comes back safely and now attacks the pawn on b7. You are a pawn up.']]),
 M('r4rk1/pp1nqppp/4pn2/6B1/3P4/3B4/PPQ2PPP/4RRK1'+W,'h7 looks guarded twice. Is one defender real?',['Bxh7+'],'Look at what stands behind the f6 knight.','The f6 knight is pinned by your g5 bishop. If it takes on h7, your bishop takes the queen.'),
 C('r1bq1rk1/ppp1bppp/2n1pn2/3p4/3P4/2NBPN2/PPP2PPP/R1BQK2R'+W,'h7 is attacked once and guarded twice. Best plan?',['Take on h7 with the bishop anyway','Castle and bring more pieces first','Move the king towards the centre'],1,'Bxh7+ is met by Nxh7, a bishop gone for one pawn. Finish developing, then count again.'),
 C('r2q1rk1/pp1bbppp/4pn2/6N1/3P4/3B4/PPQ2PPP/R1B2RK1'+W,'Three of your pieces aim at h7. Which move is right?',['Nxh7','Bxh7+','h3'],1,'Three attackers beat two defenders. With the bishop first, the knight stays on g5 for the next wave.'),
]},
{id:'attack-weak',title:'Spot a weak king',can:'spot the holes around a castled king and aim your pieces at them',bites:[
 S('5rk1/pq3p1p/4pBp1/3pP3/3P4/4Q3/PP3PPP/6K1'+W,'Black played g6 and has no dark-squared bishop. No black pawn can guard f6 or h6 now. Holes like these invite your pieces in.',undefined,['f6','h6']),
 T('r4rk1/pp2qp1p/2n1p1p1/3pP3/3P4/2N2Q2/PPP2PPP/R4RK1'+W,'Tap the two holes near Black\'s king that no black pawn can ever guard.',['f6','h6'],'With the g-pawn on g6 and the e-pawn on e6, no pawn can ever guard f6 or h6 again.'),
 L('5rk1/pq3p1p/4pBp1/3pP3/3P4/4Q3/PP3PPP/6K1'+W,'Use the hole on h6 and mate on g7.',[
  ['Qh6','The queen uses the hole and threatens mate on g7.'],['Rd8','Black has no way to guard g7.'],
  ['Qg7#','Your bishop guards the queen, so the king cannot take it.']]),
 L('r3r1k1/pp1q1p1p/4p1p1/3pP2Q/3P2N1/8/PP3PPP/4R1K1'+W,'Black has no dark-squared bishop. Make the holes count.',[
  ['Qh6','The queen settles next to the king, with the knight ready to jump to f6.'],['f5'],
  ['Nf6+','The knight lands in the hole with check and also attacks the queen.'],['Kh8'],
  ['Nxd7','The hole on f6 has won you the queen.']]),
 M('r2r2k1/pp3p1p/2n1p1pB/q2pP3/3P4/5Q2/PP3PPP/R4RK1'+W,'Your bishop is on h6. Which square does your queen want?',['Qf6'],'Threaten mate on g7 from a square no pawn can attack.','Qf6 threatens Qg7 mate and Black cannot stop it.'),
 C('r2q1rk1/pppb1p1p/2np1pp1/8/2BPP3/2N2Q2/PPP2PPP/R4RK1'+W,'What is the clearest weakness around Black\'s king?',['The rook still stands on f8','No black pawn can ever guard h6 again','The h-pawn has not moved yet'],1,'The g-pawn has gone to g6, so no pawn can guard h6: a permanent hole beside the king.'),
 C('1nb2rk1/pp3p1p/4p1p1/3p4/3P4/8/PPP2PPP/1NB1K2R'+' w K - 0 1','Black has holes on f6 and h6, but your pieces are at home. Plan?',['Bring pieces to the dark squares first','Give up a piece at once','Trade off the dark-squared bishop'],0,'A hole only matters when something can use it. Your dark-squared bishop is the piece to keep.'),
]},
{id:'attack-more',title:'Bring one more piece',can:'find the next piece to add when an attack stalls',bites:[
 S('r1r3k1/1b2qppp/p3p3/np1pP3/3P2Q1/3B1N2/P4PPP/R3R1K1'+W,'An attack with two pieces rarely breaks through. Look for the third. Here the f3 knight can reach g5.',['f3g5','d3h7']),
 L('r1r3k1/1b2qppp/p3p3/np1pP3/3P2Q1/3B1N2/P4PPP/R3R1K1'+W,'Black\'s knight is far from the king. Bring your pieces in.',[
  ['Bxh7+','The bishop opens the king while the black knight is far away.'],['Kxh7'],
  ['Qh5+','The queen arrives with check, so there is no time to defend.'],['Kg8'],
  ['Ng5','The third piece in the attack. Now Qh7+ is coming and f7 is attacked too.'],['Qe8'],
  ['Re3','One more. The rook is coming to f3 or h3.']]),
 L('r4rk1/ppq1ppb1/6p1/7n/3P4/2N1BP2/PPPQ4/2KR3R'+W,'Your h1 rook looks at the h-file. Bring up the rest.',[
  ['Rdg1','The other rook moves to the g-file, where you have no pawn. More pieces first, sacrifices later.'],['Qa5'],
  ['Bh6','The bishop joins and offers to trade off the king\'s best defender.']]),
 C('r1r3k1/1b2qpp1/p3p3/np1pP2Q/3P4/5N2/P4PPP/R3R1K1 w - - 2 3','The bishop is gone and your queen is on h5. Which move adds an attacker?',['a3','Ng5','Rac1'],1,'Ng5 adds an attacker. It joins the queen against h7 and f7.'),
 T('r4rk1/ppq1ppb1/6p1/7n/3P4/2N1BP2/PPPQ4/2KR3R'+W,'Tap each rook that can reach the g-file, where you have no pawn, in one move.',['d1','h1'],'Both rooks can reach g1. A file with none of your pawns on it, near the enemy king, is the road in.'),
 C('r1b2rk1/pp2qppp/2n1p3/8/3P4/3B1N2/PP3PPP/R2Q1RK1'+W,'Why does Bxh7+ fail here?',['The queen on e7 takes your knight when it comes to g5','Black can block the check with a knight','Your bishop was needed to guard d4'],0,'After Bxh7+ Kxh7 Ng5+, the queen on e7 simply takes the knight. Not enough pieces can join.'),
 C('1r3rk1/pb1nqpp1/1p2p2p/3pP3/3P2Q1/3B1N2/PP3PPP/2R1R1K1'+W,'Queen and bishop are aimed at the king. What next?',['Trade the queens','Bring a rook up to e3, heading for g3 or h3','Push the a-pawn two squares'],1,'A rook lift adds a third attacker without giving anything up.'),
]},
];
const castled=[
{id:'attack-f7',title:'The weak f7 and f2 squares',can:'attack the pawn that only the king guards, and know when the raid fails',bites:[
 S(F('e4 e5 Bc4 Nc6'),'Before castling, the f7 pawn is guarded only by the king. For White the same is true of f2. Early attacks aim there.',['c4f7'],['f7']),
 T(F('e4 e5 Bc4 Nc6'),'Tap the black pawn that only the king guards.',['f7'],'Every other black pawn is guarded by a piece other than the king. f7 has only the king.'),
 L(F('e4 e5 Nf3 Nc6 Bc4 Be7 d4 d6 dxe5 Nxe5 Nxe5 dxe5'),'Black has not castled. Use the queen and bishop against f7.',[
  ['Qh5','The queen attacks f7, backed by the bishop, and also attacks e5.'],['g6'],
  ['Qxe5','You win the pawn and attack the rook on h8.']]),
 L(F('e4 e5 Nf3 d6 Bc4 h6 Nc3 Bg4'),'The g4 bishop pins your knight. Move it anyway.',[
  ['Nxe5','You allow the bishop to take your queen because f7 is so weak.'],['Bxd1','Taking the queen is a mistake. Black should take your knight with the d6 pawn instead.'],
  ['Bxf7+','The bishop, guarded by your knight, drives the king forward.'],['Ke7'],
  ['Nd5#','Two knights and a bishop mate. This is known as Légal\'s mate.']]),
 M('r1bq1rk1/pppp1ppp/2n5/4P1N1/2B5/8/PPP2PPP/R2Q1RK1'+W,'Castling does not end the danger. Attack h7 and f7 at once.',['Qh5'],'One queen move makes two threats.','Qh5 threatens mate on h7, and f7 is attacked three times.'),
 C(F('e4 e5 Nf3 Nc6 Bc4 Nd4 Nxe5 Qg5'),'Both sides are raiding. Which move is right?',['Nxf7','Bxf7+','d3'],1,'Nxf7 allows Qxg2 and your king is the one in trouble. Bxf7+ comes with check first.'),
 M(F('e4 e5 Nf3 Nc6 Bc4 Bc5 c3 d6 d4 exd4 cxd4 Bb6 O-O Bg4 Qb3 Bxf3'),'Black has just taken your knight. Do not recapture yet.',['Bxf7+'],'There is a check that changes things first.','Bxf7+ comes first and drags the king out before you recapture on f3.'),
]},
{id:'attack-h7',title:'Queen and bishop against h7',can:'line up queen and bishop on h7 and remove the piece that guards it',bites:[
 S('r4rk1/pp2bppp/4pn2/q5B1/4Q3/3B4/PPP2PPP/R4RK1'+W,'Queen and bishop on one diagonal point at h7. Only the king and the f6 knight guard it, and your other bishop attacks the knight.',['e4h7','g5f6']),
 T('r4rk1/pp2bppp/4pn2/q5B1/4Q3/3B4/PPP2PPP/R4RK1'+W,'Tap the only black piece, apart from the king, that guards h7.',['f6'],'Take away the f6 knight and h7 has only the king to protect it.'),
 L('r4rk1/pp2bppp/4pn2/q5B1/4Q3/3B4/PPP2PPP/R4RK1'+W,'Remove the guard of h7.',[
  ['Bxf6','This removes the knight and threatens mate on h7.'],['Qh5','Recapturing on f6 would allow Qxh7 mate, so Black gives up material.'],
  ['Bxe7','You have now won Black\'s knight and dark-squared bishop.']]),
 M('r4rk1/pp2qppp/8/8/7Q/3B1N2/PP3PPP/6K1'+W,'The diagonal to h7 is open. Finish.',['Qxh7#'],'Your bishop guards a square next to the black king.','The bishop on d3 guards h7, so the king cannot take the queen.'),
 L('r1b2rk1/pp2qppp/2n1p3/8/2PP4/3B4/P1Q2PPP/R1B2RK1'+W,'The h7 pawn has no guard but the king. Take it safely.',[
  ['Bxh7+','Queen behind, bishop in front, one defender. The pawn is free.'],['Kh8'],
  ['Be4','The bishop steps back with your queen still supporting the diagonal.']]),
 M('r2q1rk1/pb1n1ppp/1p2p3/3pP3/3P4/3B4/PPQ2PPP/R1B2RK1'+W,'Count h7 and use the battery.',['Bxh7+'],'Which of your pieces is in front on the diagonal?','Bxh7+ wins a pawn and leaves the black king with less cover.'),
 C('r1bq1rk1/pppn1ppp/4p3/3pP3/3P4/3B1Q2/PPP2PPP/R1B2RK1'+W,'Why is Bxh7+ a mistake here?',['No third piece can follow up after the check','The d7 knight can capture on h7','Your queen is pinned'],0,'After Kxh7 and a queen check, nothing else reaches the king. You would be a piece for a pawn down.'),
]},
{id:'attack-knight',title:'Queen and knight',can:'mate with queen and knight, including the smothered mate',bites:[
 S('r4rk1/pp2qp1p/4p1p1/6N1/7Q/8/PP3PPP/6K1'+W,'A queen and a knight make a fierce pair. The knight reaches squares the queen cannot and can guard the queen right next to the king.',['g5h7','h4h7']),
 T('r4rk1/pp2qp1p/4p1p1/6N1/7Q/8/PP3PPP/6K1'+W,'Tap the white piece that lets your queen take on h7.',['g5'],'The knight on g5 guards h7, so the king cannot recapture.'),
 M('r1b2r1k/ppq1b1pp/4p3/5pNQ/8/3R4/PP3PPP/6K1'+W,'Black threatens things too. Move first.',['Qxh7#'],'Look at what your knight guards.','The g5 knight guards h7. Qxh7 is mate.'),
 L('5r1k/1p4pp/1q6/6N1/2Q5/8/PP3PPP/6K1'+W,'Smother the king with its own pieces.',[
  ['Nf7+','The knight checks. Black steps to g8, as taking with the rook allows a back-rank mate.'],['Kg8'],
  ['Nh6+','Double check from knight and queen. The king has to move.'],['Kh8'],
  ['Qg8+','The queen is given up to force the rook next to the king.'],['Rxg8'],
  ['Nf7#','The king is boxed in by its own rook and pawns. This is a smothered mate.']]),
 L('r4rk1/ppqb1ppp/4p3/8/4N2Q/3B4/PP3PPP/6K1'+W,'Use the knight to break the king\'s cover.',[
  ['Nf6+','A check that also opens your bishop\'s line to h7. If Black takes the knight or plays Kh8, Qxh7 is mate.'],['gxf6'],
  ['Qxh7#','The bishop on d3 now guards the queen on h7.']]),
 C('r1b2rk1/pp2qpp1/2n1p2p/3pP1N1/6Q1/3B4/PP3PPP/R4RK1'+W,'Your knight is attacked. Which move is right?',['Nf3','Bh7+','f4'],0,'No mate follows, so save the knight. An attack is not worth a free piece to the other side.'),
 C('5r1k/1p4pp/1q6/6N1/2Q5/8/PP3PPP/6K1'+W,'Which move starts a forced mate?',['Qc2','Qe2','Nf7+'],2,'Nf7+ starts the smothered mate. The queen moves give no check, so Black gets time to defend.'),
]},
{id:'attack-hfile',title:'Opening the h-file',can:'open the h-file and bring your queen and rooks down it',bites:[
 S('1r3r1k/pp2Nppp/8/7Q/8/3R4/PPq2PPP/6K1'+W,'A cleared h-file leads straight to a castled king. Here the e7 knight covers g8 and g6, and the queen can clear the way for the rook.',['d3h3','e7g6']),
 L('1r3r1k/pp2Nppp/8/7Q/8/3R4/PPq2PPP/6K1'+W,'Open the h-file with a sacrifice.',[
  ['Qxh7+','The queen is given up to drag the king onto the h-file.'],['Kxh7'],
  ['Rh3#','Rook on the h-file and knight on e7 finish it. This is Anastasia\'s mate.']]),
 L('r1b2rk1/pp2qp2/4pnp1/8/3P4/3B4/PPPQ1PP1/2KR3R'+W,'The h-file is already open. Use it.',[
  ['Qh6','The queen leads on the h-file and threatens mate.'],['Nh5'],
  ['Rxh5','The blocking knight goes, and the queen keeps its grip on the file.'],['f6'],
  ['Qh8+','The check drives the king out into the open.'],['Kf7'],
  ['Rh7+','The rook follows to the seventh rank with check.']]),
 T('r1bq1rk1/pp2ppbp/2np1np1/7P/3NP3/2N1BP2/PPPQ2P1/2KR1B1R'+W,'Tap the white pawn that can open the h-file now.',['h5'],'hxg6 trades it for the g-pawn and leaves the h-file to the rook.'),
 L('r1bq1rk1/pp2ppbp/2np1np1/7P/3NP3/2N1BP2/PPPQ2P1/2KR1B1R'+W,'Open the h-file, then go after the g7 bishop.',[
  ['hxg6','The pawn trade opens the h-file.'],['hxg6'],
  ['Nxc6','First trade off a knight that could help the defence.'],['bxc6'],
  ['Bh6','Offer to trade the bishop that guards the black king.']]),
 M('r4r2/pp2qpkp/4p1p1/3pP1N1/7Q/4R3/PP3PPP/6K1'+W,'The king stepped up to g7. Look at h7.',['Qxh7#'],'Your knight guards the square.','The king cannot take on h7 because the g5 knight guards it, and f8 is its own rook.'),
 C('r4rk1/pp2qpp1/4pnp1/8/3P3P/3B4/PPP1QPP1/2KR3R'+W,'What is the point of pushing h4 to h5?',['It trades pawns so a file opens for your rook','It defends your own king','It wins the knight by force'],0,'The pawn is there to be traded. An open file matters more than the pawn.'),
]},
{id:'attack-lift',title:'The rook lift',can:'swing a rook up and across to join an attack',bites:[
 S('1r3rk1/pb2qpp1/1p2p2p/3pP3/3P2Q1/3B4/PP3PPP/2R1R1K1'+W,'A rook stuck behind pawns can climb to the third rank and swing across. Here it can go e1, e3, then g3.',['e1e3','e3g3']),
 T('1r3rk1/pb2qpp1/1p2p2p/3pP3/3P2Q1/3B4/PP3PPP/2R1R1K1'+W,'Tap the square the e1 rook uses to reach the g-file.',['e3'],'From e3 the rook can swing to g3 or h3.'),
 L('1r3rk1/pb2qpp1/1p2p2p/3pP3/3P2Q1/3B4/PP3PPP/2R1R1K1'+W,'Bring a rook to the g-file, and the other one behind it.',[
  ['Re3','The rook steps up to the third rank.'],['Rbc8'],
  ['Rce1','The second rook takes its place behind the first.'],['Bc6'],
  ['Rg3','Queen and rook now line up against g7.']]),
 L('r4rk1/1b2qppp/pp2p3/3pP3/3P2Q1/3B4/PP3PPP/R3R1K1'+W,'Lift a rook towards h7.',[
  ['Re3','The third rank is open for the rook.'],['h6'],
  ['Rh3','The rook takes aim at the h6 pawn.'],['Kh8'],
  ['Qf4','The queen adds a second attacker on h6.']]),
 L('r4r1k/pp3p1p/4p2Q/q7/8/4R3/PP3PPP/6K1'+W,'You are a rook down, but the rook lift mates.',[
  ['Qf6+','Check first, so Black has no free move to hit back.'],['Kg8'],
  ['Rg3+','The rook swings to the g-file with check.'],['Qg5','Blocking with the queen is all that is left.'],
  ['Rxg5#','Mate. The rook lift was worth more than the extra black rook.']]),
 M('r4rk1/pp3p1p/4pQ2/q7/8/4R3/PP3PPP/6K1'+W,'Bring the rook across with force.',['Rg3+'],'Which file leads to the king?','Rg3+ leaves only a queen block on g5, and taking it is mate.'),
 C('1r3rk1/pb2qpp1/1p2p2p/3pP3/3P2Q1/3B4/PP3PPP/2R1R1K1'+W,'Why lift a rook before thinking about sacrifices?',['It trades off the rooks','It adds an attacker without giving anything up','It defends the d4 pawn for good'],1,'The more pieces near the king, the more likely a later sacrifice will work.'),
]},
];
// After(fen, moves) plays SAN moves from a position.
const After=(fen,line)=>{const c=new Chess(fen);for(const m of line.split(' '))c.move(m);return c.fen()};
const GG='r1bq1rk1/pppn1ppp/1n2p3/3pP3/1b1P4/2NB1N2/PPP2PPP/R1BQK2R w KQ - 0 8';
const TWO='r4rk1/pb2bppp/1pq1p3/2pp4/5P2/1P1BP3/PB1PQ1PP/R4RK1'+W;
const COLLE='rnbq1rk1/pp1nbppp/4p3/2ppP3/3P4/2PB1N2/PP1N1PPP/R1BQK2R w KQ - 0 1';
const QDEF='r1b2rk1/pp3ppp/2n1p3/q7/8/3B1N2/PPP2PPP/R2Q1RK1'+W;
const sacs=[
{id:'attack-greek',title:'The bishop sacrifice on h7',can:'give up a bishop on h7 and follow with knight and queen',bites:[
 S(GG,'Three things make this sacrifice work: your bishop can take h7, a knight can jump to g5 with check, and your queen can reach h5.',['d3h7','f3g5','d1h5']),
 T(GG,'After Bxh7+ Kxh7, tap the square your knight checks from.',['g5'],'Ng5+ is the point of the sacrifice. Your dark-squared bishop on c1 guards the knight.'),
 L(After(GG,'Bxh7+ Kxh7 Ng5+ Kg8'),'The bishop is gone and your knight is on g5. Finish if Black slips.',[
  ['Qh5','Mate is threatened on h7.'],['Re8','Making room for the king loses. Black had to give up the queen on g5.'],
  ['Qxf7+','The pawn that guarded g6 goes.'],['Kh8'],['Qh5+','The queen returns with check.'],['Kg8'],['Qh7+','Back to h7.'],['Kf8'],['Qh8+','The king is driven to e7.'],['Ke7'],
  ['Qxg7#','Mate. The queen checks along the seventh rank and no escape square is left.']]),
 L(GG,'This time Black\'s king comes forward to g6.',[
  ['Bxh7+','The same first blow.'],['Kxh7'],['Ng5+','Check again. Now the king tries g6.'],['Kg6'],
  ['h4','The h-pawn joins and threatens h5 with check.'],['f5'],['h5+','The pawn drives the king back.'],['Kh6'],
  ['Nxe6+','The knight moves away and uncovers check from the c1 bishop. It also attacks the d8 queen.']]),
 L('rnbq1rk1/pppnbppp/4p3/3pP3/3P3P/2NB1N2/PPP2PP1/R1BQK2R w KQ - 0 1','Your pawn is already on h4. That makes the sacrifice stronger.',[
  ['Bxh7+','The bishop opens the king.'],['Kxh7','Black accepts the bishop.'],['Ng5+','The knight checks, guarded by pawn and bishop.'],['Bxg5','A mistake: taking the knight opens the h-file for your rook.'],
  ['hxg5+','Check from the rook on h1.'],['Kg8'],['Qh5','Mate is threatened on h8.'],['f5'],['g6','The pawn takes f7 away from the king. Qh8 mate is coming.']]),
 M('r1bq1rk1/pp1nbppp/2n1p3/3pP3/3p3P/2PB1N2/PP3PP1/RNBQK2R w KQ - 0 1','Black has just taken on d4. Do not take back yet.',['Bxh7+'],'Check your three ingredients: h7, g5 and h5.','The pawn on h4 supports the knight on g5, so Bxh7+ is strong here.'),
 C(GG,'Which defender would have stopped this sacrifice?',['A black knight on f6','A black pawn on a6','A black rook on b8'],0,'A knight on f6 guards h7 and covers h5, so the queen cannot follow.'),
]},
{id:'attack-greek-fail',title:'When the h7 sacrifice fails',can:'see the defences that refute a bishop sacrifice on h7',bites:[
 S('rnbq1rk1/pp3ppp/4pn2/2b5/8/2NB1N2/PPP2PPP/R1BQK2R w KQ - 0 1','Before sacrificing on h7, look for a knight on f6, a queen that can reach g5, and a king that can run.',['f6h7'],['f6']),
 T('rnbq1rk1/pp3ppp/4pn2/2b5/8/2NB1N2/PPP2PPP/R1BQK2R w KQ - 0 1','Tap the black piece that makes Bxh7+ a mistake here.',['f6'],'The f6 knight simply takes on h7. No check on g5 follows.'),
 L(After(QDEF,'Bxh7+'),'You are Black. White has just taken on h7. Refute it.',[
  ['Kxh7','Take the bishop. Your queen is ready for what comes next.'],['Ng5+','White is still trying, but there is not enough behind this check.'],
  ['Qxg5','The queen reaches g5 along the fifth rank. You have won two pieces for only a pawn.']]),
 L(After(COLLE,'Bxh7+'),'You are Black. Take the bishop and meet the knight check.',[
  ['Kxh7','Accept it. Your dark-squared bishop guards g5.'],['Ng5+','White needs this knight to keep the attack going.'],
  ['Bxg5','The bishop removes the knight.'],['Qh5+'],
  ['Kg8','The king steps back to safety. White has given up two pieces for very little.']]),
 C(QDEF,'Why does Bxh7+ fail here?',['The queen can take your knight on g5','Black can block the check','Your rook is hanging'],0,'After Kxh7 and Ng5+, the queen on a5 captures the knight along the rank.'),
 C(COLLE,'Why is this h7 sacrifice bad?',['Black\'s e7 bishop guards g5','Black has a knight on f6','Your queen cannot reach h5'],0,'The bishop on e7 takes the knight when it arrives on g5.'),
 C(QDEF,'What should White do here instead?',['Sacrifice on h7 anyway','Keep developing and improve the pieces','Jump to g5 with the knight at once'],1,'With no sound sacrifice, make your position better and wait for a real chance.'),
]},
{id:'attack-rxh7',title:'Rook sacrifices and h-file mates',can:'give up a rook on the h-file to force mate',bites:[
 S('r4rk1/pp2qpp1/4p3/6N1/8/2Q4R/PP3PPP/6K1'+W,'A rook sacrifice on h8 or h7 drags the king onto the h-file so the queen can arrive with check.',['h3h8','c3h3']),
 L('5rk1/ppp2pp1/6P1/8/8/8/PPP5/2KQ3R'+W,'Your pawn on g6 makes this mate possible.',[
  ['Rh8+','The rook drags the king into the corner and clears the h-file behind it.'],['Kxh8'],
  ['Qh5+','The queen arrives right next to the king.'],['Kg8'],
  ['Qh7#','The g6 pawn guards the queen. This is Damiano\'s mate.']]),
 L('r4rk1/pp2qpp1/4p3/6N1/8/2Q4R/PP3PPP/6K1'+W,'Same idea, with a knight instead of a pawn.',[
  ['Rh8+','The rook is given up to open the way.'],['Kxh8'],
  ['Qh3+','The queen swings along the third rank to the h-file with check.'],['Kg8'],
  ['Qh7#','The knight on g5 guards the queen.']]),
 T('5rk1/ppp2pp1/6P1/8/8/8/PPP5/2KQ3R'+W,'Tap the white pawn that will guard your queen on h7.',['g6'],'A pawn on g6 guards h7 and f7. It is worth more than a piece here.'),
 M('2r2rk1/pp2bp1p/4p1p1/q7/3B4/7R/PPP2PPQ/2K4R'+W,'Your bishop looks at h8. Break through.',['Rxh7'],'The h-file has your queen and both rooks.','Rxh7 threatens mate and Black can only delay it.'),
 M('r4rk1/ppq2ppp/2n1p3/3pP2Q/3P4/7R/PP3PP1/5BK1'+W,'Queen and rook share the h-file. Finish.',['Qxh7#'],'Which piece guards h7 from behind?','The rook supports the queen, so the king cannot take it.'),
 C('r1q2rk1/pp3ppp/4pB2/8/8/7R/PP3PPP/3Q2K1'+W,'Why does Rxh7 only draw here?',['Black can take the f6 bishop with the g-pawn first','Black can block with the queen on h6','Your queen cannot leave d1'],0,'After Rxh7 gxf6 the bishop is gone and you only have checks left.'),
 C('r4rk1/pp2qpp1/4p3/6N1/8/2Q4R/PP3PPP/6K1'+W,'Which move forces mate?',['Qd3','Rh8+','f4'],1,'Rh8+ makes the king capture on h8, then the queen comes to h3 with check.'),
]},
{id:'attack-e6f7',title:'Sacrifices on e6 and f7',can:'break open a king in the centre with a piece on e6 or f7',bites:[
 S('r1bqk2r/pp1nbppp/2p1pn2/6N1/2BP4/8/PPP1QPPP/R1B2RK1 w kq - 0 1','The pawns on e6 and f7 hold the centre king together. Knights and bishops aim there when the king has not castled.',['g5f7','g5e6']),
 T('r1bqk2r/pp1nbppp/2p1pn2/6N1/2BP4/8/PPP1QPPP/R1B2RK1 w kq - 0 1','Tap every black pawn the g5 knight attacks.',['e6','f7','h7'],'e6 and f7 are the soft spots next to the uncastled king.'),
 L('r1b1kb1r/1pqn1ppp/p2ppn2/6B1/2BNPP2/2N5/PPPQ2PP/2KR3R w kq - 0 1','Give a piece to open up the king.',[
  ['Bxe6','The bishop removes the pawn that shields the king.'],['fxe6'],
  ['Nxe6','The knight attacks the queen and g7 from deep inside.']]),
 L(F('e4 c6 d4 d5 Nc3 dxe4 Nxe4 Nd7 Ng5 Ngf6 Bd3 e6 N1f3 h6'),'Black has just attacked your knight. Answer on e6.',[
  ['Nxe6','The knight goes forward instead of back.'],['Qe7'],
  ['O-O','Castle first. If Black takes the knight now, your bishop checks on g6.'],['fxe6'],
  ['Bg6+','With h6 played and the f-pawn gone, no pawn can capture on g6.'],['Kd8'],
  ['Bf4','Both your bishops are out and the black king is stuck in the middle.']]),
 M('r1bqk2r/pp1nbppp/2p1pn2/6N1/2BP4/8/PPP1QPPP/R1B2RK1 w kq - 0 1','Which pawn should the knight hit?',['Nxf7'],'Look for the square only the king guards.','Nxf7 forks queen and rook. If the king takes, Qxe6+ follows.'),
 M('r1bqk2r/1p1nbppp/p2ppn2/8/2BNP3/2N5/PPP1QPPP/R1B2RK1 w kq - 0 1','Black has delayed castling. Punish it.',['Bxe6'],'Your bishop and knight both point at one square.','If fxe6, then Nxe6 attacks the queen and g7, with the black king stuck in the centre.'),
 C('r1bqkb1r/pp1n1ppp/2p1pn2/6N1/3P4/3B4/PPP2PPP/R1BQK1NR w KQkq - 0 1','Black\'s pawn is still on h7. Why is Nxe6 wrong?',['The h-pawn can capture on g6, so there is no bishop check','The e6 pawn is guarded by a knight','Your king is in the centre'],0,'After Nxe6 fxe6 Bg6+, the pawn on h7 simply takes the bishop.'),
]},
{id:'attack-jumps',title:'Knights to d5 and f5',can:'use a knight on d5 or f5 to break up the defence',bites:[
 S('r4rk1/pp1qbppp/4pn2/3p1N2/3P2Q1/8/PPP2PPP/R1B1R1K1'+W,'A knight on f5 guards g7 and e7. With a queen on the g-file, mate is often one move away.',['f5g7','g4g7']),
 M('r4rk1/pp1qbppp/4pn2/3p1N2/3P2Q1/8/PPP2PPP/R1B1R1K1'+W,'Use the knight on f5.',['Qxg7#'],'Which square does the knight guard?','The knight guards g7, so the queen mates there.'),
 L('r4rk1/1b2qppp/p3pn2/1p6/3N4/1BP3Q1/PP3PPP/R3R1K1'+W,'Jump to f5, even though a pawn guards it.',[
  ['Nf5','The knight threatens the queen and mate on g7.'],['exf5'],
  ['Rxe7','The pawn left the e-file, so your rook takes the queen.']]),
 L('r4rk1/1bq1bppp/pp2pn2/8/4PN2/1B4Q1/PBP2PPP/3RR1K1'+W,'A knight on d5 attacks queen and bishop.',[
  ['Nd5','The knight attacks both the queen and the e7 bishop.'],['Qxg3'],
  ['Nxe7+','A check first, before recapturing the queen.'],['Kh8'],
  ['hxg3','You have won a piece.']]),
 M('r4rk1/pp2qpp1/4pn1p/5N2/3P2Q1/8/PPP3PP/4R1K1'+W,'Black has moved the h-pawn. Is g7 safer?',['Qxg7#'],'Does anything but the king guard g7?','The knight still supports your queen on g7. Moving the h-pawn changed nothing.'),
 T('5rk1/pp2qpp1/4p2p/5N2/6Q1/8/PPP3PP/4R1K1'+W,'Tap the white piece that lets the queen mate on g7.',['f5'],'The f5 knight guards g7.'),
 C('r2q1rk1/1b2bppp/pn1ppn2/1p6/3NP3/1BN3Q1/PPP2PPP/R1B2RK1'+W,'Why is Nf5 wrong here?',['Black takes it and no real threat remains','The square f5 is guarded by a bishop','Your queen is attacked'],0,'After exf5 exf5 you are a knight down for a pawn and g7 is still safe.'),
]},
{id:'attack-two-bishops',title:'The double bishop sacrifice',can:'give up both bishops to strip a king of its pawns',bites:[
 S(TWO,'Two bishops aim at h7 and g7. Give up both, and the king loses that pawn cover, letting your queen and rook in.',['d3h7','b2g7']),
 T(TWO,'Tap the two black pawns your bishops can give themselves up for.',['g7','h7'],'Once g7 and h7 are gone, the king has only the f7 pawn in front of it.'),
 L(TWO,'Play the whole attack.',[
  ['Bxh7+','The first bishop takes the h-pawn.'],['Kxh7'],['Qh5+','The queen follows with check.'],['Kg8'],
  ['Bxg7','The second bishop takes the g-pawn and threatens mate.'],['Kxg7'],['Qg4+','Another check keeps the king busy.'],['Kh7'],
  ['Rf3','The rook comes to join. Rh3+ is the threat.']]),
 L(After(TWO,'Bxh7+ Kxh7 Qh5+ Kg8 Bxg7 f6'),'Black has declined the second bishop. Finish the attack.',[
  ['Rf3','The rook heads for g3 or h3.'],['Qe8'],['Qh8+','Check along the eighth rank.'],['Kf7'],['Qh7','The queen stays close. The bishop on g7 is guarded by it.']]),
 C(TWO,'Which move takes advantage of the two bishops?',['Rac1','Be5','Bxh7+'],2,'Both bishops point at the king and Black has no defender nearby, so strike now.'),
 C('r4rk1/pb1nbppp/1pq1p3/2p5/5P2/1P1BP3/PB2Q1PP/R4RK1'+W,'Why does the double sacrifice fail here?',['Black\'s queen and bishop aim straight at g2','Black has a knight on h5','Your queen cannot reach h5'],0,'The long diagonal is open. After Bxg7, Black plays Qxg2 mate.'),
 C(TWO,'What must you check before giving up both bishops?',['That you have more pawns','That your queen and rook can reach the king quickly','That the queens are still on their start squares'],1,'Two pieces are a huge price. Without fast support from queen and rook, the attack dies.'),
]},
];
const EOPEN='r1bqkb1r/pppp1ppp/2n5/8/2Bpn3/5N2/PPP2PPP/RNBQ1RK1 w kq - 0 1';
const EPIN='r1b1k2r/ppppqppp/2n2n2/8/1bB5/2N2N2/PPP2PPP/R1BQ1RK1 w kq - 0 1';
const centre=[
{id:'attack-open',title:'Open lines at a centre king',can:'open the e-file against a king that has not castled',bites:[
 S(EOPEN,'Black has not castled and the e-file is open. A rook on e1 would pin the e4 knight to the king.',['f1e1','e1e8']),
 T(EPIN,'A rook comes to e1. Tap the black piece it would pin to the king.',['e7'],'The queen on e7 stands between e1 and the king, with nothing else in the way after Re1.'),
 L(EOPEN,'Use the pin and open the centre.',[
  ['Re1','The rook pins the e4 knight to the king.'],['d5'],
  ['Bxd5','The bishop takes the pawn that guards the knight.'],['Qxd5'],
  ['Nc3','Your knight hits the queen, and the pinned e4 knight cannot capture it.'],['Qa5'],
  ['Nxe4','You get your piece back and the black king is still in the centre.']]),
 L(EPIN,'The queen stands in front of the king. Take advantage.',[
  ['Re1','The queen is pinned before Black can castle.'],['d5'],
  ['Rxe7+','Rook for queen is a great trade.'],['Nxe7'],
  ['Nxd5','Keep hitting while the pieces are loose.'],['Nexd5'],
  ['Bxd5','You have won a queen and Black has only a rook for it.']]),
 M('r1bqk2r/ppp2ppp/2n5/3np3/8/1P3N2/PBPPQPPP/RN3RK1 w kq - 0 1','Your queen is on the same file as the king. Which pawn can you take?',['Nxe5'],'Look at the e-file.','Nxe5 wins a pawn. If the c6 knight takes back, Qxe5+ wins your piece back with check.'),
 C('rnbqkbnr/pp3ppp/4p3/2ppP3/3P4/2P5/PP3PPP/RNBQKBNR b KQkq - 0 1','Why can both kings wait a little longer here?',['The centre pawns are locked, so no file runs to them yet','Kings are safe until move twenty','Queens cannot attack before castling'],0,'Attacking a centre king needs open lines. A locked centre keeps them shut.'),
 C(EOPEN,'What makes this a good moment to attack?',['Black has more pawns','The black king is in the centre and the e-file is open','Your queen is already next to the king'],1,'A king in the centre plus an open file is the signal to act quickly.'),
]},
{id:'attack-stuck',title:'Trap the king in the centre',can:'drag a king out, stop it castling and punish careless moves',bites:[
 S(F('e4 e5 Nf3 Nc6 Bc4 Nf6 Ng5 d5 exd5 Nxd5'),'A sacrifice can force the king to walk forward. It then cannot castle and your pieces come with check.',['g5f7','d1f3']),
 L(F('e4 e5 Nf3 Nc6 Bc4 Nf6 Ng5 d5 exd5 Nxd5'),'Drag the king out. This is the Fried Liver Attack.',[
  ['Nxf7','The knight forks queen and rook, and the king takes it.'],['Kxf7'],
  ['Qf3+','Check, and the d5 knight is attacked twice.'],['Ke6','The king steps forward to guard the knight.'],
  ['Nc3','A third attacker on d5.'],['Nb4'],
  ['O-O','Your king leaves the centre while the black king is stuck there.']]),
 L(F('e4 e5 Nf3 f6'),'The move f6 has weakened the king. Punish it.',[
  ['Nxe5','The knight is offered to open the diagonal to the king.'],['fxe5','Taking is a mistake. Qe7 was right.'],
  ['Qh5+','The diagonal is open.'],['Ke7'],
  ['Qxe5+','A pawn back with check.'],['Kf7'],
  ['Bc4+','The bishop joins with check.'],['d5'],
  ['Bxd5+','And again. The king is driven into the open.'],['Kg6'],
  ['Qg3+','Keep checking until your other pieces arrive.']]),
 L('rnbqkb1r/pppp1ppp/8/4N3/4n3/8/PPPP1PPP/RNBQKB1R w KQkq - 0 4','The e-file is opening. Set the trap.',[
  ['Qe2','The queen attacks the e4 knight and lines up on the king\'s file.'],['Nf6','Retreating loses the queen. Black had to play Qe7.'],
  ['Nc6+','The knight moves with discovered check and attacks the queen.'],['Be7'],
  ['Nxd8','You have won the queen.']]),
 M(F('e4 e5 Bc4 Bc5 Qh5 g6'),'Black attacked your queen. The king is still in the middle.',['Qxe5+'],'Look for a check that hits something else.','Qxe5+ checks the king and attacks the h8 rook at once.'),
 T(F('e4 e5 Bc4 Bc5 Qh5 g6'),'After Qxe5+, tap the black piece your queen will win.',['h8'],'The queen on e5 looks along the long diagonal to h8.'),
 C(F('e4 e5 Nf3 Nc6 Bc4 Nf6 Ng5 d5 exd5 Nxd5 Nxf7 Kxf7 Qf3+'),'Why does Black play Ke6?',['To guard the d5 knight a second time','To castle next move','To attack your bishop'],0,'The d5 knight is attacked twice. With queen and king both guarding it, Black keeps the piece for now.'),
]},
];

const BCOL='2kr3r/pp2qppp/2p2n2/8/1P6/2N2Q2/P1P2PPP/R4RK1 w - - 0 1';
const HRACE='r4rk1/pp1bppbp/3p1np1/q7/3NP2P/2N1BP2/PPPQ2P1/2KR3R w - - 0 1';
const G5='r2q1rk1/1b1nbppp/p2ppn2/1p6/3NPPP1/2N1BQ2/PPP4P/2KR1B1R w - - 0 1';
const opposite=[
{id:'attack-storm',title:'The pawn storm',can:'push pawns at a king when the two kings are on opposite sides',bites:[
 S(HRACE,'With kings on opposite sides, your kingside pawns can charge. They are not covering your own king, so they are free to go.',['h4h5','g2g4']),
 T(HRACE,'Tap the black pawn your h-pawn wants to meet.',['g6'],'A pawn that has stepped forward, like g6, gives your pawn something to trade with.'),
 L(HRACE,'Give up a pawn to open the files.',[
  ['h5','The pawn hits g6 at once.'],['Nxh5','Taking costs Black time and opens lines.'],
  ['g4','The second pawn pushes the knight back.'],['Nf6'],
  ['Bh6','Now trade the bishop that guards the black king.']]),
 L('r4rk1/pp1qppbp/3p1np1/8/3BP2P/2N2P2/PPPQ2P1/2KR3R w - - 0 1','Open the h-file and remove the guard.',[
  ['h5','The pawn leads the way.'],['Nxh5','Taking is a mistake: it lets your pieces in.'],
  ['Bxg7','Take off the defending bishop first.'],['Nxg7'],
  ['Qh6','The queen comes to the h-file.'],['f6'],
  ['Qxh7+','The king is driven out with check.']]),
 C('2rq1rk1/pp1bppbp/3p1np1/4n2P/3NP3/1BN1BP2/PPPQ2P1/2KR3R w - - 0 1','Your pawn has reached h5. Which move opens the attack?',['hxg6','a3','Kb1'],0,'hxg6 opens the h-file for your rook at once. Slow moves give Black time.'),
 C(HRACE,'Why not push the pawns in front of your own king too?',['Pawns cannot move backwards, and they are your shelter','It is against the rules','The queen would be trapped'],0,'Push on their side. Every pawn you move by your own king gives the other attack a target.'),
 C(HRACE,'What decides a race with opposite castling?',['Who has more pawns','Whose attack arrives first','Who trades bishops first'],1,'Both sides are attacking. A pawn or two matters far less than speed.'),
]},
{id:'attack-tempo',title:'Count the moves in a race',can:'gain time with threats and strike first when both kings are attacked',bites:[
 S(G5,'A pawn that attacks a piece gains time: your opponent usually has to deal with it before attacking you.',['g4g5','g5f6']),
 L(G5,'Attack with tempo.',[
  ['g5','The pawn hits the f6 knight.'],['b4','Black counterattacks your knight instead of retreating.'],
  ['gxf6','Take first. This half opens the g-file.'],['Nxf6'],
  ['Nd5','Your knight moves away with a threat of its own.']]),
 L('r4rk1/pp1qppbp/3p1np1/8/3BP3/2N2P2/PPPQ2PP/2KR3R w - - 0 1','Bring the pawns up one step at a time.',[
  ['g4','The g-pawn goes first and takes h5 and f5 from the knight.'],['Rfc8'],
  ['h4','The h-pawn comes up beside it.'],['b5'],
  ['h5','Now h5 arrives and hits g6.']]),
 M('2r2rk1/pp3ppp/8/6N1/7Q/1q6/P5PP/5R1K w - - 0 1','You could take the black queen. Is there better?',['Qxh7#'],'Check every check before every capture.','Mate comes first. It does not matter what else is attacked.'),
 M('5rk1/ppr2p1p/6pQ/8/8/2q4R/P4PPP/6K1 w - - 0 1','The black queen attacks your rook. Who is faster?',['Qxh7#'],'Look at h7 before saving the rook.','Your threat lands first, so there is nothing to defend.'),
 T('5rk1/ppr2p1p/6pQ/8/8/2q4R/P4PPP/6K1 w - - 0 1','Tap the black piece you can safely ignore.',['c3'],'The queen on c3 attacks your rook, but mate ends the game first.'),
 C(HRACE,'Say you mate in two moves and your opponent needs four. What now?',['Defend first to be safe','Trade queens','Carry on attacking'],2,'If your threat lands first and cannot be stopped, a defensive move only hands over time.'),
]},
{id:'attack-files',title:'Which files to open',can:'aim your pawns so that files open towards the enemy king',bites:[
 S(BCOL,'Black has castled long, so attack on that side. The b-pawn can hit c6 and open lines next to the king.',['b4b5','b5c6']),
 T(BCOL,'Tap the black pawn your b-pawn is aiming at.',['c6'],'A pawn on c6 is a hook. Pushing to b5 forces it to make a choice.'),
 L(BCOL,'Open lines on the queenside.',[
  ['b5','The pawn strikes at c6.'],['cxb5'],
  ['Nxb5','Your knight arrives on b5 and attacks a7 and c7, right by the king.']]),
 L('2rq1rk1/pp1bppbp/3p1np1/8/3NP1PP/2N1BP2/PPPQ4/2KR3R w - - 0 1','Here the king is on the other side. Push the h-pawn to open lines.',[
  ['h5','The h-pawn goes straight at g6.'],['Nxh5','Taking is a mistake: it opens more lines for you.'],
  ['gxh5','You have won a knight for a pawn, and your rooks can use the g-file.'],['Qa5'],
  ['Bh6','Trade off the bishop that guards the king.']]),
 M('2kr3r/ppp2ppp/2n1p3/1q6/P1P5/2N2Q2/5PPP/R4RK1 w - - 0 1','Your pawns have reached the black queen. Cash it in.',['axb5','cxb5','Nxb5'],'Something very big can be taken.','Taking on b5 wins the queen. With the a-pawn you also open the a-file for your rook.'),
 C(BCOL,'Black\'s king is on the queenside. Which pawns should attack?',['The g and h pawns','The a and b pawns','The d and e pawns only'],1,'Use the pawns on the side of their king, away from your own.'),
 C(HRACE,'Why is a pawn on g6 helpful to the attacker?',['It gives your h-pawn something to trade with','It blocks the black king forever','It cannot be defended'],0,'A moved pawn is a hook. Your pawn can trade on it and open a file.'),
]},
];

const NET='6k1/5p1p/6pB/8/8/6Q1/q4PPP/6K1 w - - 0 1';
const QUIET='r4rk1/pp3p1p/4pBp1/8/8/7Q/PPq2PPP/4R1K1 w - - 0 1';
const LOOSE='4rrk1/pp1q1ppp/8/b7/8/2QB4/PP3PPP/3RR1K1 w - - 0 1';
const finishing=[
{id:'attack-net',title:'Take away the escape squares',can:'count the flight squares of a king and close them before you check',bites:[
 S(NET,'Count where the king can go. The h6 bishop already covers f8, so one check along the back rank ends it.',['h6f8','g3b8'],['f8']),
 T(NET,'Tap the back rank square your bishop takes from the king.',['f8'],'The bishop on h6 covers f8. Without it, the king would have that square.'),
 M(NET,'The flight square is covered. Mate.',['Qb8#'],'Check along the eighth rank.','Qb8 is mate: the bishop covers f8 and g7, and the queen covers h8.'),
 M('7k/1R6/5N2/8/8/8/5r2/6K1 w - - 0 1','Rook and knight together. Find the mate.',['Rh7#'],'The knight can guard the rook.','The knight guards h7 and covers g8. This is the Arabian mate.'),
 L('6k1/pp3p1p/6p1/6N1/8/7Q/PPq2PPP/6K1 w - - 0 1','Mate in two. Mind the square f8.',[
  ['Qxh7+','The check drives the king to f8.'],['Kf8'],
  ['Qxf7#','The knight guards the queen.']]),
 L('r1r3k1/1b2qpp1/p3p1p1/np1pP1NQ/3P4/8/P4PPP/R3R1K1 w - - 0 1','Chase the king into the corner of the net.',[
  ['Qh7+','The knight guards the queen on h7.'],['Kf8'],
  ['Qh8#','Mate. The queen covers the eighth rank and Black\'s own pieces block the rest.']]),
 C(NET,'What should you work out before giving a check?',['Which squares the king could run to','How many pawns you have','Whether you can castle'],0,'A check is only strong if the answers to it are bad. Look at the flight squares first.'),
]},
{id:'attack-quiet',title:'Quiet moves in an attack',can:'find the calm move that threatens mate when checks lead nowhere',bites:[
 S(QUIET,'Not every attacking move is a check or a capture. A quiet move that sets an unstoppable threat is often stronger.',['h3h6','h6g7']),
 M('5rk1/pp1q1p1p/4pPp1/3p4/1n1P3Q/8/PP3PPP/4R1K1 w - - 0 1','There is no good check. Make a threat.',['Qh6'],'Your pawn on f6 guards one square by the king.','Qh6 threatens Qg7 mate, with the f6 pawn guarding the queen.'),
 T('5rk1/pp1q1p1p/4pPp1/3p4/1n1P3Q/8/PP3PPP/4R1K1 w - - 0 1','Tap the square where your queen wants to give mate.',['g7'],'The f6 pawn guards g7, so a queen there cannot be taken.'),
 L('r4rk1/pp1q1p1p/4pPp1/3p4/3P3Q/3R4/PP3PPP/6K1 w - - 0 1','Set the threat, then deliver it.',[
  ['Qh6','A quiet move. The threat is mate on g7.'],['e5'],
  ['Qg7#','Mate. The f6 pawn guards the queen.']]),
 L(QUIET,'Black has one annoying check. Stay calm.',[
  ['Qh6','The threat on g7 cannot be met.'],['Qxf2+','A last check before the end.'],
  ['Kxf2','Take the queen. There are no more checks that matter.'],['a6'],
  ['Qg7#','The f6 bishop guards the queen.']]),
 C(QUIET,'Why is Qh6 stronger than a check here?',['It wins a rook at once','It makes a threat on g7 that Black cannot meet','It moves the queen to safety'],1,'The threat does the work. A check now would only let the king or a piece improve.'),
 C('2q3k1/pp3p1p/6p1/8/8/8/PP3PPP/3Q2K1 w - - 0 1','When is a quiet move in an attack safe to play?',['When your opponent has no dangerous check or threat in reply','Only when you are a queen up','Never'],0,'Look at the checks and captures against you first. If they do no harm, take your time.'),
]},
{id:'attack-material',title:'Take the material instead',can:'cash in an attack for material when there is no mate',bites:[
 S(LOOSE,'An attack often loosens pieces elsewhere. If mate is not there, take what is free and keep your king safe.',['c3a5']),
 M(LOOSE,'The king has its pawns. What else is loose?',['Qxa5'],'Look across to the other side of the board.','Qxa5 simply wins a bishop. That is better than forcing things near the king.'),
 M('r1b2rk1/pp3p1p/2n1pBp1/8/8/3Q4/PPq2PPP/3R2K1 w - - 0 1','There is no mate yet. What is the sensible move?',['Qxc2'],'Is anything guarding the black queen?','Qxc2 takes the black queen. You do not need an attack once you are winning.'),
 L('6rk/pb3p1p/1p3N2/8/8/8/PP3PPP/3R2K1 w - - 0 1','Win material and keep the pressure.',[
  ['Nxg8','The knight takes the rook. You give a knight for it and come out ahead.'],['Kxg8'],
  ['Rd7','Your rook gets active and attacks the bishop on b7.']]),
 L('5r1k/6pp/7N/8/8/1Q6/q4PPP/6K1 w - - 0 1','No mate here. Take the queen and use the open king.',[
  ['Qxa2','The queen was loose. Take it.'],['gxh6'],
  ['Qb2+','Now the long diagonal is open, with check.'],['Kg8'],
  ['Qe5','The queen sits in the centre and watches the weak king.']]),
 C('5r1k/6pp/7N/8/8/1Q6/q4PPP/6K1 w - - 0 1','Which move is best?',['Qg8+','Qxa2','h3'],1,'Qg8+ gives your queen away: after Rxg8 and Nf7+, the black queen takes your knight.'),
 C(LOOSE,'Your attack has stalled. What is a good question to ask?',['Which enemy pieces are now undefended?','How can I sacrifice more?','Can my king join at once?'],0,'Pieces pulled towards the king leave others behind. Collect them.'),
]},
];
export default { id:'attack', name:'Attack and defence', blurb:'When to go for the king, how to break in, and how to finish.', sections:[
 {id:'attack-time',title:'Is it time to attack?',level:2,units:time},
 {id:'attack-centre',title:'The king in the centre',level:2,units:centre},
 {id:'attack-castled',title:'The castled king',level:2,units:castled},
 {id:'attack-sacrifices',title:'Classic sacrifices',level:3,units:sacs},
 {id:'attack-opposite',title:'Opposite-side castling',level:3,units:opposite},
 {id:'attack-finishing',title:'Finishing the attack',level:3,units:finishing},
]};
