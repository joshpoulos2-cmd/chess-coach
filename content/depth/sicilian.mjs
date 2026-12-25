// Common sidelines and traps for one opening. Lines are added after the older ones, with their bites.
export default {
 lines:[
  {name:"Smith-Morra: the Siberian Trap",pgn:`e4 c5 d4 cxd4 c3 {The Smith-Morra Gambit.} dxc3 Nxc3 Nc6 Nf3 e6 Bc4 Qc7 O-O Nf6 Qe2 Ng4 {Sets the Siberian Trap. Queen and knight aim at h2.} h3 {A blunder, though it looks natural.} Nd4 {Hits the queen. If Nxd4, ...Qh2 is mate.} Nxd4 {A second blunder.} Qh2# {The g4 knight guards your queen.}`},
  {name:"Against 3.Bb5+",pgn:`e4 c5 Nf3 d6 Bb5+ Bd7 {Block and offer a swap.} Bxd7+ Qxd7 O-O Nc6 c3 Nf6 {Attacks e4.}`},
  {name:"Grand Prix Attack",pgn:`e4 c5 Nc3 Nc6 f4 g6 Nf3 Bg7 Bc4 e6 {Blunts the bishop.} f5 {White offers a pawn to open lines.} exf5 {Take it.} exf5 Nf6 {Develop and get ready to castle.}`},
  {name:"Najdorf 6.Bg5",pgn:`e4 c5 Nf3 d6 d4 cxd4 Nxd4 Nf6 Nc3 a6 Bg5 e6 {Backs up the knight.} f4 Be7 Qf3 Qc7 O-O-O Nbd7`},
  {name:"Najdorf 6.Bc4",pgn:`e4 c5 Nf3 d6 d4 cxd4 Nxd4 Nf6 Nc3 a6 Bc4 e6 {Blocks the bishop's path to f7.} Bb3 b5 {Takes space and prepares ...Bb7.} O-O Be7 f4 Bb7`},
  {name:"Wing Gambit 2.b4",pgn:`e4 c5 b4 {The Wing Gambit.} cxb4 a3 d5 {Hit the centre instead of clinging on.} exd5 Qxd5 Nf3 e5 axb4 Bxb4`}
 ],
 units:[
  {"title":"Against the Smith-Morra","goal":"accept and develop","line":"Smith-Morra: the Siberian Trap","plies":[4,12]},
  {"title":"The Siberian Trap","goal":"spring ...Ng4 and ...Nd4","line":"Smith-Morra: the Siberian Trap","plies":[14,20]},
  {"title":"Meet the Bb5 check","goal":"block with ...Bd7 and develop","line":"Against 3.Bb5+","plies":[4,12]},
  {"title":"Meet the Grand Prix","goal":"fianchetto and blunt the bishop","line":"Grand Prix Attack","plies":[4,10]},
  {"title":"Grand Prix: f5","goal":"take on f5 and develop","line":"Grand Prix Attack","plies":[12,14]},
  {"title":"Meet 6.Bg5","goal":"support f6 and develop","line":"Najdorf 6.Bg5","plies":[12,18]},
  {"title":"Meet 6.Bc4","goal":"shut the bishop out and expand","line":"Najdorf 6.Bc4","plies":[12,18]},
  {"title":"Meet the Wing Gambit","goal":"take, then strike in the centre","line":"Wing Gambit 2.b4","plies":[4,12]}
 ],
 quizzes:[
  {"fen":"r1b1kb1r/ppqp1ppp/2n1p3/8/2B1P1n1/2N2N1P/PP2QPP1/R1B2RK1 b kq - 0 9","ask":"White attacked your knight. What is the reply?","options":["Nge5","Nd4","Nf6"],"answer":1,"why":"...Nd4 hits the queen. If the knight on d4 is taken, ...Qh2 is mate."}
 ],
 punish:[
  {"fen":"r1b1kb1r/ppqp1ppp/2n1p3/8/2B1P1n1/2N2N1P/PP2QPP1/R1B2RK1 b kq - 0 9","ask":"White played h3. Find the blow.","best":["c6d4"],"before":"r1b1kb1r/ppqp1ppp/2n1p3/8/2B1P1n1/2N2N2/PP2QPPP/R1B2RK1 w kq - 6 9","hint":"Do not move the g4 knight. What else can you attack?","why":"...Nd4 hits the queen and keeps the mate threat on h2."},
  {"fen":"r1b1kb1r/ppqp1ppp/4p3/8/2BNP1n1/2N4P/PP2QPP1/R1B2RK1 b kq - 0 10","ask":"Finish it.","best":["c7h2"],"before":"r1b1kb1r/ppqp1ppp/4p3/8/2BnP1n1/2N2N1P/PP2QPP1/R1B2RK1 w kq - 1 10","hint":"Your queen and knight both see h2.","why":"...Qh2 is mate."}
 ],
 targets:[
  {"fen":"r1b1kb1r/ppqp1ppp/2n1p3/8/2B1P1n1/2N2N2/PP2QPPP/R1B2RK1 w kq - 6 9","ask":"Tap the square your queen and knight are both aiming at.","squares":["h2"],"why":"Only your opponent's king and f3 knight guard h2."}
 ]
};
