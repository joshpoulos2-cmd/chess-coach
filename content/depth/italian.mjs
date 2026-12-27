// Common sidelines and traps for one opening. Lines are added after the older ones, with their bites.
export default {
 lines:[
  {name:"Légal's trap: how to set it",pgn:`e4 {Takes central space and opens lines for the bishop and queen.} e5 Nf3 {Develops and attacks e5, so Black has to respond.} d6 {Black holds e5 with a pawn. Solid, but the dark bishop gets less room.} Bc4 {Aims at f7.} Bg4 {Pins your knight to your queen.} Nc3 {Develops and waits.} g6 {A mistake. It does nothing for e5 or the g4 bishop.} Nxe5 {Breaks the pin. If ...dxe5, Qxg4 takes the bishop and leaves you a pawn ahead.} Bxd1 {A blunder. The queen was bait.} Bxf7+ {Check. The e5 knight guards your bishop.} Ke7 {The only move.} Nd5# {Mate. Your knights and bishop cover every square.}`},
  {name:"Meeting the Traxler 4...Bc5",pgn:`e4 {Takes central space and opens lines for the bishop and queen.} e5 Nf3 {Develops and attacks e5, so Black has to respond.} Nc6 Bc4 {The Italian bishop. It eyes f7, which only the king defends.} Nf6 Ng5 {Two of your pieces now hit f7.} Bc5 {The Traxler. Black leaves f7 alone and aims at f2. It is a gamble.} Bxf7+ {Take with the bishop. Taking with the knight lets ...Bxf2+ in.} Ke7 Bd5 {The bishop steps back to the middle.} Rf8 O-O {Castle. You are a pawn ahead.} d6 Nf3 {Brings the knight back before it is chased.} Bg4 {Pins it to your queen.} Bxc6 {Removes a defender of e5.} bxc6 d3 {Protects e4. You are still a pawn ahead.}`},
  {name:"Meeting 5...Na5 after Ng5",pgn:`e4 {Takes central space and opens lines for the bishop and queen.} e5 Nf3 {Develops and attacks e5, so Black has to respond.} Nc6 Bc4 {The Italian bishop. It eyes f7, which only the king defends.} Nf6 Ng5 {Hits f7 with two pieces.} d5 exd5 {Takes d5 and attacks the knight on c6 with your new pawn.} Na5 {Black gives up a pawn to chase your bishop. It is the usual good reply.} Bb5+ {Keeps the bishop, with check.} c6 dxc6 {Takes another pawn and attacks b7, so Black has to recapture.} bxc6 Bd3 {Steps back to safety. It blocks your d-pawn for now.} Nd5 {Black's queen now hits your g5 knight.} Nf3 {Brings the knight home. You keep the extra pawn.} Bd6 O-O {King safe first.} O-O`},
  {name:"Stafford Gambit: how not to get caught",pgn:`e4 {Takes central space and opens lines for the bishop and queen.} e5 Nf3 {Develops and attacks e5, so Black has to respond.} Nf6 {The Petroff. Black attacks e4.} Nxe5 {Takes the free pawn on e5 and eyes f7 and d7.} Nc6 {The Stafford Gambit. A mistake against careful play.} Nxc6 {Takes the offered knight, leaving you a pawn ahead against quick development.} dxc6 d3 {Protects e4. Remember this move.} Bc5 Be2 {Covers your king. Bg5 here would be a blunder.} h5 {Another mistake. Black wants ...Ng4.} c3 {Prepares d4.} Ng4 d4 {Cuts the bishop's line to f2. You are well ahead.}`},
  {name:"Petroff: punishing the copy",pgn:`e4 {Takes central space and opens lines for the bishop and queen.} e5 Nf3 {Develops and attacks e5, so Black has to respond.} Nf6 Nxe5 {Takes the free pawn on e5 and eyes f7 and d7.} Nxe4 {Copying you is risky. ...d6 first is safer.} Qe2 {Attacks the e4 knight.} Qe7 {Needed. If the knight just runs, Nc6+ uncovers check and wins the queen.} Qxe4 {Takes the knight on e4; Black can win yours back, but you come out ahead.} d6 {Wins the knight back, since yours is pinned.} d4 {Supports your knight on e5, which is pinned against your queen.} dxe5 dxe5 {Takes back and leaves you a pawn ahead with the centre.} Nc6 Nc3 {Develops fast. If ...Qxe5, trade queens and you lead in development.}`},
  {name:"Meeting 3...Be7",pgn:`e4 {Takes central space and opens lines for the bishop and queen.} e5 Nf3 {Develops and attacks e5, so Black has to respond.} Nc6 Bc4 {The Italian bishop. It eyes f7, which only the king defends.} Be7 {A careful reply. The bishop covers g5.} d4 {Open the centre.} d6 d5 {Takes space and pushes the knight back.} Nb8 Bd3 {Steps behind the pawn and guards e4.} Nf6 c4 {Supports d5.} O-O Nc3 {You have more room to move.}`}
 ],
 units:[
  {"title":"Légal's trap: the bait","goal":"set up the pin and break it with Nxe5","line":"Légal's trap: how to set it","plies":[3,9]},
  {"title":"Légal's trap: the mate","goal":"finish with Bxf7+ and Nd5 mate","line":"Légal's trap: how to set it","plies":[9,13]},
  {"title":"The Traxler","goal":"take on f7 with the bishop and castle","line":"Meeting the Traxler 4...Bc5","plies":[7,11]},
  {"title":"Traxler: hold the pawn","goal":"retreat the knight and protect e4","line":"Meeting the Traxler 4...Bc5","plies":[12,19]},
  {"title":"5...Na5: keep the pawn","goal":"check on b5 and trade on c6","line":"Meeting 5...Na5 after Ng5","plies":[10,13]},
  {"title":"5...Na5: get home safely","goal":"retreat with Bd3 and Nf3, then castle","line":"Meeting 5...Na5 after Ng5","plies":[14,19]},
  {"title":"Stafford: stay calm","goal":"answer the gambit with d3 and Be2","line":"Stafford Gambit: how not to get caught","plies":[3,11]},
  {"title":"Stafford: shut the door","goal":"block the attack with c3 and d4","line":"Stafford Gambit: how not to get caught","plies":[12,15]},
  {"title":"The copy trap","goal":"use Qe2 against a copied ...Nxe4","line":"Petroff: punishing the copy","plies":[5,9]},
  {"title":"After the copy","goal":"come out of it with d4 and Nc3","line":"Petroff: punishing the copy","plies":[10,15]},
  {"title":"Meeting 3...Be7","goal":"take space with d4 and d5","line":"Meeting 3...Be7","plies":[6,9]},
  {"title":"3...Be7: hold the space","goal":"back up your pawns with Bd3 and c4","line":"Meeting 3...Be7","plies":[10,15]}
 ],
 quizzes:[
  {"fen":"r1bqk2r/pppp1ppp/2n2n2/2b1p1N1/2B1P3/8/PPPP1PPP/RNBQK2R w KQkq - 6 5","ask":"Black ignored f7. What is the best way to hit it?","options":["Bxf7+","d3","O-O"],"answer":0,"why":"Bxf7+ takes a pawn with check. The quieter moves give Black the attack."},
  {"fen":"r1bqk2r/ppp2ppp/2p2n2/2b5/4P3/3P4/PPP2PPP/RNBQKB1R w KQkq - 1 6","ask":"Black is hoping for a slip. Which move is safe?","options":["Bg5","Be2","Nd2"],"answer":1,"why":"Be2 covers your king. Bg5 allows ...Nxe4, and taking the queen then walks into mate."},
  {"fen":"r1bqkb1r/ppp2ppp/5n2/n2Pp1N1/2B5/8/PPPP1PPP/RNBQK2R w KQkq - 1 6","ask":"Black hits your c4 bishop. What keeps you on top?","options":["Bb3","Bb5+","O-O"],"answer":1,"why":"Bb5+ saves the bishop with check."}
 ],
 punish:[
  {"fen":"rn1qkbnr/ppp2p1p/3p2p1/4p3/2B1P1b1/2N2N2/PPPP1PPP/R1BQK2R w KQkq - 0 5","ask":"Black played ...g6. Break the pin.","best":["f3e5"],"before":"rn1qkbnr/ppp2ppp/3p4/4p3/2B1P1b1/2N2N2/PPPP1PPP/R1BQK2R b KQkq - 3 4","hint":"Look at the pinned knight. What if it moves anyway?","why":"Nxe5 wins. Taking your queen allows Bxf7+ and Nd5 mate."},
  {"fen":"rn1qkbnr/ppp2p1p/3p2p1/4N3/2B1P3/2N5/PPPP1PPP/R1BbK2R w KQkq - 0 6","ask":"Black took your queen. What now?","best":["c4f7"],"before":"rn1qkbnr/ppp2p1p/3p2p1/4N3/2B1P1b1/2N5/PPPP1PPP/R1BQK2R b KQkq - 0 5","hint":"There is a check next to the king.","why":"Bxf7+ Ke7 Nd5 is mate."},
  {"fen":"rnbqkb1r/pppp1ppp/5n2/4N3/8/8/PPPPQPPP/RNB1KB1R w KQkq - 2 5","ask":"The black knight ran away. Punish it.","best":["e5c6"],"before":"rnbqkb1r/pppp1ppp/8/4N3/4n3/8/PPPPQPPP/RNB1KB1R b KQkq - 1 4","hint":"Move your own knight off the file with a threat.","why":"Nc6+ is check from your queen, and the knight attacks Black's queen."}
 ],
 targets:[
  {"fen":"r1bqk2r/pppp1ppp/2n2n2/2b1p1N1/2B1P3/8/PPPP1PPP/RNBQK2R w KQkq - 6 5","ask":"Tap the square near your king that the c5 bishop aims at.","squares":["f2"],"why":"Only your king guards f2."},
  {"fen":"rnbqkb1r/pppp1ppp/5n2/4N3/8/8/PPPPQPPP/RNB1KB1R w KQkq - 2 5","ask":"Tap the square where your knight gives check and attacks the queen.","squares":["c6"],"why":"From c6 it attacks d8, and it opens your queen's line to the king."}
 ]
};
