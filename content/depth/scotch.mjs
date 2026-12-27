// Common sidelines and traps for one opening. Lines are added after the older ones, with their bites.
export default {
 lines:[
  {name:"3...d6: push past",pgn:`e4 {Takes central space and opens lines for the bishop and queen.} e5 Nf3 {Develops and attacks e5, so Black has to respond.} Nc6 d4 {Opens the centre at once.} d6 {Black props up e5.} d5 {Push past. The knight has to move and you get more room.} Nce7 c4 {A second pawn joins the wedge.} Nf6 Nc3 {Develops the knight and guards d5 and e4.} g6 Be2 {Get ready to castle.}`},
  {name:"3...Nxd4: the queen comes out",pgn:`e4 {Takes central space and opens lines for the bishop and queen.} e5 Nf3 {Develops and attacks e5, so Black has to respond.} Nc6 d4 {Opens the centre at once.} Nxd4 {A weaker capture. It helps your queen reach the middle.} Nxd4 {Takes the knight and invites the pawn to d4.} exd4 Qxd4 {The queen stands well in the middle.} Ne7 {Black plans ...Nc6.} Nc3 {Develop.} Nc6 Qe3 {Steps back to a good square. You are ahead in development.}`},
  {name:"4...Qf6: swap on c6",pgn:`e4 {Takes central space and opens lines for the bishop and queen.} e5 Nf3 {Develops and attacks e5, so Black has to respond.} Nc6 d4 {Opens the centre at once.} exd4 Nxd4 {A strong central knight.} Qf6 {The queen attacks your knight.} Nxc6 {Swap it off.} bxc6 Bd3 {Protects e4 and prepares to castle.} Bc5 O-O {King safe. Nc3 comes next.}`},
  {name:"4...Bb4+: block with c3",pgn:`e4 {Takes central space and opens lines for the bishop and queen.} e5 Nf3 {Develops and attacks e5, so Black has to respond.} Nc6 d4 {Opens the centre at once.} exd4 Nxd4 {A strong central knight.} Bb4+ {A check to disturb you.} c3 {Block with a pawn and hit the bishop.} Bc5 Be3 {Guards your d4 knight.} Bb6 Nf5 {Jumps forward and uncovers your bishop's attack on b6.} g6 Bxb6 {Trades the bishop and doubles Black's b-pawns.} axb6 Ne3 {A good square for the knight. Black's b-pawns are doubled.}`},
  {name:"Classical 5...Bb6",pgn:`e4 {Takes central space and opens lines for the bishop and queen.} e5 Nf3 {Develops and attacks e5, so Black has to respond.} Nc6 d4 {Opens the centre at once.} exd4 Nxd4 {A strong central knight.} Bc5 Be3 {Defends it and develops.} Bb6 {Black pulls the bishop back.} Nc3 {Develops the knight and guards e4.} d6 Qd2 {Prepares to castle long.} Nf6 O-O-O {Castles long, with the rook on the d-file.} O-O f3 {Guards e4 and prepares g4.}`},
  {name:"Mieses with 8...Nb6",pgn:`e4 {Takes central space and opens lines for the bishop and queen.} e5 Nf3 {Develops and attacks e5, so Black has to respond.} Nc6 d4 {Opens the centre at once.} exd4 Nxd4 {A strong central knight.} Nf6 Nxc6 {Trade first so that e5 comes with gain of time.} bxc6 e5 {Kicks the knight.} Qe7 Qe2 {Unpins and defends.} Nd5 c4 {Hits the knight again.} Nb6 {The knight steps back.} Nc3 {Develop.} Qe6 {Black attacks e5 and c4.} Qe4 {One move guards both pawns.}`}
 ],
 units:[
  {"title":"Meeting 3...d6","goal":"gain space with d5 and c4","line":"3...d6: push past","plies":[5,13]},
  {"title":"Meeting 3...Nxd4","goal":"take back and keep your queen safe","line":"3...Nxd4: the queen comes out","plies":[6,13]},
  {"title":"Meeting 4...Qf6","goal":"swap on c6, then develop","line":"4...Qf6: swap on c6","plies":[7,13]},
  {"title":"Meeting 4...Bb4+","goal":"block the check and hold d4","line":"4...Bb4+: block with c3","plies":[7,11]},
  {"title":"4...Bb4+: the knight jump","goal":"use Nf5 to uncover an attack","line":"4...Bb4+: block with c3","plies":[12,17]},
  {"title":"Castle long","goal":"set up Qd2 and O-O-O","line":"Classical 5...Bb6","plies":[10,17]},
  {"title":"Mieses: 8...Nb6","goal":"guard your two front pawns","line":"Mieses with 8...Nb6","plies":[15,19]}
 ],
 quizzes:[
  {"fen":"r1bqkbnr/ppp2ppp/2np4/4p3/3PP3/5N2/PPP2PPP/RNBQKB1R w KQkq - 0 4","ask":"Black is just holding e5. What gains space?","options":["d5","Bd3","a3"],"answer":0,"why":"d5 pushes past and makes the c6 knight move."},
  {"fen":"r1bqk1nr/pppp1ppp/2n5/8/1b1NP3/8/PPP2PPP/RNBQKB1R w KQkq - 1 5","ask":"You are in check. How do you meet it?","options":["Nd2","c3","Bd2"],"answer":1,"why":"c3 blocks with a pawn and attacks the bishop, while also guarding d4."},
  {"fen":"r1b1kb1r/p1pp1ppp/1np1q3/4P3/2P5/2N5/PP2QPPP/R1B1KB1R w KQkq - 3 10","ask":"Black hits e5 and c4. What guards both?","options":["Qe4","Qe3","Ne4"],"answer":0,"why":"From e4 the queen protects e5 and c4."}
 ],
 punish:[],
 targets:[
  {"fen":"r1bqk1nr/pppp1ppp/1bn5/5N2/4P3/2P1B3/PP3PPP/RN1QKB1R b KQkq - 4 7","ask":"Your knight moved away. Tap the black piece your e3 bishop now attacks.","squares":["b6"],"why":"The knight left d4, opening the line from e3 to b6."}
 ]
};
