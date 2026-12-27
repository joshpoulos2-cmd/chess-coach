// Common sidelines and traps for one opening. Lines are added after the older ones, with their bites.
export default {
 lines:[
  {name:"3...d5 and the queen check",pgn:`e4 {Takes central space and opens lines for the bishop and queen.} e5 Nc3 {Protects e4 so that f4 becomes possible.} Nf6 f4 {Attacks e5 before Black is ready.} d5 fxe5 {Takes e5 and attacks the knight on f6.} Nxe4 d3 {Challenges the knight at once.} Qh4+ {Black goes all in.} g3 {Blocks the check and attacks the queen.} Nxg3 Nf3 {Develops and hits the queen.} Qh5 Nxd5 {Takes a pawn and threatens Nxc7+.} Bg4 Nf4 {Hits the queen again.} Bxf3 Nxh5 {Takes the queen; Black will take yours back on d1.} Bxd1 hxg3 {Your h1 rook now guards the h5 knight.} Bxc2 {A mistake. ...Bf3 was better.} b3 {The bishop has no safe square. You are doing well.}`},
  {name:"2...Nc6: the early Qg4",pgn:`e4 {Takes central space and opens lines for the bishop and queen.} e5 Nc3 {Protects e4 so that f4 becomes possible.} Nc6 Bc4 {Without a knight on f6, switch to a calm Italian setup.} Bc5 Qg4 {Attacks g7, which the bishop no longer guards.} g6 Qf3 {Now queen and bishop both aim at f7.} Nf6 Nge2 {Develops without blocking your queen.} d6 d3 {Solid. Your setup is done.}`},
  {name:"Quiet 2...d6",pgn:`e4 {Takes central space and opens lines for the bishop and queen.} e5 Nc3 {Protects e4 so that f4 becomes possible.} d6 {Black just holds e5.} d4 {Take the centre.} exd4 Qxd4 {Takes back with the queen, which looks at d6 and g7.} Nc6 Qd3 {A safe square.} Nf6 Be3 {Develops the bishop and prepares to castle long.} Be6 O-O-O {Castles long and puts the rook on the open d-file.}`},
  {name:"3.f4 against ...d6",pgn:`e4 {Takes central space and opens lines for the bishop and queen.} e5 Nc3 {Protects e4 so that f4 becomes possible.} Nf6 f4 {Attacks e5 before Black is ready.} d6 {Black holds e5 and does not hit back.} Nf3 {Develops, attacks e5 and stops ...Qh4+.} Nc6 Bb5 {Pins the knight that guards e5.} Bd7 d3 {Protects e4.}`},
  {name:"5...Nc6: pin with Bb5",pgn:`e4 {Takes central space and opens lines for the bishop and queen.} e5 Nc3 {Protects e4 so that f4 becomes possible.} Nf6 f4 {Attacks e5 before Black is ready.} d5 fxe5 {Takes e5 and attacks the knight on f6.} Nxe4 Nf3 {Develop, and stop ...Qh4+.} Nc6 Bb5 {Pins the knight to the king.} Be7 Qe2 {Hits the e4 knight.} Nxc3 dxc3 {Frees your queen and bishop.} O-O Bf4 {Develops and makes room to castle long.}`},
  {name:"5...Bg4: the pin",pgn:`e4 {Takes central space and opens lines for the bishop and queen.} e5 Nc3 {Protects e4 so that f4 becomes possible.} Nf6 f4 {Attacks e5 before Black is ready.} d5 fxe5 {Takes e5 and attacks the knight on f6.} Nxe4 Nf3 {Develop, and stop ...Qh4+.} Bg4 {Pins your knight.} Qe2 {Backs up f3 and attacks e4.} Nxc3 dxc3 {Take with the d-pawn to free your bishop.} Be7 Be3 {Ready to castle long.}`}
 ],
 units:[
  {"title":"Stand up to ...Qh4+","goal":"block the check and hit the queen","line":"3...d5 and the queen check","plies":[9,15]},
  {"title":"The queen chase","goal":"use Nxd5 and Nf4","line":"3...d5 and the queen check","plies":[15,19]},
  {"title":"After the dust","goal":"take back on g3 and shut in the bishop","line":"3...d5 and the queen check","plies":[19,23]},
  {"title":"The Qg4 jab","goal":"hit g7, then swing to f3","line":"2...Nc6: the early Qg4","plies":[5,13]},
  {"title":"Meeting 2...d6","goal":"take the centre and castle long","line":"Quiet 2...d6","plies":[3,13]},
  {"title":"Gambit declined with ...d6","goal":"develop and pin the defender","line":"3.f4 against ...d6","plies":[5,11]},
  {"title":"Meeting 5...Nc6","goal":"pin and question the knights","line":"5...Nc6: pin with Bb5","plies":[9,13]},
  {"title":"5...Nc6: develop","goal":"recapture and bring out the bishop","line":"5...Nc6: pin with Bb5","plies":[14,17]},
  {"title":"Meeting 5...Bg4","goal":"guard f3 with Qe2","line":"5...Bg4: the pin","plies":[9,15]}
 ],
 quizzes:[
  {"fen":"r1bqk1nr/pppp1ppp/2n5/2b1p3/2B1P3/2N5/PPPP1PPP/R1BQK1NR w KQkq - 4 4","ask":"The black bishop has left g7 less guarded. Best move?","options":["Qg4","f4","Bxf7+"],"answer":0,"why":"Qg4 attacks g7 and gains time."},
  {"fen":"rnb1kb1r/ppp2ppp/8/3pP3/4n2q/2NP4/PPP3PP/R1BQKBNR w KQkq - 1 6","ask":"You are in check. How do you meet it?","options":["Ke2","g3","Kd2"],"answer":1,"why":"g3 blocks. After ...Nxg3, Nf3 attacks the queen."},
  {"fen":"rn1qkb1r/ppp2ppp/8/3pP3/4n1b1/2N2N2/PPPP2PP/R1BQKB1R w KQkq - 2 6","ask":"Your f3 knight is pinned. What keeps control?","options":["Qe2","Nxe4","h4"],"answer":0,"why":"Qe2 guards f3 and attacks the e4 knight."}
 ],
 punish:[],
 targets:[
  {"fen":"r1bqk1nr/pppp1ppp/2n5/2b1p3/2B1P1Q1/2N5/PPPP1PPP/R1B1K1NR b KQkq - 5 4","ask":"Tap the pawn your queen is attacking.","squares":["g7"],"why":"The queen looks up the g-file at g7."}
 ]
};
