// Common sidelines and traps for one opening. Lines are added after the older ones, with their bites.
export default {
 lines:[
  {name:"Milner-Barry: avoid the queen trap",pgn:`e4 e6 d4 d5 e5 c5 c3 Nc6 Nf3 Qb6 Bd3 {The Milner-Barry Gambit, with a trap in it.} cxd4 cxd4 Bd7 {Wait. Taking d4 at once loses your queen to Bb5+.} O-O Nxd4 {Now it is safe.} Nxd4 Qxd4 Nc3 a6 {Keeps White off b5.} Qe2 Ne7`},
  {name:"6.Be3: taking on b2",pgn:`e4 e6 d4 d5 e5 c5 c3 Nc6 Nf3 Qb6 Be3 {A mistake. b2 has lost its defender.} Qxb2 Nbd2 {Another mistake.} c4 {Gains space and keeps the f1 bishop off d3.} Rb1 Qxc3 Bxc4 dxc4 {You are a bishop and a pawn ahead.} O-O Nge7`},
  {name:"Winawer: 4.exd5",pgn:`e4 e6 d4 d5 Nc3 Bb4 exd5 {White lets go of the centre.} exd5 {Your c8 bishop is free now.} Bd3 Nc6 a3 Bxc3+ bxc3 Nge7`},
  {name:"Winawer: 4.Ne2",pgn:`e4 e6 d4 d5 Nc3 Bb4 Ne2 {Prepares a3 without doubled pawns.} dxe4 a3 Be7 {Step back. White still has to win the pawn back.} Nxe4 Nc6 Be3 Nf6`},
  {name:"Against 2.Nf3",pgn:`e4 e6 Nf3 d5 Nc3 Nf6 e5 Nfd7 d4 c5 {Hit the base of the pawn chain.} dxc5 Nc6 Bf4 Bxc5`},
  {name:"Against 2.Qe2",pgn:`e4 e6 Qe2 {This makes ...d5 less tempting.} c5 {Change plan and take space on the queenside.} Nf3 Nc6 g3 g6 Bg2 Bg7 O-O Nge7`}
 ],
 units:[
  {"title":"Do not grab yet","goal":"play ...Bd7 before taking on d4","line":"Milner-Barry: avoid the queen trap","plies":[10,14]},
  {"title":"Now take it","goal":"win the pawn and hold it","line":"Milner-Barry: avoid the queen trap","plies":[16,22]},
  {"title":"Grab on b2","goal":"take the pawn 6.Be3 leaves","line":"6.Be3: taking on b2","plies":[10,14]},
  {"title":"Keep what you took","goal":"play ...c4 and collect more","line":"6.Be3: taking on b2","plies":[14,20]},
  {"title":"Winawer exchange","goal":"recapture and develop","line":"Winawer: 4.exd5","plies":[6,14]},
  {"title":"Meet 4.Ne2","goal":"take on e4 and retreat","line":"Winawer: 4.Ne2","plies":[6,14]},
  {"title":"Meet 2.Nf3","goal":"reach your usual pawn break","line":"Against 2.Nf3","plies":[4,10]},
  {"title":"2.Nf3: recover the pawn","goal":"develop and take back on c5","line":"Against 2.Nf3","plies":[12,14]},
  {"title":"Meet 2.Qe2","goal":"switch to ...c5 and ...g6","line":"Against 2.Qe2","plies":[4,12]}
 ],
 quizzes:[
  {"fen":"r1b1kbnr/pp3ppp/1qn1p3/3pP3/3P4/3B1N2/PP3PPP/RNBQK2R b KQkq - 0 7","ask":"The d4 pawn is tempting. What is right?","options":["Nxd4","Bd7","h5"],"answer":1,"why":"...Bd7 first. After ...Nxd4 Nxd4 Qxd4, Bb5+ uncovers an attack on your queen."},
  {"fen":"r1b1kbnr/pp3ppp/1qn1p3/2ppP3/3P4/2P1BN2/PP3PPP/RN1QKB1R b KQkq - 4 6","ask":"White played Be3. What can you take?","options":["Qxb2","Nge7","a6"],"answer":0,"why":"...Qxb2 wins a pawn that the bishop no longer guards."},
  {"fen":"rnbqk1nr/ppp2ppp/4p3/3P4/1b1P4/2N5/PPP2PPP/R1BQKBNR b KQkq - 0 4","ask":"How should you take back?","options":["Qxd5","exd5","Bxc3+"],"answer":1,"why":"...exd5 keeps the game simple and frees your light bishop."}
 ],
 punish:[
  {"fen":"r1b1kbnr/pp3ppp/1qn1p3/2ppP3/3P4/2P1BN2/PP3PPP/RN1QKB1R b KQkq - 4 6","ask":"White left something loose. Take it.","best":["b6b2"],"before":"r1b1kbnr/pp3ppp/1qn1p3/2ppP3/3P4/2P2N2/PP3PPP/RNBQKB1R w KQkq - 3 6","hint":"Which pawn did the c1 bishop use to guard?","why":"...Qxb2 wins a pawn, and c4 then keeps the f1 bishop off d3."}
 ],
 targets:[
  {"fen":"r1b1kbnr/pp3ppp/1qn1p3/3pP3/3P4/3B1N2/PP3PPP/RNBQK2R b KQkq - 0 7","ask":"If you take on d4 too soon, White's bishop checks from where? Tap the square.","squares":["b5"],"why":"Bb5+ gives check and uncovers the queen's attack on d4."}
 ]
};
