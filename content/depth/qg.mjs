// Common sidelines and traps for one opening. Lines are added after the older ones, with their bites.
export default {
 lines:[
  {name:"Albin: dodging the Lasker trap",pgn:`d4 {Claims the centre with a pawn the queen already protects.} d5 c4 {Attacks d5 from the side.} e5 {The Albin Counter-Gambit.} dxe5 {Takes the pawn: the gambit is Black's to justify.} d4 Nf3 {The safe move. e3 here walks into the Lasker trap.} Nc6 a3 {Stops ...Bb4+.} a5 {Black stops b4.} g3 {The bishop is heading for g2.}`},
  {name:"Avoiding the Elephant trap",pgn:`d4 {Claims the centre with a pawn the queen already protects.} d5 c4 {Attacks d5 from the side.} e6 Nc3 {Develops the knight and adds a second attacker to d5.} Nf6 Bg5 {Pins the knight on f6, which was guarding d5.} Nbd7 {It looks as if d5 can be won.} e3 {Calm and right. Taking twice on d5 would lose a piece.} c6 cxd5 {Trades on d5 to fix the pawns, now that your pieces are ready.} exd5 Bd3 {The bishop finds its best diagonal, pointing towards h7.} Be7 Qc2 {The queen joins the bishop in aiming at h7.} O-O Nf3 {Develops the knight and gets ready to castle.} Re8 O-O {King safe and rooks connected, with your pieces all out.}`},
  {name:"Against the Baltic 2...Bf5",pgn:`d4 {Claims the centre with a pawn the queen already protects.} d5 c4 {Attacks d5 from the side.} Bf5 {The Baltic. The bishop comes out and d5 is left loose.} cxd5 {Takes the loose pawn on d5, which the bishop left behind.} Bxb1 {Black swaps first rather than just lose the pawn.} Qa4+ {Check before taking back.} c6 dxc6 {Takes on c6 and attacks b7 with the pawn.} Nxc6 Rxb1 {You are a pawn ahead. If ...Qxd4, trade queens and enjoy your two bishops.}`},
  {name:"Against the Marshall 2...Nf6",pgn:`d4 {Claims the centre with a pawn the queen already protects.} d5 c4 {Attacks d5 from the side.} Nf6 {It looks natural, but the knight will get chased.} cxd5 {Takes d5: the pawn is free to claim and the knight gets chased.} Nxd5 Nf3 {Develops the knight and helps to prepare e4, which will hit the knight.} Bf5 Nbd2 {Prepares e4.} Nf6 Qb3 {Attacks b7.} Qc8 g3 {The bishop will go to g2 on the long diagonal.}`},
  {name:"Against the Tarrasch 3...c5",pgn:`d4 {Claims the centre with a pawn the queen already protects.} d5 c4 {Attacks d5 from the side.} e6 Nc3 {Develops the knight and adds a second attacker to d5.} c5 {The Tarrasch. Black accepts a lone d-pawn for free pieces.} cxd5 {Takes d5 at once, leaving Black with a lone d-pawn.} exd5 Nf3 {Develops the knight and guards d4 against the pawn on c5.} Nc6 g3 {The bishop will aim at d5.} Nf6 Bg2 {The bishop takes the long diagonal, pointing towards d5.} Be7 O-O {Castles before going after the weak pawn.} O-O Bg5 {Attacks a defender of d5.}`},
  {name:"Queen's Gambit Accepted: 3...Be6",pgn:`d4 {Claims the centre with a pawn the queen already protects.} d5 c4 {Attacks d5 from the side.} dxc4 e3 {Opens your bishop's line to c4 to win the pawn back.} Be6 {Black tries to hold the pawn.} Nf3 {Develops, guards d4 and eyes g5, where the knight can hit the bishop.} Nf6 Nc3 {Develops the knight and adds pressure while Black holds on to the pawn.} c6 Ng5 {Goes after the bishop.} Bg4 f3 {Blocks the attack on your queen and hits the bishop.} Bc8 Bxc4 {The pawn is back and you are ahead in development.} e6`}
 ],
 units:[
  {"title":"Against the Albin","goal":"take, then develop with Nf3 and a3","line":"Albin: dodging the Lasker trap","plies":[3,11]},
  {"title":"Elephant trap: stay safe","goal":"play e3 and leave d5 alone","line":"Avoiding the Elephant trap","plies":[7,13]},
  {"title":"Elephant trap: finish developing","goal":"complete the Exchange setup","line":"Avoiding the Elephant trap","plies":[14,19]},
  {"title":"Against the Baltic","goal":"take on d5 and check on a4","line":"Against the Baltic 2...Bf5","plies":[3,11]},
  {"title":"Against 2...Nf6","goal":"take on d5 and prepare e4","line":"Against the Marshall 2...Nf6","plies":[3,9]},
  {"title":"2...Nf6: keep pushing","goal":"press b7 and finish developing","line":"Against the Marshall 2...Nf6","plies":[10,13]},
  {"title":"Against the Tarrasch","goal":"trade on d5 and fianchetto","line":"Against the Tarrasch 3...c5","plies":[5,11]},
  {"title":"Tarrasch: press d5","goal":"castle and play Bg5","line":"Against the Tarrasch 3...c5","plies":[12,17]},
  {"title":"Meeting 3...Be6","goal":"chase the bishop with Ng5","line":"Queen's Gambit Accepted: 3...Be6","plies":[5,11]},
  {"title":"3...Be6: win it back","goal":"use f3 and recover the pawn","line":"Queen's Gambit Accepted: 3...Be6","plies":[12,16]}
 ],
 quizzes:[
  {"fen":"rnbqkbnr/ppp2ppp/8/4P3/2Pp4/8/PP2PPPP/RNBQKBNR w KQkq - 0 4","ask":"Black pushed to d4. Which move is safe?","options":["e3","Nf3","Qb3"],"answer":1,"why":"Nf3 is safe. e3 allows ...Bb4+ and the Lasker trap."},
  {"fen":"r1bqkb1r/pppn1ppp/5n2/3p2B1/3P4/2N5/PP2PPPP/R2QKBNR w KQkq - 0 6","ask":"Can you win the d5 pawn?","options":["Nxd5","e3","Bxf6"],"answer":1,"why":"e3 keeps your edge. Nxd5 loses a piece to ...Nxd5 and, after Bxd8, ...Bb4+."},
  {"fen":"rn1qkbnr/ppp1pppp/8/3P4/3P4/8/PP2PPPP/RbBQKBNR w KQkq - 0 4","ask":"Black took your knight. What first?","options":["Nf3","Qa4+","d6"],"answer":1,"why":"Qa4+ comes first, with check, and you take back afterwards."}
 ],
 punish:[],
 targets:[
  {"fen":"rn1qkb1r/pp2pppp/2p1bn2/8/2pP4/2N1PN2/PP3PPP/R1BQKB1R w KQkq - 0 6","ask":"Tap the black piece your knight can go after with Ng5.","squares":["e6"],"why":"From g5 the knight attacks the e6 bishop."}
 ]
};
