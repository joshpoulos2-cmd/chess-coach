// Common sidelines and traps for one opening. Lines are added after the older ones, with their bites.
export default {
 lines:[
  {name:"4...Nd7: the smothered trap",pgn:`e4 c6 {Prepares ...d5 with pawn support.} d4 d5 {Challenges e4 at once, with the c6 pawn behind you.} Nc3 dxe4 {Takes on e4, so your light bishop can come out next.} Nxe4 Nd7 {Prepares ...Ngf6 without doubled pawns.} Qe2 {A trap. If ...Ngf6, Nd6 is mate.} Ndf6 {Use the other knight. Your queen now sees d6.} Nxf6+ Nxf6 {Takes back and keeps your pawns healthy.} Nf3 Bg4 {Pins the knight that guards d4.}`},
  {name:"5.Bd3: take the pawn, then take care",pgn:`e4 c6 {Prepares ...d5 with pawn support.} d4 d5 {Challenges e4 at once, with the c6 pawn behind you.} Nc3 dxe4 {Takes on e4, so your light bishop can come out next.} Nxe4 Bf5 {Develops with a threat to the knight.} Bd3 {White leaves d4 to you.} Qxd4 {Takes the free d4 pawn and attacks the knight on e4.} Nf3 Qd8 {Back home, a pawn ahead.} Qe2 {White hopes for ...Nd7, which allows Nd6 mate.} e6 {Safe and solid.} O-O Bxe4 {Takes the knight; swapping pieces helps you while you are a pawn ahead.} Bxe4 Nf6 {You are still a pawn ahead.}`},
  {name:"Against 2.d3",pgn:`e4 c6 {Prepares ...d5 with pawn support.} d3 d5 {Stakes a claim in the centre against the quiet set-up.} Nd2 e5 {Take your share of the centre.} Ngf3 Bd6 {Develops the bishop and supports e5.} g3 Nf6 {Develops the knight and attacks e4.} Bg2 O-O {Castles, with a full share of the centre.} O-O Re8 {Backs up e5.}`},
  {name:"Against 2.c4",pgn:`e4 c6 {Prepares ...d5 with pawn support.} c4 d5 {Hits back in the centre, attacking both c4 and e4.} exd5 cxd5 {Takes back with the c-pawn and attacks c4.} cxd5 Nf6 {Taking with the queen invites Nc3. Win it back with the knight.} Nc3 Nxd5 {Wins the pawn back and attacks the knight on c3.} Nf3 Nxc3 {Trades knights, which leaves White's pawns split.} bxc3 g6 {The bishop will sit on g7.}`},
  {name:"Advance with 4.h4",pgn:`e4 c6 {Prepares ...d5 with pawn support.} d4 d5 {Challenges e4 at once, with the c6 pawn behind you.} e5 Bf5 {Bishop out first, then ...e6.} h4 {Plans g4 to chase your bishop.} h5 {Stops that.} c4 e6 {Supports d5 and opens your dark bishop.} Nc3 Ne7 {This knight can head for f5.}`},
  {name:"Advance with 4.Nc3 and g4",pgn:`e4 c6 {Prepares ...d5 with pawn support.} d4 d5 {Challenges e4 at once, with the c6 pawn behind you.} e5 Bf5 {Bishop out first, then ...e6.} Nc3 e6 {Supports d5 and opens your dark bishop.} g4 {A sharp advance.} Bg6 {Keeps the bishop and leaves it watching c2.} Nge2 c5 {Hit d4 before White gets going.} h4 h5 {Meet the pawn head on.}`}
 ],
 units:[
  {"title":"Dodge the mate","goal":"meet Qe2 with the right knight","line":"4...Nd7: the smothered trap","plies":[8,14]},
  {"title":"Take on d4","goal":"win the pawn and bring the queen back","line":"5.Bd3: take the pawn, then take care","plies":[8,12]},
  {"title":"Stay safe","goal":"answer Qe2 with ...e6","line":"5.Bd3: take the pawn, then take care","plies":[14,18]},
  {"title":"Meet 2.d3","goal":"claim the centre with ...e5","line":"Against 2.d3","plies":[4,8]},
  {"title":"2.d3: finish up","goal":"castle and support e5","line":"Against 2.d3","plies":[10,14]},
  {"title":"Meet 2.c4","goal":"strike with ...d5 and develop","line":"Against 2.c4","plies":[4,10]},
  {"title":"2.c4: trade and set up","goal":"swap on c3 and prepare ...Bg7","line":"Against 2.c4","plies":[10,14]},
  {"title":"Meet 4.h4","goal":"stop g4 and develop","line":"Advance with 4.h4","plies":[8,12]},
  {"title":"Meet g4","goal":"step back and hit d4","line":"Advance with 4.Nc3 and g4","plies":[8,14]}
 ],
 quizzes:[
  {"fen":"r1bqkbnr/pp1npppp/2p5/8/3PN3/8/PPP1QPPP/R1B1KBNR b KQkq - 2 5","ask":"Which knight can safely come to f6?","options":["Ngf6","Ndf6","Qb6"],"answer":1,"why":"...Ndf6 is safe. ...Ngf6 allows Nd6, which is mate."},
  {"fen":"rn1qkbnr/pp2pppp/2p5/5b2/4N3/3B1N2/PPP1QPPP/R1B1K2R b KQkq - 3 7","ask":"White has lined up on the e-file. What do you play?","options":["Nd7","e6","Qa5+"],"answer":1,"why":"...e6 is safe. ...Nd7 runs into Nd6 mate."},
  {"fen":"rn1qkbnr/pp2pppp/2p5/3pPb2/3P3P/8/PPP2PP1/RNBQKBNR b KQkq - 0 4","ask":"White wants to play g4. What stops it?","options":["h5","Be4","Qb6"],"answer":0,"why":"...h5 covers g4 so your bishop stays put."}
 ],
 punish:[],
 targets:[
  {"fen":"r1bqkbnr/pp1npppp/2p5/8/3PN3/8/PPP1QPPP/R1B1KBNR b KQkq - 2 5","ask":"If you carelessly play ...Ngf6, where does the white knight give mate? Tap the square.","squares":["d6"],"why":"Nd6 is mate, because your e7 pawn is pinned by the queen."}
 ]
};
