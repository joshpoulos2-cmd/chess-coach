// Common sidelines and traps for one opening. Lines are added after the older ones, with their bites.
export default {
 lines:[
  {name:"Blackmar-Diemer Gambit",pgn:`d4 d5 {Claims your share of the centre and stops White playing e4 freely.} e4 {The Blackmar-Diemer Gambit.} dxe4 {Takes the pawn that White has offered.} Nc3 Nf6 {Develops the knight and attacks the pawn on e4.} f3 exf3 {Takes a second pawn, so White must show compensation.} Nxf3 c6 {Keeps White's pieces off b5 and d5.} Bc4 Bf5 {Develops the bishop outside your pawns, watching c2.} O-O e6 {A solid wall. You are a pawn ahead.}`},
  {name:"Against 2.Nc3 and Bg5",pgn:`d4 d5 {Claims your share of the centre and stops White playing e4 freely.} Nc3 Nf6 {Develops the knight and supports d5.} Bg5 Nbd7 {If Bxf6 now, your knight takes back and the pawns stay whole.} Nf3 h6 {Asks the bishop to take or retreat.} Bh4 e6 {Supports d5 and opens your dark bishop.}`},
  {name:"Stonewall Attack",pgn:`d4 d5 {Claims your share of the centre and stops White playing e4 freely.} e3 Nf6 {Develops the knight and watches e4.} Bd3 c5 {Hits White's centre at once.} c3 Nc6 {Develops the knight and adds pressure to d4.} f4 {White builds a wall of pawns.} Bg4 {Get this bishop out before ...e6.} Nf3 e6 {Supports d5, now that your light bishop is out.}`},
  {name:"Torre with 3.Bg5",pgn:`d4 d5 {Claims your share of the centre and stops White playing e4 freely.} Nf3 Nf6 {Develops the knight and keeps White from playing e4 easily.} Bg5 Ne4 {Hits the bishop.} Bf4 c5 {Attacks d4 while your knight sits on e4.} e3 Qb6 {Attacks b2.} Nc3 Nxc3 {Trades the knight and makes White double pawns.} bxc3 Nc6 {Develops the knight and presses d4.}`},
  {name:"Against 2.Bg5",pgn:`d4 d5 {Claims your share of the centre and stops White playing e4 freely.} Bg5 h6 {Ask the bishop at once.} Bh4 c6 {Opens a path for your queen to b6.} Nf3 Qb6 {Attacks b2.} b3 Bf5 {Develops the bishop on a diagonal that watches c2.}`},
  {name:"Exchange with 5.Bf4",pgn:`d4 d5 {Claims your share of the centre and stops White playing e4 freely.} c4 e6 {Supports d5 with a pawn.} Nc3 Nf6 {Develops the knight and supports d5.} cxd5 exd5 {Takes back with the pawn, which also frees the c8 bishop.} Bf4 c6 {Supports d5.} e3 Bf5 {The bishop that was shut in gets out.}`}
 ],
 units:[
  {"title":"Meet the gambit","goal":"take the pawn and develop","line":"Blackmar-Diemer Gambit","plies":[2,8]},
  {"title":"Keep the pawn","goal":"build a safe wall","line":"Blackmar-Diemer Gambit","plies":[10,14]},
  {"title":"Meet 2.Nc3","goal":"support f6 before anything","line":"Against 2.Nc3 and Bg5","plies":[4,10]},
  {"title":"Against the Stonewall","goal":"hit d4 and free your bishop","line":"Stonewall Attack","plies":[4,12]},
  {"title":"Meet 3.Bg5","goal":"jump to e4 and hit b2","line":"Torre with 3.Bg5","plies":[4,14]},
  {"title":"Meet 2.Bg5","goal":"question the bishop and hit b2","line":"Against 2.Bg5","plies":[4,10]},
  {"title":"Exchange: 5.Bf4","goal":"hold d5 and free your bishop","line":"Exchange with 5.Bf4","plies":[8,12]}
 ],
 quizzes:[
  {"fen":"r1bqkb1r/pp2pppp/2n2n2/2pp4/3P1P2/2PBP3/PP4PP/RNBQK1NR b KQkq - 0 5","ask":"Which move gets your light bishop active?","options":["Bg4","g5","Bf5"],"answer":0,"why":"...Bg4 brings the bishop out before ...e6 shuts it in."},
  {"fen":"rnbqkb1r/ppp2ppp/4pn2/3P4/3P4/2N5/PP2PPPP/R1BQKBNR b KQkq - 0 4","ask":"How do you take back?","options":["exd5","Nc6","Ne4"],"answer":0,"why":"...exd5 keeps a pawn in the centre and opens the way for your light bishop."}
 ],
 punish:[],
 targets:[
  {"fen":"rnb1kb1r/pp2pppp/1q6/2pp4/3PnB2/4PN2/PPP2PPP/RN1QKB1R w KQkq - 1 6","ask":"Tap the pawn your queen attacks on the queenside.","squares":["b2"],"why":"The c1 bishop left, so b2 has no defender."}
 ]
};
