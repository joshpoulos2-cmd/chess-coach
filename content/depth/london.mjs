// Common sidelines and traps for one opening. Lines are added after the older ones, with their bites.
export default {
 lines:[
  {name:"The b2 trap: how to set it",pgn:`d4 {Claims the centre with a pawn the queen already protects.} d5 Bf4 {The bishop comes out before e3 would shut it in.} c5 e3 {Guards d4 and opens a path for your light bishop.} Qb6 {The queen eyes b2.} Nc3 {Leave b2 and hit d5.} Qxb2 {A blunder.} Nxd5 {Wins a pawn and threatens Nc7+, hitting king and rook.} cxd4 Bb5+ {A check that gains time.} Bd7 Rb1 {Attacks the queen.} Qxa2 Nc7+ {The fork arrives.} Kd8 Nxa8 {You have won a rook.}`},
  {name:"...Nh5: trapping the knight",pgn:`d4 {Claims the centre with a pawn the queen already protects.} d5 Bf4 {The bishop comes out before e3 would shut it in.} Nf6 e3 {Supports d4 and frees the other bishop.} e6 Nf3 {Develops the knight and gets ready to castle.} Bd6 Bg3 {Keeps the good bishop, so a trade on g3 would open your h-file.} Nh5 {Black hunts your bishop.} Be5 {The bishop jumps to the middle.} f6 {A blunder. It only looks like it traps your bishop.} Bxd6 {Takes Black's bishop and leaves the knight on h5 short of squares.} Qxd6 g4 {The h5 knight has no safe square.} Nf4 exf4 {Takes the trapped knight: you get a knight for a pawn.} Qxf4 Be2 {You have a knight for a pawn.}`},
  {name:"Against the Dutch",pgn:`d4 {Claims the centre with a pawn the queen already protects.} f5 {The Dutch. Black wants control of e4.} Bf4 {The bishop comes out early and eyes c7 and e5.} Nf6 e3 {Supports d4 and opens the way for the light bishop.} e6 Nf3 {Develops the knight and watches e5, the square Black would like to use.} d5 Bd3 {Challenges f5 and watches e4.} Bd6 Bg3 {If ...Bxg3, hxg3 opens your h-file.} O-O`},
  {name:"Early ...Nc6",pgn:`d4 {Claims the centre with a pawn the queen already protects.} d5 Bf4 {The bishop comes out before e3 would shut it in.} Nc6 {The knight comes out before the c-pawn.} e3 {Guards d4, which the knight on c6 is eyeing.} Bf5 c4 {Hits d5. Black's c-pawn cannot help, as the knight is in the way.} e6 Nc3 {More pressure on d5.}`},
  {name:"...c5 and ...Qb6: the d5 push",pgn:`d4 {Claims the centre with a pawn the queen already protects.} Nf6 Bf4 {The bishop gets out before e3 and looks along the diagonal to c7.} c5 d5 {Push past and take space.} Qb6 Nc3 {Develops and offers the b2 pawn.} Qxb2 {Playable, but it costs time.} Bd2 {Prepares Rb1.} Qb6 e4 {A big centre in return for the pawn.} d6 Rb1 {Takes the half-open b-file.}`},
  {name:"...Bg4 hits the queen",pgn:`d4 {Claims the centre with a pawn the queen already protects.} d5 Bf4 {The bishop comes out before e3 would shut it in.} Nf6 e3 {Supports d4 and frees the other bishop.} c5 c3 {Now d4 is rock solid.} Nc6 Nd2 {The knight goes to d2, ready to support a later e4.} Bg4 {Attacks your queen.} Qb3 {Steps away and hits b7.} Qd7 Ngf3 {Blocks the bishop's idea and gives d4 another defender.} e6`}
 ],
 units:[
  {"title":"The b2 trap","goal":"leave b2 loose and strike with Nxd5","line":"The b2 trap: how to set it","plies":[5,11]},
  {"title":"The b2 trap: cash in","goal":"win the rook with Nc7+","line":"The b2 trap: how to set it","plies":[12,17]},
  {"title":"Meeting ...Nh5","goal":"sidestep to e5","line":"...Nh5: trapping the knight","plies":[9,13]},
  {"title":"Trap the knight","goal":"use g4 after ...f6","line":"...Nh5: trapping the knight","plies":[13,19]},
  {"title":"London against ...f5","goal":"set up your pieces and watch e4","line":"Against the Dutch","plies":[1,7]},
  {"title":"The Dutch: trade on your terms","goal":"meet ...Bd6 with Bg3","line":"Against the Dutch","plies":[9,12]},
  {"title":"Meeting ...Nc6","goal":"hit d5 with c4 and Nc3","line":"Early ...Nc6","plies":[3,9]},
  {"title":"The d5 push","goal":"gain space and let b2 go","line":"...c5 and ...Qb6: the d5 push","plies":[5,9]},
  {"title":"Use your lead","goal":"build with e4 and Rb1","line":"...c5 and ...Qb6: the d5 push","plies":[10,13]},
  {"title":"Meeting ...Bg4","goal":"answer the attack on your queen with Qb3","line":"...Bg4 hits the queen","plies":[9,13]}
 ],
 quizzes:[
  {"fen":"rnbqk2r/ppp3pp/3bpp2/3pB2n/3P4/4PN2/PPP2PPP/RN1QKB1R w KQkq - 0 7","ask":"Black hopes to trap your bishop. What do you play?","options":["Bg3","Bxd6","Bxf6"],"answer":1,"why":"Bxd6 Qxd6 g4 and the h5 knight has nowhere safe to go."},
  {"fen":"rnb1kbnr/pp2pppp/8/2pp4/3P1B2/2N1P3/PqP2PPP/R2QKBNR w KQkq - 0 5","ask":"Black took on b2. What is strongest?","options":["Rb1","Nxd5","Na4"],"answer":1,"why":"Nxd5 threatens Nc7+, forking king and rook."}
 ],
 punish:[
  {"fen":"rnb1kbnr/pp2pppp/8/2pp4/3P1B2/2N1P3/PqP2PPP/R2QKBNR w KQkq - 0 5","ask":"The queen grabbed b2. Hit back.","best":["c3d5"],"before":"rnb1kbnr/pp2pppp/1q6/2pp4/3P1B2/2N1P3/PPP2PPP/R2QKBNR b KQkq - 2 4","hint":"Look for a knight jump that threatens c7.","why":"Nxd5 wins a pawn and threatens a fork on c7."},
  {"fen":"rnbqk2r/ppp3pp/3bpp2/3pB2n/3P4/4PN2/PPP2PPP/RN1QKB1R w KQkq - 0 7","ask":"Black played ...f6. What wins material?","best":["e5d6"],"before":"rnbqk2r/ppp2ppp/3bp3/3pB2n/3P4/4PN2/PPP2PPP/RN1QKB1R b KQkq - 5 6","hint":"Trade first, then look at the h5 knight.","why":"Bxd6 Qxd6 g4 traps the knight on h5."},
  {"fen":"rnb1k2r/ppp3pp/3qpp2/3p3n/3P4/4PN2/PPP2PPP/RN1QKB1R w KQkq - 0 8","ask":"The h5 knight is short of squares. Catch it.","best":["g2g4"],"before":"rnbqk2r/ppp3pp/3Bpp2/3p3n/3P4/4PN2/PPP2PPP/RN1QKB1R b KQkq - 0 7","hint":"A pawn can attack it.","why":"g4 attacks the knight and every retreat is covered."}
 ],
 targets:[
  {"fen":"rnb1kbnr/pp2pppp/8/2pN4/3P1B2/4P3/PqP2PPP/R2QKBNR b KQkq - 0 5","ask":"Tap the square where your knight wants to fork.","squares":["c7"],"why":"From c7 the knight attacks e8 and a8."}
 ]
};
