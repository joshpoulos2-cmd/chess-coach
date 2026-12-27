// Common sidelines and traps for one opening. Lines are added after the older ones, with their bites.
export default {
 lines:[
  {name:"Noah's Ark trap: how to set it",pgn:`e4 e5 {Take your half of the centre.} Nf3 Nc6 {Protects e5 and develops.} Bb5 a6 {Ask the bishop a question.} Ba4 d6 {Holds e5.} d4 b5 {Attacks the bishop and starts gaining space on the queenside.} Bb3 Nxd4 {Takes a pawn and attacks the bishop on b3.} Nxd4 exd4 {Takes the knight back, and now taking on d4 looks tempting for White.} Qxd4 {A blunder, and a very natural one.} c5 {Hits the queen and prepares ...c4.} Qd5 Be6 {Develops and hits the queen again.} Qc6+ Bd7 {Blocks and hits the queen once more.} Qd5 c4 {The pawns trap the b3 bishop. This is the Noah's Ark trap.}`},
  {name:"Pinned knight: avoiding Légal's trap",pgn:`e4 e5 {Take your half of the centre.} Nf3 Nc6 {Protects e5 and develops.} Bc4 d6 {Supports e5 and frees the c8 bishop.} Nc3 Bg4 {Pins the knight to the queen.} h3 Bxf3 {Take it. Retreating with ...Bh5 lets Nxe5 win a pawn.} Qxf3 Nf6 {Develops and blocks the queen's path to f7.} d3 Nd4 {Jumps forward and hits your opponent's queen.} Qd1 c6 {Keeps White's pieces off b5 and d5.} O-O Be7 {Develops the bishop and gets ready to castle.}`},
  {name:"Danish Gambit: give it back",pgn:`e4 e5 {Take your half of the centre.} d4 exd4 {Takes the pawn that White offers in the centre.} c3 {The Danish Gambit. White offers pawns for speed.} d5 {Hand one back and develop in peace.} exd5 Qxd5 {Takes back with the queen, which also eyes a2 and g2.} cxd4 Nc6 {Develops the knight and attacks the pawn on d4.} Nf3 Bg4 {Pins a defender of d4.} Be2 Bb4+ {Checks and develops, so you can castle long or short soon.} Nc3 Bxf3 {Removes a defender of d4 and keeps up the pressure.} Bxf3 Qc4 {Hits d4 and stops White castling short.}`},
  {name:"Centre game",pgn:`e4 e5 {Take your half of the centre.} d4 exd4 {Takes the pawn that White offers in the centre.} Qxd4 {White's queen comes out early.} Nc6 {Develop and gain time.} Qe3 Nf6 {Develops the knight and attacks e4.} Nc3 Bb4 {Pins the knight that guards e4.} Bd2 O-O {Castles, ready to bring a rook to the e-file.} O-O-O Re8 {The rook leans on e4.}`},
  {name:"Four Knights",pgn:`e4 e5 {Take your half of the centre.} Nf3 Nc6 {Protects e5 and develops.} Nc3 Nf6 {Develops the knight and attacks e4.} Bb5 Bb4 {Pin for pin.} O-O O-O {Castles, keeping the same easy set-up as White.} d3 d6 {Supports e5 and frees the c8 bishop.} Bg5 Bxc3 {Swap before this knight reaches d5.} bxc3 Qe7 {Now Bxf6 can be met by ...Qxf6, keeping your pawns whole.}`},
  {name:"Bishop's Opening",pgn:`e4 e5 {Take your half of the centre.} Bc4 Nf6 {Develop and attack e4.} d3 c6 {Prepares ...d5.} Nf3 d5 {Strikes in the centre, attacking the bishop and e4.} Bb3 Bd6 {Guards e5.} O-O O-O {Castles with the centre under control.}`}
 ],
 units:[
  {"title":"Noah's Ark: the setup","goal":"lead White into taking on d4","line":"Noah's Ark trap: how to set it","plies":[7,14]},
  {"title":"Noah's Ark: close the door","goal":"chase the queen and trap the bishop","line":"Noah's Ark trap: how to set it","plies":[16,22]},
  {"title":"Avoid the trap","goal":"trade on f3 when h3 asks","line":"Pinned knight: avoiding Légal's trap","plies":[5,12]},
  {"title":"Jump to d4","goal":"hit the queen and get ready to castle","line":"Pinned knight: avoiding Légal's trap","plies":[14,18]},
  {"title":"Meet the Danish","goal":"strike back with ...d5","line":"Danish Gambit: give it back","plies":[4,12]},
  {"title":"Danish: take over","goal":"pin, check and press d4","line":"Danish Gambit: give it back","plies":[14,18]},
  {"title":"Against 3.Qxd4","goal":"gain time on the queen","line":"Centre game","plies":[4,14]},
  {"title":"Four Knights: first moves","goal":"copy sensibly and castle","line":"Four Knights","plies":[5,12]},
  {"title":"Four Knights: the pin","goal":"trade on c3 and support f6","line":"Four Knights","plies":[13,16]},
  {"title":"Against 2.Bc4","goal":"hit back with ...c6 and ...d5","line":"Bishop's Opening","plies":[4,12]}
 ],
 quizzes:[
  {"fen":"r2qkbnr/ppp2ppp/2np4/4p3/2B1P1b1/2N2N1P/PPPP1PP1/R1BQK2R b KQkq - 0 5","ask":"White asks your bishop. What is safe?","options":["Bh5","Bxf3","Bf5"],"answer":1,"why":"Bxf3 is safe. After ...Bh5, Nxe5 breaks the pin and wins a pawn."},
  {"fen":"r1bqkbnr/2p2ppp/p2p4/1p6/3QP3/1B6/PPP2PPP/RNB1K2R b KQkq - 0 8","ask":"The queen took on d4. What wins material?","options":["c5","Nf6","Be7"],"answer":0,"why":"...c5 starts the trap: hit the queen, then ...c4 catches the bishop."}
 ],
 punish:[
  {"fen":"r1bqkbnr/2p2ppp/p2p4/1p6/3QP3/1B6/PPP2PPP/RNB1K2R b KQkq - 0 8","ask":"White took the d4 pawn with the queen. Punish it.","best":["c7c5"],"before":"r1bqkbnr/2p2ppp/p2p4/1p6/3pP3/1B6/PPP2PPP/RNBQK2R w KQkq - 0 8","hint":"Push a pawn that attacks the queen.","why":"...c5, ...Be6 and ...c4 trap the b3 bishop."}
 ],
 targets:[
  {"fen":"r2qkbnr/3b1ppp/p2p4/1p1Q4/2p1P3/1B6/PPP2PPP/RNB1K2R w KQkq - 0 12","ask":"Tap the bishop your pawns have trapped.","squares":["b3"],"why":"It cannot go to a4 or c4 without being taken."}
 ]
};
