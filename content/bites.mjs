// Bite content for the opening paths. plies are 1-based and inclusive (ply 1 is White's first move).
// Lines from more/lines.mjs come after the lines in openings.mjs.
export default {
italian:{
 units:[
  {"title":"The Italian start","goal":"develop e4, Nf3 and Bc4 and aim at f7","line":"Quiet main line (Giuoco Pianissimo)","plies":[1,6]},
  {"title":"The quiet build-up","goal":"support the centre with c3 and d3","line":"Quiet main line (Giuoco Pianissimo)","plies":[7,12]},
  {"title":"Quiet middlegame","goal":"place your rook on e1 and keep your bishop safe","line":"Quiet main line (Giuoco Pianissimo)","plies":[13,17]},
  {"title":"The d4 break","goal":"meet 3...Bc5 4.c3 with an immediate d4","line":"Centre break with d4","plies":[7,11]},
  {"title":"After the check","goal":"block ...Bb4+ and finish developing","line":"Centre break with d4","plies":[12,19]},
  {"title":"Two Knights made safe","goal":"meet 3...Nf6 calmly with d3","line":"Two Knights: solid d3","plies":[6,13]},
  {"title":"Do not fall for ...Nd4","goal":"answer 3...Nd4 without grabbing e5","line":"Punishing ...Nd4? greed","plies":[5,9]},
  {"title":"The Fried Liver chance","goal":"use Ng5 when Black recaptures on d5 with the knight","line":"Fried Liver","plies":[7,17]}
 ],
 quizzes:[
  {"fen":"r1bqkbnr/pppp1ppp/2n5/4p3/4P3/5N2/PPPP1PPP/RNBQKB1R w KQkq - 2 3","ask":"You play Bc4. Why does the bishop go to c4?","options":["It aims at f7","It defends the e4 pawn","It stops Black castling at once"],"answer":0,"why":"Only the king guards f7, so the bishop looks at the weakest square."},
  {"fen":"r1bqk1nr/pppp1ppp/2n5/2b1p3/2B1P3/5N2/PPPP1PPP/RNBQK2R w KQkq - 4 4","ask":"You play c3. What is the main point of c3?","options":["To attack the bishop on c5","To get the c1 bishop out","To prepare d4 with a pawn able to recapture"],"answer":2,"why":"With c3 in place, ...exd4 can be met by cxd4."},
  {"fen":"r1bqk2r/ppp2ppp/2np1n2/2b1p3/2B1P3/2PP1N2/PP3PPP/RNBQK2R w KQkq - 0 6","ask":"You play O-O. Why castle now?","options":["It wins the e5 pawn","The king gets safe before the centre opens","It develops the queen's bishop"],"answer":1,"why":"Development and king safety come before attacking."},
  {"fen":"r1bq1rk1/1pp2ppp/p1np1n2/2b1p3/2B1P3/2PP1N2/PP3PPP/RNBQR1K1 w - - 0 8","ask":"You play a4. What does a4 do here?","options":["Stops ...b5 and leaves a2 free for the bishop","It opens the a-file at once","It stops ...Bg4"],"answer":0,"why":"The bishop on c4 can be chased by ...b5, and a4 takes that away."},
  {"fen":"r1bqkbnr/pppp1ppp/8/4p3/2BnP3/5N2/PPPP1PPP/RNBQK2R w KQkq - 4 4","ask":"You play Nxd4. Black played 3...Nd4. Why not take on e5?","options":["...Nxc2+ then wins material by force","The d4 knight is defending e5","...Qg5 then hits the knight and g2"],"answer":2,"why":"The natural grab runs into a double attack. Trade on d4 instead."},
  {"fen":"r1bq1rk1/1pp2ppp/p1np1n2/2b1p3/2B1P3/2PP1N2/PP3PPP/RNBQR1K1 w - - 0 8","ask":"Black played ...a6, ready to chase your bishop with ...b5. What now?","options":["a4","b3","h4"],"answer":0,"why":"a4 stops ...b5. After b3, ...b5 comes anyway and your bishop can be traded by ...Nxd5."},
  {"fen":"r1bqk2r/p1pp1pp1/2p2n1p/2b5/2B1P3/2N5/PPP2PPP/R1BQK2R w KQkq - 0 8","ask":"Black has just recaptured on c6. How do you keep the pressure on?","options":["Bd3","Be2","e5"],"answer":2,"why":"e5 hits the f6 knight. A quiet Bd3 lets Black castle and catch up."},
  {"fen":"r1b1k1nr/ppp2ppp/2n3q1/2bpP3/2BP4/5N2/PP3PPP/RNBQK2R w KQkq d6 0 8","ask":"Black played ...d5, attacking your bishop. What now?","options":["Bb3","Bxd5","Bb5"],"answer":1,"why":"Bxd5 just takes the pawn, and your e5 pawn keeps Black cramped. Bb3 lets ...Bb6 and Black regroups."},
  {"fen":"r1bqk2r/pppp1ppp/2n2n2/2b1p3/2B1P3/2P2N2/PP1P1PPP/RNBQK2R w KQkq - 1 5","ask":"Black played ...Nf6 and is hitting your e4 pawn. What now?","options":["Bb3","Bb5","d3"],"answer":2,"why":"d3 defends e4. Bb3 looks safe but simply lets ...Nxe4 take the pawn."},
  {"fen":"r1bqkbnr/pppp1ppp/8/8/2BpP3/8/PPPP1PPP/RNBQK2R w KQkq - 0 5","ask":"Black has just recaptured on d4. What now?","options":["O-O","Bd5","Bb5"],"answer":0,"why":"Castle: you are ahead in development. Bb5 runs into ...Qg5, hitting bishop and g2."}
 ],
 punish:[
  {"fen":"rnbqkbnr/pppp2pp/5p2/4p3/4P3/5N2/PPPP1PPP/RNBQKB1R w KQkq - 0 3","ask":"Black played ...f6. What is the strongest reply?","best":["f3e5"],"before":"rnbqkbnr/pppp1ppp/8/4p3/4P3/5N2/PPPP1PPP/RNBQKB1R b KQkq - 1 2","hint":"Black's last move opened lines to the king. Is e5 really defended?","why":"Nxe5! If ...fxe5, Qh5+ hunts the king and picks up material."},
  {"fen":"rnbqkbnr/pppp2pp/8/4p3/4P3/8/PPPP1PPP/RNBQKB1R w KQkq - 0 4","ask":"Black played ...fxe5. What is the strongest reply?","best":["d1h5"],"before":"rnbqkbnr/pppp2pp/5p2/4N3/4P3/8/PPPP1PPP/RNBQKB1R b KQkq - 0 3","hint":"Black's king is open. Which check also attacks something?","why":"Qh5+ forks the king and e5. After ...g6, Qxe5+ forks again and wins the h8 rook."},
  {"fen":"r2qkbnr/ppp2ppp/2np4/4p2b/2B1P3/2N2N1P/PPPP1PP1/R1BQK2R w KQkq - 1 6","ask":"Black played ...Bh5. What is the strongest reply?","best":["f3e5"],"before":"r2qkbnr/ppp2ppp/2np4/4p3/2B1P1b1/2N2N1P/PPPP1PP1/R1BQK2R b KQkq - 0 5","hint":"Your knight looks pinned. Check whether it really is.","why":"The pin is fake: Nxe5! If ...Bxd1, Bxf7+ Ke7 Nd5 is mate. After ...Nxe5, Qxh5."},
  {"fen":"r1bqkb1r/ppppnpp1/2n4p/4p1N1/2B1P3/8/PPPP1PPP/RNBQK2R w KQkq - 0 5","ask":"Black played ...h6. What is the strongest reply?","best":["c4f7"],"before":"r1bqkb1r/ppppnppp/2n5/4p1N1/2B1P3/8/PPPP1PPP/RNBQK2R b KQkq - 5 4","hint":"Look at every check on the Black king.","why":"Bxf7 is mate. Your g5 knight guards the bishop and Black's own pieces box in the king."},
  {"fen":"r1bqk2r/pppp1ppp/1bn2n2/8/2BPP3/5N2/PP3PPP/RNBQK2R w KQkq - 1 7","ask":"Black played ...Bb6. Use your centre to gain time.","best":["e4e5","d4d5"],"before":"r1bqk2r/pppp1ppp/2n2n2/2b5/2BPP3/5N2/PP3PPP/RNBQK2R b KQkq - 0 6","hint":"One of your centre pawns can attack a Black piece.","why":"e5 kicks the f6 knight, and d5 would kick the c6 knight. Your big centre gains time either way."},
  {"fen":"r1bqkbnr/ppp2pp1/3p3p/4n3/2B1P3/5N2/PPP2PPP/RNBQK2R w KQkq - 0 6","ask":"Black played ...Nxe5. What is the strongest reply?","best":["f3e5"],"before":"r1bqkbnr/ppp2pp1/2np3p/4P3/2B1P3/5N2/PPP2PPP/RNBQK2R b KQkq - 0 5","hint":"f7 and the Black queen are connected. Look for a capture first.","why":"Nxe5! If ...dxe5, Bxf7+ drags the king away and your queen takes on d8."}
 ],
 targets:[
  {"fen":"r1bqkbnr/pppp1ppp/2n5/4p3/2B1P3/5N2/PPPP1PPP/RNBQK2R b KQkq - 3 3","ask":"Tap the Black square your bishop is aiming at.","squares":["f7"],"why":"The c4 bishop looks straight at f7."},
  {"fen":"r1bqk1nr/pppp1ppp/2n5/2b1p3/2B1P3/5N2/PPPP1PPP/RNBQK2R w KQkq - 4 4","ask":"Black's bishop has arrived on c5. Tap the square near your king it looks at.","squares":["f2"],"why":"The bishop on c5 aims at f2, which only your king guards."},
  {"fen":"r1bqkbnr/pppp1ppp/8/4p3/2BnP3/5N2/PPPP1PPP/RNBQK2R w KQkq - 4 4","ask":"The knight on d4 is bait. If you take on e5, Black plays ...Qg5. Tap the pawn near your king it will then attack.","squares":["g2"],"why":"From g5 the queen hits both the e5 knight and g2."},
  {"fen":"r1bqkb1r/pppp1ppp/2n2n2/4p3/2B1P3/5N2/PPPP1PPP/RNBQK2R w KQkq - 4 4","ask":"What is Black attacking with 3...Nf6? Tap the pawn.","squares":["e4"],"why":"The knight hits e4, so d3 protects it."},
  {"fen":"r1bqk1nr/pppp1ppp/2n5/2b1p3/2B1P3/2P2N2/PP1P1PPP/RNBQK2R b KQkq - 0 4","ask":"You played c3. Tap the square where your d-pawn wants to go.","squares":["d4"],"why":"c3 prepares d4."}
 ],
 setup:{"fen":"rnbqkbnr/pppp1ppp/8/4p3/4P3/8/PPPP1PPP/RNBQKBNR w KQkq - 0 2","pieces":[{"piece":"B","to":"c4"},{"piece":"N","to":"f3"},{"piece":"K","to":"g1"}],"why":"Get your two kingside pieces out and castle. This is the start of the Italian."}
},
london:{
 units:[
  {"title":"The London start","goal":"get the bishop to f4 before playing e3","line":"Main setup","plies":[1,6]},
  {"title":"The pyramid","goal":"build d4, e3 and c3 and develop both knights","line":"Main setup","plies":[7,12]},
  {"title":"Aiming at h7","goal":"keep your bishop and point the other at h7","line":"Main setup","plies":[13,15]},
  {"title":"Meeting ...Qb6","goal":"answer the attack on b2 with Qb3","line":"Facing ...Qb6","plies":[5,9]},
  {"title":"After the queens look","goal":"prepare the e4 break","line":"Facing ...Qb6","plies":[10,15]},
  {"title":"Against ...g6","goal":"set up with Be2 and h3","line":"Against the King's Indian setup","plies":[1,13]},
  {"title":"Early ...Bf5","goal":"hit d5 with c4 and Qb3","line":"Early ...Bf5","plies":[5,15]},
  {"title":"The Englund trap","goal":"meet 1...e5 and win after ...Qb4+","line":"Against an early ...e5 try","plies":[1,17]}
 ],
 quizzes:[
  {"fen":"rnbqkbnr/ppp1pppp/8/3p4/3P4/8/PPP1PPPP/RNBQKBNR w KQkq - 0 2","ask":"You play Bf4. Why does the bishop come out before e3?","options":["To take on c7 next move","e3 would shut it in","To stop ...Nf6"],"answer":1,"why":"Once e3 is played the c1 bishop cannot get to f4."},
  {"fen":"r1bqkb1r/pp2pppp/2n2n2/2pp4/3P1B2/2P1P3/PP3PPP/RN1QKBNR w KQkq - 1 5","ask":"You play Nd2. Why does the knight go to d2 first?","options":["It keeps Qb3 available against ...Qb6","It attacks d5","It prepares to castle long"],"answer":0,"why":"From d2 the knight leaves the queen's path to b3 open."},
  {"fen":"r1bqk2r/pp3ppp/2nbpn2/2pp4/3P1B2/2P1PN2/PP1N1PPP/R2QKB1R w KQkq - 2 7","ask":"You play Bg3. Why retreat to g3?","options":["It attacks the king now","It defends b2","If Black takes, the h-file opens for your rook"],"answer":2,"why":"hxg3 gives your rook an open file."},
  {"fen":"rnbq1rk1/ppp1ppbp/3p1np1/8/3P1B2/4PN2/PPP1BPPP/RN1QK2R w KQ - 0 6","ask":"You play h3. What is h3 for?","options":["It prepares long castling","It gives the bishop a retreat on h2","It stops ...e5"],"answer":1,"why":"If ...Nh5 comes, the bishop steps back to h2."},
  {"fen":"rnbqkb1r/pp2pppp/5n2/2pp4/3P1B2/4P3/PPP2PPP/RN1QKBNR w KQkq - 0 4","ask":"You play c3. What does c3 do?","options":["Makes d4 very solid","Attacks the c5 pawn","Gets ready to castle long"],"answer":0,"why":"c3 and e3 both support d4."},
  {"fen":"r1bq1rk1/pp3ppp/2nbpn2/2pp4/3P4/2P1PNB1/PP1N1PPP/R2QKB1R w KQ - 4 8","ask":"Black has castled. What is the best square for your next piece?","options":["Nh4","Bf4","Bd3"],"answer":2,"why":"Bd3 aims at h7. Nh4 hunts the bishop, but ...Bxg3 hxg3 e5 cracks the centre open."},
  {"fen":"r1b1kb1r/pp3ppp/1qn1pn2/3p4/2pP1B2/2P1P3/PPQN1PPP/R3KBNR w KQkq - 0 8","ask":"Black played ...e6. What is your best developing move?","options":["Be5","f3","Ngf3"],"answer":2,"why":"Ngf3 develops. Be5 looks active, but ...Nxe5 dxe5 Nd7 goes after your pawn."},
  {"fen":"r1bqkb1r/pp2pppp/2n2n2/2pp4/3P1B2/2P1P3/PP3PPP/RN1QKBNR w KQkq - 1 5","ask":"Black played ...Nc6. What do you do next?","options":["c4","Bg5","Nd2"],"answer":2,"why":"Nd2 keeps Qb3 in reserve. c4 is tempting, but ...Qb6 then hits b2 and d4."},
  {"fen":"r1b1kbnr/pp2pppp/1qn5/2pp4/3P1B2/2P1P3/PP3PPP/RN1QKBNR w KQkq - 1 5","ask":"Black's queen has come to b6, attacking b2. What now?","options":["dxc5","Bg3","Qb3"],"answer":2,"why":"Qb3 guards b2 and offers a trade. dxc5 looks free, but ...Qxb2 invades."},
  {"fen":"rnbq1rk1/ppp1ppbp/3p1np1/8/3P1B2/4PN2/PPP1BPPP/RN1QK2R w KQ - 0 6","ask":"Black played ...d6 and may chase your bishop with ...Nh5. What now?","options":["h3","e4","Bb5"],"answer":0,"why":"h3 gives the bishop a home on h2. e4 looks bold, but ...Nxe4 just takes it."}
 ],
 punish:[
  {"fen":"rnb1kbnr/pp2pppp/8/3p4/3P1B2/2N5/PqP2PPP/R2QKBNR w KQkq - 0 6","ask":"Black played ...Qxb2. What is the strongest reply?","best":["c3d5"],"before":"rnb1kbnr/pp2pppp/1q6/3p4/3P1B2/2N5/PPP2PPP/R2QKBNR b KQkq - 2 5","hint":"Black's queen went pawn hunting. What can your knight threaten now?","why":"Nxd5! It threatens Nc7+, forking king and rook. The pawn grab has left Black behind."},
  {"fen":"rnb1k2r/pp3ppp/4pn2/2pp4/3P1P2/2PB1N2/Pq1Q1PPP/RN2K2R w KQkq - 0 9","ask":"Black played ...Qxb2. What is the strongest reply?","best":["d2b2"],"before":"rnb1k2r/pp3ppp/1q2pn2/2pp4/3P1P2/2PB1N2/PP1Q1PPP/RN2K2R b KQkq - 2 8","hint":"Before anything clever, check what Black's last move left unguarded.","why":"Just take the queen: your queen on d2 guards b2. Black gave the queen up for one pawn."},
  {"fen":"rnb1kbnr/pp2pppp/1q6/3p4/2pP1B2/2N1P3/PPP2PPP/R2QKBNR w KQkq - 0 5","ask":"Black played ...c4. What is the strongest reply?","best":["c3d5"],"before":"rnb1kbnr/pp2pppp/1q6/2pp4/3P1B2/2N1P3/PPP2PPP/R2QKBNR b KQkq - 2 4","hint":"Is there a capture that also attacks the Black queen?","why":"Nxd5! The knight takes a pawn and hits the queen, so Black cannot deal with everything."},
  {"fen":"rn1q1rk1/ppp1ppbp/3p1np1/8/3P1B2/4PN1b/PPP1BPP1/RN1QK2R w KQ - 0 7","ask":"Black played ...Bxh3. What is the strongest reply?","best":["h1h3"],"before":"rnbq1rk1/ppp1ppbp/3p1np1/8/3P1B2/4PN1P/PPP1BPP1/RN1QK2R b KQ - 0 6","hint":"Two of your pieces can take back. Which keeps your pawns tidy?","why":"Rxh3! Black gave a bishop for one pawn. Taking with the rook keeps your pawns whole."},
  {"fen":"rn2k2r/pp3ppp/1qp1pn2/2bp1b2/3P1B2/1QN1P3/PP3PPP/R3KBNR w KQkq - 0 8","ask":"Black played ...Bxc5. What is the strongest reply?","best":["d4c5"],"before":"rn2kb1r/pp3ppp/1qp1pn2/2Pp1b2/3P1B2/1QN1P3/PP3PPP/R3KBNR b KQkq - 0 7","hint":"Check which of your pawns now touches a Black piece.","why":"dxc5 wins the bishop. Even after ...Qxc5 you have a whole piece for two pawns."},
  {"fen":"r2qk2r/pp1b1ppp/2nbpn2/2pp4/3P4/2P1PNB1/PP1N1PPP/R2QKB1R w KQkq - 4 8","ask":"Black played ...Bd7. What is the strongest reply?","best":["g3d6"],"before":"r1bqk2r/pp3ppp/2nbpn2/2pp4/3P4/2P1PNB1/PP1N1PPP/R2QKB1R b KQkq - 3 7","hint":"Black's last move blocked one of the queen's lines.","why":"Bxd6! ...Bd7 cut the Black queen off from d6, so the bishop there is loose."}
 ],
 targets:[
  {"fen":"r1bq1rk1/pp3ppp/2nbpn2/2pp4/3P4/2PBPNB1/PP1N1PPP/R2QK2R b KQ - 5 8","ask":"Your d3 bishop aims at the Black king's side. Tap the pawn it looks at.","squares":["h7"],"why":"The b1 to h7 diagonal ends on h7."},
  {"fen":"r1b1kbnr/pp2pppp/1qn5/2pp4/3P1B2/2P1P3/PP3PPP/RN1QKBNR w KQkq - 1 5","ask":"Black played ...Qb6. Tap the pawn it is attacking.","squares":["b2"],"why":"The bishop left c1, so b2 has lost a defender."},
  {"fen":"rnbqkbnr/ppp1pppp/8/3p4/3P1B2/8/PPP1PPPP/RN1QKBNR b KQkq - 1 2","ask":"Tap the Black pawn your f4 bishop looks at on the queenside.","squares":["c7"],"why":"The f4 bishop looks along the diagonal to c7."},
  {"fen":"r1bqkb1r/pp3ppp/2n1pn2/2pp4/3P1B2/2P1PN2/PP1N1PPP/R2QKB1R b KQkq - 1 6","ask":"You have the pyramid. Tap the strong central square your f3 knight can jump to.","squares":["e5"],"why":"e5 is supported by d4 and by the f4 bishop."},
  {"fen":"rn1qkbnr/pp3ppp/2p1p3/3p1b2/2PP1B2/4P3/PP3PPP/RN1QKBNR w KQkq - 0 5","ask":"Black's bishop left the queenside. Tap the pawn Qb3 will hit.","squares":["b7"],"why":"With the bishop on f5, b7 has no help from it."}
 ],
 setup:{"fen":"rnbqkbnr/ppp1pppp/8/3p4/3P4/8/PPP1PPPP/RNBQKBNR w KQkq - 0 2","pieces":[{"piece":"B","to":"f4"},{"piece":"P","to":"e3"},{"piece":"N","to":"f3"},{"piece":"P","to":"c3"},{"piece":"N","to":"d2"},{"piece":"B","to":"d3"}],"why":"Build the London: bishop out first, then the pyramid."}
},
qg:{
 units:[
  {"title":"The gambit move","goal":"offer the c-pawn to fight for d5","line":"Declined: Exchange","plies":[1,6]},
  {"title":"Fixing the structure","goal":"exchange on d5 and pin the knight","line":"Declined: Exchange","plies":[7,12]},
  {"title":"The Exchange plan","goal":"develop so that f3 and e4 stay possible","line":"Declined: Exchange","plies":[13,17]},
  {"title":"Taken: stay calm","goal":"stop ...e5 and win the pawn back","line":"Accepted: win the pawn back","plies":[3,9]},
  {"title":"The quiet pull","goal":"finish the accepted line into a queenless middlegame","line":"Accepted: win the pawn back","plies":[10,16]},
  {"title":"Meeting the Slav","goal":"stop ...b5 with a4","line":"Slav","plies":[3,11]},
  {"title":"Punish pawn grabbing","goal":"break up ...b5 with a4","line":"Greedy ...b5 after taking","plies":[5,13]},
  {"title":"When Black copies","goal":"take on d5 first and gain time on the queen","line":"Symmetrical 2...c5","plies":[3,13]}
 ],
 quizzes:[
  {"fen":"rnbqkbnr/ppp1pppp/8/3p4/3P4/8/PPP1PPPP/RNBQKBNR w KQkq - 0 2","ask":"You play c4. What is c4 for?","options":["To open a path for the c1 bishop","To stop ...Nf6","To attack d5 from the side"],"answer":2,"why":"If Black takes, you get the centre."},
  {"fen":"rnbqkb1r/ppp2ppp/4pn2/3p4/2PP4/2N5/PP2PPPP/R1BQKBNR w KQkq - 2 4","ask":"You play cxd5. Why take on d5 now?","options":["It wins a pawn for good","It fixes the pawn structure so the plan is clear","To bring the c3 knight to d5 next"],"answer":1,"why":"After ...exd5 you know where Black's pawns will stay."},
  {"fen":"rnbqkb1r/ppp2ppp/5n2/3p4/3P4/2N5/PP2PPPP/R1BQKBNR w KQkq - 0 5","ask":"You play Bg5. What does Bg5 do?","options":["Pins the knight that defends d5","Stops ...c5","Prepares to castle long"],"answer":0,"why":"The f6 knight is one of the defenders of d5."},
  {"fen":"rnbqkb1r/pp2pppp/2p2n2/8/2pP4/2N2N2/PP2PPPP/R1BQKB1R w KQkq - 0 5","ask":"You play a4. Why a4?","options":["To give the queen's rook a quick way out","To stop ...Bf5","It stops ...b5, which would hold the pawn"],"answer":2,"why":"Without ...b5 the c4 pawn will fall back to you."},
  {"fen":"r1bq1rk1/pppnbppp/5n2/3p2B1/3P4/2NBP3/PP3PPP/R2QK1NR w KQ - 3 8","ask":"You play Nge2. Why Nge2 rather than Nf3?","options":["To add an attacker to d5","It keeps the f-pawn free for f3 and e4","To prepare long castling"],"answer":1,"why":"The knight on e2 does not block the f-pawn."},
  {"fen":"r1bq1rk1/pppnbppp/5n2/3p2B1/3P4/2NBP3/PP3PPP/R2QK1NR w KQ - 3 8","ask":"Black played ...Nbd7. Where does your next piece go?","options":["Nge2","e4","b4"],"answer":0,"why":"Nge2 keeps the f-pawn free. e4 is too soon: ...dxe4 leaves your centre loose."},
  {"fen":"rn1qk2r/pp3ppp/2p1pn2/5b2/PbBP4/2N1PN2/1P3PPP/R1BQK2R w KQkq - 1 8","ask":"Black has pinned your knight with ...Bb4. What now?","options":["e4","a5","O-O"],"answer":2,"why":"Castling takes your king off the pin. e4 looks natural, but ...Bxe4 wins a pawn."},
  {"fen":"rnbqkb1r/ppp2ppp/4pn2/8/2pP4/4PN2/PP3PPP/RNBQKB1R w KQkq - 0 5","ask":"Black played ...e6. How do you get your pawn back?","options":["Na3","e4","Bxc4"],"answer":2,"why":"Bxc4 regains it and develops. Na3 also eyes c4, but ...Bxa3 first wrecks your pawns."},
  {"fen":"rnbqkb1r/pp2pppp/2p2n2/8/2pP4/2N2N2/PP2PPPP/R1BQKB1R w KQkq - 0 5","ask":"Black has taken on c4. How do you stop the pawn being held?","options":["Nd2","a4","Be3"],"answer":1,"why":"a4 stops ...b5. Nd2 goes after c4 but lets ...Qxd4 take your d-pawn."},
  {"fen":"rnb1kbnr/pp2pppp/8/3q4/3p4/5N2/PP2PPPP/RNBQKB1R w KQkq - 0 5","ask":"Black has just taken on d4, and the queen is out on d5. What now?","options":["Nxd4","Nbd2","Nc3"],"answer":2,"why":"Nc3 hits the queen first. ...dxc3 would lose it to Qxd5. Nxd4 lets Black hit back with ...e5."}
 ],
 punish:[
  {"fen":"rnbqkbnr/p3pppp/8/1p6/2pP4/4P3/1P3PPP/RNBQKBNR w KQkq - 0 6","ask":"Black played ...cxb5. What is the strongest reply?","best":["d1f3"],"before":"rnbqkbnr/p3pppp/2p5/1P6/2pP4/4P3/1P3PPP/RNBQKBNR b KQkq - 0 5","hint":"Black's queenside pawns have opened a long diagonal. What sits at the end?","why":"Qf3! It attacks the a8 rook on the long diagonal. After ...Nc6, Qxc6+ wins a piece."},
  {"fen":"rn1qkb1r/pp2pppp/1np5/8/3Pb3/1QN2N2/PP3PPP/R1B1KB1R w KQkq - 0 8","ask":"Black played ...Bxe4. What is the strongest reply?","best":["c3e4"],"before":"rn1qkb1r/pp2pppp/1np5/5b2/3PP3/1QN2N2/PP3PPP/R1B1KB1R b KQkq - 0 7","hint":"Black has just grabbed a pawn. Count its defenders.","why":"Nxe4 wins a whole bishop. Your c3 knight was guarding the e4 pawn."},
  {"fen":"r1bqkbnr/pppnpppp/8/3p4/2PP4/8/PP2PPPP/RNBQKBNR w KQkq - 1 3","ask":"Black played ...Nd7. What is the strongest reply?","best":["c4d5"],"before":"rnbqkbnr/ppp1pppp/8/3p4/2PP4/8/PP2PPPP/RNBQKBNR b KQkq - 0 2","hint":"Black's knight got in the way of the queen. What lost its guard?","why":"cxd5 takes a pawn. ...Nd7 blocks Black's own queen, so Black needs time to win it back."},
  {"fen":"r1bqkb1r/pppn1ppp/4pn2/3P4/3P4/2N5/PP2PPPP/R1BQKBNR w KQkq - 1 5","ask":"Black played ...Nbd7. What is the strongest reply?","best":["d5e6"],"before":"rnbqkb1r/ppp2ppp/4pn2/3P4/3P4/2N5/PP2PPPP/R1BQKBNR b KQkq - 0 4","hint":"Black never took back on d5. Can that pawn do more damage?","why":"dxe6! A second pawn falls while the d7 knight blocks Black's queen and bishop."},
  {"fen":"rn1qkbnr/p1p1pppp/8/1p3b2/P1pP4/4P3/1P3PPP/RNBQKBNR w KQkq - 1 5","ask":"Black played ...Bf5. What is the strongest reply?","best":["d1f3"],"before":"rnbqkbnr/p1p1pppp/8/1p6/P1pP4/4P3/1P3PPP/RNBQKBNR b KQkq - 0 4","hint":"Two Black pieces are loose. Can one queen move attack both?","why":"Qf3! It hits the f5 bishop and the a8 rook together. Black cannot save both."},
  {"fen":"rnb1kbnr/p3pppp/2p5/1P6/2pq4/4P3/1P3PPP/RNBQKBNR w KQkq - 0 6","ask":"Black played ...Qxd4. What is the strongest reply?","best":["e3d4"],"before":"rnbqkbnr/p3pppp/2p5/1P6/2pP4/4P3/1P3PPP/RNBQKBNR b KQkq - 0 5","hint":"Check which of your pawns touch the piece Black just moved.","why":"Just take it: exd4 wins the queen, because your e3 pawn guards d4."}
 ],
 targets:[
  {"fen":"rnbqkbnr/ppp1pppp/8/3p4/2PP4/8/PP2PPPP/RNBQKBNR b KQkq - 0 2","ask":"Tap the Black pawn that c4 attacks.","squares":["d5"],"why":"c4 hits d5 from the side."},
  {"fen":"rnbqk2r/ppp1bppp/5n2/3p2B1/3P4/2N5/PP2PPPP/R2QKBNR w KQkq - 2 6","ask":"Your g5 bishop pins a knight. Tap the knight.","squares":["f6"],"why":"The knight on f6 cannot move freely without exposing the queen."},
  {"fen":"rnbqk2r/ppp1bppp/5n2/3p2B1/3P4/2N1P3/PP3PPP/R2QKBNR b KQkq - 0 6","ask":"Tap the square your plan wants a pawn to reach later.","squares":["e4"],"why":"The Exchange structure aims for the e4 break."},
  {"fen":"rnbqkbnr/ppp1pppp/8/8/2pP4/8/PP2PPPP/RNBQKBNR w KQkq - 0 3","ask":"Black took the pawn. Tap the pawn you need to win back.","squares":["c4"],"why":"e3 and then Bxc4 regains it."},
  {"fen":"rnbqkb1r/pp2pppp/2p2n2/8/2pP4/2N2N2/PP2PPPP/R1BQKB1R w KQkq - 0 5","ask":"Black has taken on c4. Tap the square Black would like to defend it from with a pawn.","squares":["b5"],"why":"a4 stops ...b5."}
 ]
},
ruy:{
 units:[
  {"title":"Closed main line: first moves","goal":"play the opening moves of the line \"Closed main line\"","line":"Closed main line","plies":[1,8]},
  {"title":"Closed main line: the setup","goal":"carry on to the end of the line \"Closed main line\"","line":"Closed main line","plies":[9,17]},
  {"title":"Berlin: first moves","goal":"play the opening moves of the line \"Berlin\"","line":"Berlin","plies":[1,8]},
  {"title":"Berlin: the setup","goal":"carry on to the end of the line \"Berlin\"","line":"Berlin","plies":[9,16]},
  {"title":"Exchange: first moves","goal":"play the opening moves of the line \"Exchange\"","line":"Exchange","plies":[1,8]},
  {"title":"Exchange: the setup","goal":"carry on to the end of the line \"Exchange\"","line":"Exchange","plies":[9,15]}
 ],
 quizzes:[
  {"fen":"r1bqk2r/2p1bppp/p1np1n2/1p2p3/4P3/1B3N2/PPPP1PPP/RNBQR1K1 w kq - 0 8","ask":"Black played ...d6, holding e5. What is your plan's next move?","options":["Nh4","c3","h4"],"answer":1,"why":"c3 prepares d4 and gives the bishop c2. Nh4 allows ...Nd4 and loses the thread."},
  {"fen":"r1bqkb1r/1ppp1ppp/p1n2n2/4p3/B3P3/5N2/PPPP1PPP/RNBQK2R w KQkq - 2 5","ask":"Black played ...Nf6, attacking e4. What now?","options":["Bb3","O-O","Ng5"],"answer":1,"why":"Castle: Re1 can regain the pawn. Ng5 is early, and ...h6 sends it straight back."},
  {"fen":"r1b1kb1r/ppp3pp/2N2n2/1B4q1/4p3/8/PPPPQPPP/R1B1K2R w KQkq - 3 9","ask":"Black's queen has come to g5, hitting b5 and g2. What now?","options":["h4","f4","O-O"],"answer":1,"why":"f4 gains time on the queen. h4 also hits the queen, but ...Qxg2 comes in."},
  {"fen":"r1bqkbnr/1pp3pp/p1p2p2/4p3/4P3/5N2/PPPP1PPP/RNBQ1RK1 w kq - 0 6","ask":"Black played ...f6 to hold e5. How do you open the game?","options":["d4","Nxe5","h4"],"answer":0,"why":"d4 challenges e5. Nxe5 is a false sacrifice: ...fxe5 Qh5+ Kd7 wins for Black."},
  {"fen":"r2q1rk1/p1pbbppp/2pp1n2/8/3NP3/2N5/PPP2PPP/R1BQR1K1 w - - 0 10","ask":"Black has recaptured on c6. How do you develop the last bishop?","options":["b3","Nce2","g4"],"answer":0,"why":"b3 prepares Bb2. g4 grabs space, but ...Nxg4 just takes the pawn."}
 ],
 punish:[
  {"fen":"r1bqkb1r/1ppp1ppp/p1B2n2/4p3/4P3/5N2/PPPP1PPP/RNBQK2R w KQkq - 1 5","ask":"Black played ...Nf6. What is the strongest reply?","best":["c6a4"],"before":"r1bqkbnr/1ppp1ppp/p1B5/4p3/4P3/5N2/PPPP1PPP/RNBQK2R b KQkq - 0 4","hint":"Black ignored something. Which piece of yours should you look after?","why":"Ba4 keeps the bishop. If ...Nxe4, d4 opens the centre with Black's king still there."},
  {"fen":"r2qkbnr/ppp2ppp/2npb3/1B2p3/3PP3/5N2/PPP2PPP/RNBQK2R w KQkq - 1 5","ask":"Black played ...Be6. What is the strongest reply?","best":["d4d5"],"before":"r1bqkbnr/ppp2ppp/2np4/1B2p3/3PP3/5N2/PPP2PPP/RNBQK2R b KQkq - 0 4","hint":"Your d-pawn can do more than sit still.","why":"d5! It forks the c6 knight and e6 bishop with a pawn, so a piece is coming."},
  {"fen":"r2qkbnr/1ppb1ppp/p1p5/4p3/4P3/5N2/PPPP1PPP/RNBQ1RK1 w kq - 2 6","ask":"Black played ...Bd7. What is the strongest reply?","best":["f3e5"],"before":"r1bqkbnr/1pp2ppp/p1p5/4p3/4P3/5N2/PPPP1PPP/RNBQ1RK1 b kq - 1 5","hint":"Which pawn did the c6 knight use to protect?","why":"Nxe5 wins a pawn. With the c6 knight gone, e5 has no defender."},
  {"fen":"r1bqkb1r/pppp2pp/2n4n/1B2p3/4N3/5N2/PPPP1PPP/R1BQK2R w KQkq - 1 6","ask":"Black played ...Nh6. What is the strongest reply?","best":["d2d4"],"before":"r1bqkbnr/pppp2pp/2n5/1B2p3/4N3/5N2/PPPP1PPP/R1BQK2R b KQkq - 0 5","hint":"Black's knight on the edge gives you time to open the centre.","why":"d4! After ...exd4, Bxh6 gxh6 Nxd4 leaves Black's pawns in ruins."},
  {"fen":"r1bqk2r/ppppbppp/2Bn4/4p3/3P4/5N2/PPP2PPP/RNBQ1RK1 w kq - 1 7","ask":"Black played ...Be7. What is the strongest reply?","best":["c6d5"],"before":"r1bqkb1r/pppp1ppp/2Bn4/4p3/3P4/5N2/PPP2PPP/RNBQ1RK1 b kq - 0 6","hint":"Black did not take your bishop. Where is it safe and strong?","why":"Bd5! Black never took your bishop. It gets out safely, so you stay ahead: a knight for a pawn."}
 ],
 targets:[
  {"fen":"r1bqk2r/1pppbppp/p1n2n2/4p3/B3P3/5N2/PPPP1PPP/RNBQ1RK1 w kq - 4 6","ask":"Closed main line: where does your rook go now? Tap the square.","squares":["e1"],"why":"Re1. Now e4 is protected, so Bxc6 is a real threat."},
  {"fen":"r1bqkbnr/1pp3pp/p1p2p2/4p3/4P3/5N2/PPPP1PPP/RNBQ1RK1 w kq - 0 6","ask":"Exchange: where does your pawn go now? Tap the square.","squares":["d4"],"why":"d4. Trades pieces towards a good endgame."},
  {"fen":"r1bqkbnr/1ppp1ppp/p1n5/1B2p3/4P3/5N2/PPPP1PPP/RNBQK2R w KQkq - 0 4","ask":"Closed main line: where does your bishop go now? Tap the square.","squares":["a4"],"why":"Ba4. Keep the tension. Taking on c6 is not winning a pawn yet."},
  {"fen":"r1bq1rk1/2p1bppp/p1np1n2/1p2p3/4P3/1BP2N2/PP1P1PPP/RNBQR1K1 w - - 1 9","ask":"Closed main line: where does your pawn go now? Tap the square.","squares":["h3"],"why":"h3. Prevents ...Bg4 before playing d4."},
  {"fen":"r1bqkbnr/pppp2pp/2n5/1B2pp2/4P3/5N2/PPPP1PPP/RNBQK2R w KQkq - 0 4","ask":"Schliemann 3...f5: where does your knight go now? Tap the square.","squares":["c3"],"why":"Nc3. The calm, strong reply."}
 ]
},
e5:{
 units:[
  {"title":"Take the centre","goal":"meet 2.Nf3 and 3.Bc4 with sound moves","line":"Against the Italian","plies":[1,8]},
  {"title":"Italian, Black side","goal":"keep your bishop safe on a7","line":"Against the Italian","plies":[9,16]},
  {"title":"Stop the early queen","goal":"defend against Scholar's Mate","line":"Against Scholar's Mate","plies":[1,10]},
  {"title":"Fried Liver defence","goal":"answer 4.Ng5 with ...d5 and ...Na5","line":"Against the Fried Liver try","plies":[7,18]},
  {"title":"Meet the Scotch","goal":"take on d4 and hit e4","line":"Against the Scotch","plies":[5,16]},
  {"title":"Meet the Ruy Lopez","goal":"chase the bishop at the right time","line":"Against the Ruy Lopez","plies":[5,18]},
  {"title":"Meet 2.Nc3","goal":"use the knight trick safely","line":"Meeting 2.Nc3","plies":[3,20]},
  {"title":"Scotch Gambit","goal":"strike back with ...d5","line":"Scotch Gambit","plies":[5,18]}
 ],
 quizzes:[
  {"fen":"rnbqkbnr/pppp1ppp/8/4p2Q/4P3/8/PPPP1PPP/RNB1KBNR b KQkq - 1 2","ask":"You play Nc6. White played Qh5. Why ...Nc6 first?","options":["It defends the e5 pawn","It attacks the queen","It stops Bc4"],"answer":0,"why":"The queen is attacking e5, so protect it first."},
  {"fen":"r1bqkb1r/pppp1ppp/2n2n2/4p1N1/2B1P3/8/PPPP1PPP/RNBQK2R b KQkq - 5 4","ask":"You play d5. Why ...d5 against Ng5?","options":["It attacks the g5 knight","It wins a piece","It blocks the c4 bishop from f7"],"answer":2,"why":"Two pieces aim at f7 and ...d5 shuts one of them out."},
  {"fen":"r1bqkb1r/ppp2ppp/2n2n2/3Pp1N1/2B5/8/PPPP1PPP/RNBQK2R b KQkq - 0 5","ask":"You play Na5. Why ...Na5 instead of ...Nxd5?","options":["To attack the d5 pawn from the side","Taking on d5 allows a strong attack on f7","To win the g5 knight"],"answer":1,"why":"Kick the bishop first and keep your king safe."},
  {"fen":"r1bq1rk1/ppp2ppp/2np1n2/2b1p3/2B1P3/2PP1N2/PP3PPP/RNBQR1K1 b - - 3 7","ask":"You play a6. Why ...a6 here?","options":["It gives the bishop a home on a7","It threatens to win the c4 bishop","It stops White playing d4"],"answer":0,"why":"On a7 the bishop is out of reach of d4."},
  {"fen":"r1bqkbnr/pppp1ppp/2n5/4p3/3PP3/5N2/PPP2PPP/RNBQKB1R b KQkq - 0 3","ask":"You play exd4. Why take on d4?","options":["It wins a pawn for good","It stops White castling","Holding e5 would be awkward"],"answer":2,"why":"Trade and then attack e4."},
  {"fen":"r1bqk1nr/pppp1ppp/2n5/2b1p3/2B1P3/2P2N2/PP1P1PPP/RNBQK2R b KQkq - 0 4","ask":"White played c3, preparing d4. What now?","options":["Nf6","Nge7","Be7"],"answer":0,"why":"Nf6 attacks e4, so d4 is not free. Be7 retreats and lets White take the centre."},
  {"fen":"r1bqkb1r/pppp1ppp/2n2n2/4p1N1/2B1P3/8/PPPP1PPP/RNBQK2R b KQkq - 5 4","ask":"White's knight has jumped to g5, aiming at f7. What now?","options":["Nxe4","d5","Bc5"],"answer":1,"why":"d5 blocks the bishop. Nxe4 is tempting, but Bxf7+ pulls your king out."},
  {"fen":"r1bqkbnr/pppp1ppp/2n5/8/3NP3/8/PPP2PPP/RNBQKB1R b KQkq - 0 4","ask":"White recaptured on d4 with the knight. How do you hit back?","options":["Ne5","Nf6","Nh6"],"answer":1,"why":"Nf6 attacks e4 at once. Ne5 moves a piece twice and lets f4 chase it."},
  {"fen":"r1bqkbnr/pppp1ppp/2n5/8/2BpP3/5N2/PPP2PPP/RNBQK2R b KQkq - 1 4","ask":"White played Bc4 instead of taking back on d4. What now?","options":["Bd6","Nf6","h6"],"answer":1,"why":"Nf6 counterattacks e4. h6 stops Ng5 but is slow, and Nxd4 takes the pawn back."},
  {"fen":"r1bq1rk1/1pp2ppp/p1np1n2/2b1p3/4P3/1BPP1N2/PP3PPP/RNBQR1K1 b - - 1 8","ask":"White is preparing d4, which would hit your bishop. What now?","options":["Ba7","d5","b6"],"answer":0,"why":"Ba7 stays on the diagonal, out of d4's reach. d5 opens the game and loses e5."}
 ],
 punish:[
  {"fen":"r1bqkb1r/pppp1p1p/2n2np1/4p3/2B1P1P1/5Q2/PPPP1P1P/RNB1K1NR b KQkq - 0 5","ask":"White played g4. What is the strongest reply?","best":["c6d4"],"before":"r1bqkb1r/pppp1p1p/2n2np1/4p3/2B1P3/5Q2/PPPP1PPP/RNB1K1NR w KQkq - 2 5","hint":"White's kingside is loose. Start by hitting the queen.","why":"...Nd4! It hits the queen and c2. Next ...d5 opens lines and ...Bxg4 wins material."},
  {"fen":"r1bqkb1r/pppp1p1p/2n2np1/4p3/2B1P3/1Q6/PPPP1PPP/RNB1K1NR b KQkq - 3 5","ask":"White played Qb3. What is the strongest reply?","best":["c6d4"],"before":"r1bqkb1r/pppp1p1p/2n2np1/4p3/2B1P3/5Q2/PPPP1PPP/RNB1K1NR w KQkq - 2 5","hint":"White's queen is only a knight's jump from trouble.","why":"...Nd4! It hits the queen and c2. If Bxf7+ Ke7, the queen is still attacked and White loses it for a knight."},
  {"fen":"r1bqk1nr/pppp1ppp/2n5/2b1p1N1/2B1P3/8/PPPP1PPP/RNBQK2R b KQkq - 5 4","ask":"White played Ng5. What is the strongest reply?","best":["d8g5"],"before":"r1bqk1nr/pppp1ppp/2n5/2b1p3/2B1P3/5N2/PPPP1PPP/RNBQK2R w KQkq - 4 4","hint":"Look along your queen's diagonal.","why":"Just take it: ...Qxg5. Nothing defends the g5 knight, so you win a piece."},
  {"fen":"r1bqkbnr/pppp1ppp/2n5/4p2Q/4P3/7N/PPPP1PPP/RNB1KB1R b KQkq - 3 3","ask":"White played Nh3. What is the strongest reply?","best":["g8f6"],"before":"r1bqkbnr/pppp1ppp/2n5/4p2Q/4P3/8/PPPP1PPP/RNB1KBNR w KQkq - 2 3","hint":"Develop a piece with an attack on the queen.","why":"...Nf6 develops and hits the queen. White's h3 knight does nothing while you gain time."},
  {"fen":"r1bqkb1r/pppp1ppp/2n2n2/4p3/2B1P3/N4N2/PPPP1PPP/R1BQK2R b KQkq - 5 4","ask":"White played Na3. What is the strongest reply?","best":["f8a3"],"before":"r1bqkb1r/pppp1ppp/2n2n2/4p3/2B1P3/5N2/PPPP1PPP/RNBQK2R w KQkq - 4 4","hint":"A knight on the rim can be traded to damage pawns. Then look at e4.","why":"...Bxa3 bxa3 Nxe4: you win the e4 pawn and leave White with doubled a-pawns."},
  {"fen":"r1bqkbnr/1ppp1ppp/p1n5/1B2p3/4P3/N4N2/PPPP1PPP/R1BQK2R b KQkq - 1 4","ask":"White played Na3. What is the strongest reply?","best":["a6b5"],"before":"r1bqkbnr/1ppp1ppp/p1n5/1B2p3/4P3/5N2/PPPP1PPP/RNBQK2R w KQkq - 0 4","hint":"White ignored your question to the bishop.","why":"...axb5 wins the bishop, which White left hanging. Nxb5 only gets a pawn back."}
 ],
 targets:[
  {"fen":"r1bqkbnr/pppp1ppp/2n5/4p2Q/2B1P3/8/PPPP1PPP/RNB1K1NR b KQkq - 3 3","ask":"White has Qh5 and Bc4. Tap the square where mate is threatened.","squares":["f7"],"why":"Queen and bishop both aim at f7."},
  {"fen":"r1bqkb1r/pppp1ppp/2n2n2/4p1N1/2B1P3/8/PPPP1PPP/RNBQK2R b KQkq - 5 4","ask":"White played Ng5. Tap the square two White pieces attack.","squares":["f7"],"why":"The knight and the bishop both hit f7."},
  {"fen":"rnbqkbnr/pppp1ppp/8/4p2Q/4P3/8/PPPP1PPP/RNB1KBNR b KQkq - 1 2","ask":"Qh5 hits your unguarded centre pawn. Tap it.","squares":["e5"],"why":"From h5 the queen looks at e5 along the rank."},
  {"fen":"rnbqkb1r/pppp1ppp/8/4p3/2B1n3/2N5/PPPP1PPP/R1BQK1NR w KQkq - 0 4","ask":"You took on e4. Tap the square White can now threaten with Qh5.","squares":["f7"],"why":"After Qh5 the queen and bishop both aim at f7."},
  {"fen":"r1bqkb1r/pppp1ppp/2n2n2/8/3NP3/8/PPP2PPP/RNBQKB1R w KQkq - 1 5","ask":"Your knight came to f6. Tap the White pawn it attacks.","squares":["e4"],"why":"...Nf6 hits e4 at once."}
 ]
},
caro:{
 units:[
  {"title":"The Caro start","goal":"meet 1.e4 with ...c6 and ...d5","line":"Classical","plies":[1,6]},
  {"title":"Get the bishop out","goal":"develop to f5 with tempo","line":"Classical","plies":[7,12]},
  {"title":"Keep it safe","goal":"answer h4 and finish with ...e6","line":"Classical","plies":[13,20]},
  {"title":"The Advance","goal":"play ...Bf5 and then ...e6","line":"Advance","plies":[5,12]},
  {"title":"Advance plans","goal":"reroute the knight and keep your bishop","line":"Advance","plies":[13,16]},
  {"title":"The Exchange","goal":"develop actively against Bd3","line":"Exchange","plies":[5,16]},
  {"title":"Two Knights","goal":"pin the f3 knight before ...e6","line":"Two Knights 2.Nc3 and 3.Nf3","plies":[1,14]},
  {"title":"The Panov","goal":"play against the isolated pawn","line":"Panov Attack","plies":[5,20]}
 ],
 quizzes:[
  {"fen":"rnbqkbnr/pppppppp/8/8/4P3/8/PPPP1PPP/RNBQKBNR b KQkq - 0 1","ask":"You play c6. What is ...c6 for?","options":["To stop Bc4 for good","It prepares ...d5 with a pawn to recapture","To attack the e4 pawn at once"],"answer":1,"why":"...d5 can then be met by ...cxd5."},
  {"fen":"rn1qkbnr/pp2pppp/2p3b1/8/3P3P/6N1/PPP2PP1/R1BQKBNR b KQkq - 0 6","ask":"You play h6. Why is ...h6 needed?","options":["It gives the bishop a square on h7","It gets ready to castle short at once","It stops Bd3"],"answer":0,"why":"Without it h5 traps the bishop."},
  {"fen":"rnbqkbnr/pp2pppp/2p5/3pP3/3P4/8/PPP2PPP/RNBQKBNR b KQkq - 0 3","ask":"You play Bf5. Why ...Bf5 before ...e6?","options":["It attacks e5","It stops White castling","...e6 would shut the bishop in"],"answer":2,"why":"The bishop should be outside the pawn chain."},
  {"fen":"rnbqkbnr/pp2pppp/8/3p4/3P4/3B4/PPP2PPP/RNBQK1NR b KQkq - 1 4","ask":"You play Nc6. Why ...Nc6?","options":["It stops Bf4","It attacks d4","It prepares long castling"],"answer":1,"why":"Your knight puts pressure on the centre."},
  {"fen":"rnbqkbnr/pp2pppp/2p5/3p4/4P3/2N2N2/PPPP1PPP/R1BQKB1R b KQkq - 1 3","ask":"You play Bg4. Why ...Bg4 here?","options":["It pins the knight before ...e6 shuts the bishop in","It stops d4 for good","It wins the f3 knight"],"answer":0,"why":"Develop the bishop first."},
  {"fen":"rnbqkbnr/pp2pppp/2p5/8/3PN3/8/PPP2PPP/R1BQKBNR b KQkq - 0 4","ask":"White has recaptured on e4 with the knight. What now?","options":["e5","Bf5","c5"],"answer":1,"why":"Bf5 develops and hits the knight. e5 is hasty: dxe5 leaves you chasing the pawn."},
  {"fen":"rnbqkbnr/pp2pppp/8/3p4/3P4/3B4/PPP2PPP/RNBQK1NR b KQkq - 1 4","ask":"White put the bishop on d3. What now?","options":["e5","Bf5","Nc6"],"answer":2,"why":"Nc6 develops and hits d4. e5 loses a pawn to dxe5, and Bf5 loses the bishop to Bxf5."},
  {"fen":"r3kb1r/pp1q1ppp/2n1pn2/3p4/3P1Bb1/1QPB1N2/PP1N1PPP/R3K2R b KQkq - 1 9","ask":"White has developed the last knight. What do you do with your dark bishop?","options":["h6","Bd6","Ne4"],"answer":1,"why":"Bd6 offers to trade the f4 bishop. Ne4 looks bold, but Nxe4 costs you a pawn."},
  {"fen":"rn1qkbnr/pp2pppp/2p3b1/8/3P3P/6N1/PPP2PP1/R1BQKBNR b KQkq - 0 6","ask":"White is threatening h5 to trap your bishop. What now?","options":["h6","Nd7","Nf6"],"answer":0,"why":"h6 makes a square on h7. After Nd7, h5 Bf5 Nxf5 takes your good bishop."},
  {"fen":"rn1qkbnr/pp2pppp/2p5/5b2/3P4/6N1/PPP2PPP/R1BQKBNR b KQkq - 2 5","ask":"White played Ng3, attacking your bishop. What now?","options":["e6","Bg6","Bd7"],"answer":1,"why":"Bg6 keeps the bishop safe. e6 lets Nxf5 hit first, and Bd7 gives White easy development."}
 ],
 punish:[
  {"fen":"r1bqkbnr/pp2pppp/2n5/1B1p4/6Q1/8/PPPP1PPP/RNB1K1NR b KQkq - 3 5","ask":"White played Qg4. What is the strongest reply?","best":["c8g4"],"before":"r1bqkbnr/pp2pppp/2n5/1B1p4/8/8/PPPP1PPP/RNBQK1NR w KQkq - 2 5","hint":"Check where your c8 bishop can go.","why":"...Bxg4 wins the queen: your c8 bishop sees g4. Bxc6+ only gets a knight back."},
  {"fen":"r1bqkb1r/pp1n1ppp/2p1pn2/6N1/2B5/1Q6/PPPP1PPP/R1B1K1NR b KQkq - 1 7","ask":"White played Qb3. What is the strongest reply?","best":["h7h6"],"before":"r1bqkb1r/pp1n1ppp/2p1pn2/6N1/2B5/5Q2/PPPP1PPP/R1B1K1NR w KQkq - 0 7","hint":"One White knight has gone far forward. Question it.","why":"...h6! The g5 knight must drop back, and then ...b5 hits the c4 bishop with gain of time."},
  {"fen":"rn1qkbnr/pp2ppp1/2p3bB/8/3P3P/6N1/PPP2PP1/R2QKBNR b KQkq - 0 7","ask":"White played Bxh6. What is the strongest reply?","best":["g8h6"],"before":"rn1qkbnr/pp2ppp1/2p3bp/8/3P3P/6N1/PPP2PP1/R1BQKBNR w KQkq - 0 7","hint":"Two pieces can recapture. Which one also develops?","why":"...Nxh6 takes the bishop and develops your knight. You are a piece for a pawn up."},
  {"fen":"r2qkbnr/pp1nppp1/2p3bB/8/3P3P/5NN1/PPP2PP1/R2QKB1R b KQkq - 0 8","ask":"White played Bxh6. What is the strongest reply?","best":["g8h6"],"before":"r2qkbnr/pp1nppp1/2p3bp/8/3P3P/5NN1/PPP2PP1/R1BQKB1R w KQkq - 2 8","hint":"Two pieces can recapture. Which one also develops?","why":"...Nxh6 takes the bishop and develops your knight. You are a piece for a pawn up."},
  {"fen":"rnbqkbnr/pp2pppp/2p5/3p4/3PP3/8/PPPB1PPP/RN1QKBNR b KQkq - 1 3","ask":"White played Bd2. What is the strongest reply?","best":["d5e4"],"before":"rnbqkbnr/pp2pppp/2p5/3p4/3PP3/8/PPP2PPP/RNBQKBNR w KQkq - 0 3","hint":"White's move left the centre short of support.","why":"...dxe4 wins a pawn. If Nc3, your queen can take on d4 as well."},
  {"fen":"rn1qkbnr/pp2pppp/2p5/5b2/3PN3/4B3/PPP2PPP/R2QKBNR b KQkq - 2 5","ask":"White played Be3. What is the strongest reply?","best":["f5e4"],"before":"rn1qkbnr/pp2pppp/2p5/5b2/3PN3/8/PPP2PPP/R1BQKBNR w KQkq - 1 5","hint":"Your bishop is already attacking something. Is it still guarded?","why":"...Bxe4 wins a knight: Be3 did nothing to defend it."}
 ],
 targets:[
  {"fen":"rnbqkbnr/pp2pppp/2p5/3p4/3PP3/8/PPP2PPP/RNBQKBNR w KQkq - 0 3","ask":"You have played ...c6 and ...d5. Tap the White pawn you are hitting.","squares":["e4"],"why":"...d5 attacks e4."},
  {"fen":"rn1qkbnr/pp2pppp/2p5/5b2/3PN3/8/PPP2PPP/R1BQKBNR w KQkq - 1 5","ask":"Your bishop went to f5. Tap the White knight it attacks.","squares":["e4"],"why":"The bishop gains time on the knight."},
  {"fen":"rn1qkbnr/pp2pppp/2p3b1/8/3P3P/6N1/PPP2PP1/R1BQKBNR b KQkq - 0 6","ask":"h4 is coming with h5. Tap the Black piece White wants to trap.","squares":["g6"],"why":"The bishop on g6 needs a way back."},
  {"fen":"r2qkbnr/pp1n1ppp/2p1p3/3pPb2/3P4/5N2/PPP1BPPP/RNBQK2R w KQkq - 2 6","ask":"You will soon play ...c5. Tap the White pawn that break attacks.","squares":["d4"],"why":"...c5 hits d4."},
  {"fen":"r2qkb1r/pp2pppp/2n2n2/3p4/3P1Bb1/2PB4/PP3PPP/RN1QK1NR w KQkq - 3 7","ask":"Your bishop has left c8. Tap the pawn it no longer protects.","squares":["b7"],"why":"Qb3 will hit b7, and ...Qd7 protects it."}
 ]
},
sicilian:{
 units:[
  {"title":"6.Be3 English Attack: first moves","goal":"play the opening moves of the line \"6.Be3 English Attack\"","line":"6.Be3 English Attack","plies":[1,8]},
  {"title":"6.Be3 English Attack: the setup","goal":"carry on to the end of the line \"6.Be3 English Attack\"","line":"6.Be3 English Attack","plies":[9,22]},
  {"title":"6.Be2 quiet: first moves","goal":"play the opening moves of the line \"6.Be2 quiet\"","line":"6.Be2 quiet","plies":[1,8]},
  {"title":"6.Be2 quiet: the setup","goal":"carry on to the end of the line \"6.Be2 quiet\"","line":"6.Be2 quiet","plies":[9,20]},
  {"title":"Alapin c3: first moves","goal":"play the opening moves of the line \"Alapin c3\"","line":"Alapin c3","plies":[1,8]},
  {"title":"Alapin c3: the setup","goal":"carry on to the end of the line \"Alapin c3\"","line":"Alapin c3","plies":[9,18]}
 ],
 quizzes:[
  {"fen":"r2q1rk1/1p1nbppp/p2pbn2/4p3/4P1P1/1NN1BP2/PPPQ3P/2KR1B1R b - - 0 11","ask":"White has thrown the g-pawn forward. How do you strike back?","options":["Bxb3","h6","b5"],"answer":2,"why":"b5 starts your own attack. h6 is slow, and h4 keeps White's pawns rolling."},
  {"fen":"rnbqkb1r/pp1ppppp/8/8/4n3/4Q3/PPPP1PPP/RNB1KBNR b KQkq - 1 4","ask":"White's queen has retreated to e3, lined up with your knight. What now?","options":["Nc6","e6","d5"],"answer":2,"why":"d5 supports the knight and opens your lines."},
  {"fen":"rnbqkb1r/pp2pppp/3p1n2/8/3NP3/2N5/PPP2PPP/R1BQKB1R b KQkq - 2 5","ask":"White has just developed Nc3. What is your next move?","options":["Bg4","a6","Be6"],"answer":1,"why":"a6 covers b5 and readies ...b5. Be6 is natural, but Nxe6 fxe6 wrecks your pawns."},
  {"fen":"rnbq1rk1/1p2bppp/p2p1n2/4p3/4P3/1NN1B3/PPP1BPPP/R2Q1RK1 b - - 5 9","ask":"White played Be3. How do you fight for d5?","options":["d5","Be6","Nfd7"],"answer":1,"why":"Be6 watches d5. Playing ...d5 at once just drops a pawn to Nxd5."},
  {"fen":"rnbqkbnr/pp1ppppp/8/2p5/4P3/2P5/PP1P1PPP/RNBQKBNR b KQkq - 0 2","ask":"White played c3, planning d4. How do you hit the centre first?","options":["Nf6","f5","b5"],"answer":0,"why":"Nf6 attacks e4 at once. f5 is loose: exf5 wins a pawn and opens your king."}
 ],
 punish:[
  {"fen":"rnbqkb1r/1p2pppp/B2p1n2/8/3NP3/2N5/PPP2PPP/R1BQK2R b KQkq - 0 6","ask":"White played Bxa6. What is the strongest reply?","best":["a8a6"],"before":"rnbqkb1r/1p2pppp/p2p1n2/8/3NP3/2N5/PPP2PPP/R1BQKB1R w KQkq - 0 6","hint":"White has just given something away. Take it back with care.","why":"Rxa6 wins the bishop. White gave a piece for one pawn."},
  {"fen":"rn1qkb1r/1p3ppp/B2pbn2/4p3/4P3/1NN1B3/PPP2PPP/R2QK2R b KQkq - 0 8","ask":"White played Bxa6. What is the strongest reply?","best":["a8a6"],"before":"rn1qkb1r/1p3ppp/p2pbn2/4p3/4P3/1NN1B3/PPP2PPP/R2QKB1R w KQkq - 2 8","hint":"White has just given something away.","why":"Rxa6 wins the bishop. Your rook gets a good file as a bonus."},
  {"fen":"r1bqkb1r/pp2pppp/1nnP4/8/2BP4/5N2/PP3PPP/RNBQK2R b KQkq - 0 8","ask":"White played exd6. What is the strongest reply?","best":["b6c4"],"before":"r1bqkb1r/pp2pppp/1nnp4/4P3/2BP4/5N2/PP3PPP/RNBQK2R w KQkq - 2 8","hint":"Two things can be captured. Which is worth more?","why":"Nxc4! Take the bishop first. The d6 pawn is not going anywhere."},
  {"fen":"rnbqkb1r/pp1ppppp/5n2/2p5/2B1P3/2P5/PP1P1PPP/RNBQK1NR b KQkq - 2 3","ask":"White played Bc4. What is the strongest reply?","best":["f6e4"],"before":"rnbqkb1r/pp1ppppp/5n2/2p5/4P3/2P5/PP1P1PPP/RNBQKBNR w KQkq - 1 3","hint":"White's centre pawn has no defender.","why":"Nxe4! If Bxf7+ Kxf7 Qh5+ Kg8, White only gets the piece back and you own the centre."},
  {"fen":"rnbqkb1r/pp2pppp/3p1n2/8/3NPB2/8/PPP2PPP/RN1QKB1R b KQkq - 2 5","ask":"White played Bf4. What is the strongest reply?","best":["e7e5"],"before":"rnbqkb1r/pp2pppp/3p1n2/8/3NP3/8/PPP2PPP/RNBQKB1R w KQkq - 1 5","hint":"One pawn move can attack two pieces.","why":"...e5 forks the knight on d4 and the bishop on f4."}
 ],
 targets:[
  {"fen":"rnbqkbnr/pp2pppp/3p4/2p5/3PP3/5N2/PPP2PPP/RNBQKB1R b KQkq - 0 3","ask":"6.Be3 English Attack: where does your pawn go now? Tap the square.","squares":["d4"],"why":"cxd4. Your c-pawn for a centre pawn. A good long-term trade."},
  {"fen":"rnbqkb1r/pp1ppppp/5n2/2Q5/4P3/8/PPPP1PPP/RNB1KBNR b KQkq - 0 3","ask":"White's queen has taken on c5. Where does your knight go now? Tap the square.","squares":["e4"],"why":"Nxe4. Wins a pawn back and hits the queen."},
  {"fen":"rnbqkb1r/1p2pppp/p2p1n2/8/3NP3/2N1B3/PPP2PPP/R2QKB1R b KQkq - 1 6","ask":"6.Be3 English Attack: where does your pawn go now? Tap the square.","squares":["e5"],"why":"e5. Gain space and kick the knight."},
  {"fen":"r2q1rk1/1p1nbppp/p2pbn2/4p3/4P1P1/1NN1BP2/PPPQ3P/2KR1B1R b - - 0 11","ask":"6.Be3 English Attack: where does your pawn go now? Tap the square.","squares":["b5"],"why":"b5. The race is on. You attack the queenside, White attacks the kingside."},
  {"fen":"r1bqkb1r/pp1ppppp/2n5/3nP3/3P4/5N2/PP3PPP/RNBQKB1R b KQkq - 0 6","ask":"Alapin c3: where does your pawn go now? Tap the square.","squares":["d6"],"why":"d6. Chip away at the centre."}
 ]
},
qgd:{
 units:[
  {"title":"Hold the centre","goal":"support d5 with ...e6 and develop","line":"Orthodox","plies":[1,8]},
  {"title":"Break the pin","goal":"play ...Be7 and castle","line":"Orthodox","plies":[9,14]},
  {"title":"Solve the c8 bishop","goal":"use ...b6 and trade pieces","line":"Orthodox","plies":[15,20]},
  {"title":"Against the London","goal":"challenge with ...c5 and ...Bd6","line":"Against the London","plies":[3,16]},
  {"title":"Against the Catalan","goal":"take on c4 at the right moment","line":"Catalan","plies":[5,16]},
  {"title":"Catalan queenside","goal":"develop the bishop to b7","line":"Catalan","plies":[13,18]},
  {"title":"The Exchange","goal":"support d5 and bring the knight to f8","line":"Exchange","plies":[5,20]},
  {"title":"The free piece trap","goal":"take on d5 and win a piece","line":"Early Bg5 trap","plies":[7,18]}
 ],
 quizzes:[
  {"fen":"rnbqkbnr/ppp1pppp/8/3p4/2PP4/8/PP2PPPP/RNBQKBNR b KQkq - 0 2","ask":"You play e6. Why ...e6?","options":["It frees the c8 bishop","It attacks c4","It supports d5 with a pawn"],"answer":2,"why":"d5 stays firm, though the c8 bishop is shut in for now."},
  {"fen":"rnbqkb1r/ppp2ppp/4pn2/3p2B1/2PP4/2N5/PP2PPPP/R2QKBNR b KQkq - 3 4","ask":"You play Be7. Why ...Be7?","options":["It wins the g5 bishop","It breaks the pin on the f6 knight","It gets ready to castle long"],"answer":1,"why":"With the bishop on e7 your knight can move again."},
  {"fen":"rnbq1rk1/ppp1bpp1/4pn1p/3p4/2PP3B/2N1PN2/PP3PPP/R2QKB1R b KQ - 1 7","ask":"You play b6. What is ...b6 for?","options":["It gives the c8 bishop a diagonal","It chases the h4 bishop","It stops cxd5"],"answer":0,"why":"The bishop can go to b7."},
  {"fen":"r1bqkb1r/pppn1ppp/5n2/3N2B1/3P4/8/PP2PPPP/R2QKBNR b KQkq - 0 6","ask":"You play Nxd5. The knight looks pinned. Why take on d5 anyway?","options":["The d7 knight blocks the g5 bishop","Your king can simply take the bishop and keep the queen","...Bb4+ wins the queen back later"],"answer":2,"why":"After Bxd8, the check on b4 regains material and you end a piece up."},
  {"fen":"rnbqkb1r/ppp1pppp/5n2/3p4/3P1B2/4P3/PPP2PPP/RN1QKBNR b KQkq - 0 3","ask":"You play c5. Why ...c5 against the London?","options":["It stops Bd3","It challenges the centre early","It wins d4"],"answer":1,"why":"Your c-pawn hits d4."},
  {"fen":"rnbqkb1r/ppp2ppp/4pn2/3p2B1/2PP4/2N5/PP2PPPP/R2QKBNR b KQkq - 3 4","ask":"White pinned your knight with Bg5. What now?","options":["b6","Be7","Qd6"],"answer":1,"why":"Be7 breaks the pin. Qd6 also steps off it, but Bxf6 gxf6 wrecks your pawns."},
  {"fen":"rnbq1rk1/p1p1bpp1/1p2pn1p/3P4/3P3B/2N1PN2/PP3PPP/R2QKB1R b KQ - 0 8","ask":"White has just taken on d5. What now?","options":["c5","Nxd5","Ne4"],"answer":1,"why":"Nxd5 takes back and trades pieces. c5 ignores the pawn: Bxf6 Bxf6 Bc4."},
  {"fen":"r1bq1rk1/pp3ppp/2nbpn2/2pp4/3P4/2PBPNB1/PP1N1PPP/R2QK2R b KQ - 5 8","ask":"White put the bishop on d3. How do you prepare your queen's bishop?","options":["b5","b6","Ne4"],"answer":1,"why":"b6 readies ...Bb7 or ...Ba6. Ne4 is tempting, but Nxe4 dxe4 Bxe4 wins a pawn."},
  {"fen":"rnbqkb1r/ppp2ppp/5n2/3p2B1/3P4/2N5/PP2PPPP/R2QKBNR b KQkq - 1 5","ask":"White pinned your knight with Bg5. How do you support d5?","options":["c6","h6","Bd7"],"answer":0,"why":"c6 supports d5 soundly. h6 asks the bishop, but Bxf6 Qxf6 Nxd5 wins a pawn and hits your queen."},
  {"fen":"rnbq1rk1/2p1bppp/p3pn2/1p6/3P4/5NP1/PPQ1PPBP/RNB2RK1 b - - 1 9","ask":"White's queen has dropped back to c2. How do you develop?","options":["Bb7","c6","Nbd7"],"answer":0,"why":"Bb7 takes the long diagonal. After Nbd7, Ne5 Nxe5 Bxa8 wins your rook."}
 ],
 punish:[
  {"fen":"r1bqkb1r/pppn1ppp/5n2/3N2B1/3P4/8/PP2PPPP/R2QKBNR b KQkq - 0 6","ask":"White played Nxd5. What is the strongest reply?","best":["f6d5"],"before":"r1bqkb1r/pppn1ppp/5n2/3p2B1/3P4/2N5/PP2PPPP/R2QKBNR w KQkq - 0 6","hint":"Your knight looks pinned. Is it really?","why":"...Nxd5! The pin is fake: if Bxd8, ...Bb4+ forces Qd2 and you end up a piece ahead."},
  {"fen":"r1bBkb1r/pppn1ppp/8/3n4/3P4/8/PP2PPPP/R2QKBNR b KQkq - 0 7","ask":"White played Bxd8. What is the strongest reply?","best":["f8b4"],"before":"r1bqkb1r/pppn1ppp/8/3n2B1/3P4/8/PP2PPPP/R2QKBNR w KQkq - 0 7","hint":"Before taking anything back, look for a check.","why":"...Bb4+ wins the queen back, as Qd2 is forced. After ...Bxd2+ and ...Kxd8 you lead."},
  {"fen":"rnbqkb1r/ppp2ppp/5n2/3Q4/3P4/8/PP2PPPP/RNB1KBNR b KQkq - 0 5","ask":"White played Qxd5. What is the strongest reply?","best":["f6d5"],"before":"rnbqkb1r/ppp2ppp/5n2/3p4/3P4/1Q6/PP2PPPP/RNB1KBNR w KQkq - 2 5","hint":"Which of your pieces watches the square White landed on?","why":"...Nxd5 wins the queen. Your f6 knight was guarding d5."},
  {"fen":"r1bqk2r/pp2bppp/2n1p3/6B1/2P1Q3/5N2/PP3PPP/R3KB1R b KQkq - 0 10","ask":"White played Qxe4. What is the strongest reply?","best":["e7g5"],"before":"r1bqk2r/pp2bppp/2n1p3/6B1/2P1n2Q/5N2/PP3PPP/R3KB1R w KQkq - 0 10","hint":"White's queen left a bishop short of help. Look at g5.","why":"...Bxg5! It takes a loose bishop, and after Nxg5 Qxg5 you are a piece up."},
  {"fen":"rnbq1rk1/ppp1bpp1/4pn1p/3P2B1/3P4/2N1PN2/PP3PPP/R2QKB1R b KQ - 0 7","ask":"White played cxd5. What is the strongest reply?","best":["h6g5"],"before":"rnbq1rk1/ppp1bpp1/4pn1p/3p2B1/2PP4/2N1PN2/PP3PPP/R2QKB1R w KQ - 0 7","hint":"White ignored the question you asked the bishop.","why":"...hxg5 takes the bishop White left hanging. White only gets pawns for it."},
  {"fen":"r1bqk2r/pp3ppp/2nbpn2/2pp4/2BP1B2/2P1PN2/PP1N1PPP/R2QK2R b KQkq - 3 7","ask":"White played Bc4. What is the strongest reply?","best":["d6f4"],"before":"r1bqk2r/pp3ppp/2nbpn2/2pp4/3P1B2/2P1PN2/PP1N1PPP/R2QKB1R w KQkq - 2 7","hint":"Two bishops face each other and another has just landed next to your d5 pawn.","why":"...Bxf4 exf4 dxc4: swap one pair of bishops, then your d-pawn takes the other for just a pawn."}
 ],
 targets:[
  {"fen":"rnbqkbnr/ppp1pppp/8/3p4/2PP4/8/PP2PPPP/RNBQKBNR b KQkq - 0 2","ask":"White played c4. Tap your pawn it attacks.","squares":["d5"],"why":"c4 puts the question to d5."},
  {"fen":"rnbqkb1r/ppp2ppp/4pn2/3p2B1/2PP4/2N5/PP2PPPP/R2QKBNR b KQkq - 3 4","ask":"White played Bg5. Tap your piece that is pinned.","squares":["f6"],"why":"The knight on f6 shields the queen."},
  {"fen":"rnbqkb1r/pp2pppp/5n2/2pp4/3P1B2/4P3/PPP2PPP/RN1QKBNR w KQkq - 0 4","ask":"Your ...c5 hits a White pawn. Tap it.","squares":["d4"],"why":"c5 attacks d4."},
  {"fen":"rnbq1rk1/1pp1bppp/p3pn2/8/2pP4/5NP1/PPQ1PPBP/RNB2RK1 w - - 0 8","ask":"You took on c4 and played ...a6. Tap the square your pawn wants next.","squares":["b5"],"why":"...b5 would keep the pawn."},
  {"fen":"r1bBk2r/pppn1ppp/8/3n4/1b1P4/8/PP2PPPP/R2QKBNR w KQkq - 1 8","ask":"You gave a check on b4. Tap the square where White must block it.","squares":["d2"],"why":"Only the queen can step in front, on d2."}
 ]
},
kid:{
 units:[
  {"title":"Classical: first moves","goal":"play the opening moves of the line \"Classical\"","line":"Classical","plies":[1,8]},
  {"title":"Classical: the setup","goal":"carry on to the end of the line \"Classical\"","line":"Classical","plies":[9,20]},
  {"title":"Fianchetto: first moves","goal":"play the opening moves of the line \"Fianchetto\"","line":"Fianchetto","plies":[1,8]},
  {"title":"Fianchetto: the setup","goal":"carry on to the end of the line \"Fianchetto\"","line":"Fianchetto","plies":[9,18]}
 ],
 quizzes:[
  {"fen":"rnbqk2r/ppppppbp/5np1/8/2PPP3/2N5/PP3PPP/R1BQKBNR b KQkq - 0 4","ask":"White has built a centre with e4. What now?","options":["Nh5","d6","e6"],"answer":1,"why":"d6 stops e5 from running you over. e6 lets e5 push your knight home."},
  {"fen":"r1bq1rk1/ppp2pbp/2np1np1/3Pp3/2P1P3/2N2N2/PP2BPPP/R1BQ1RK1 b - - 0 8","ask":"White has closed the centre with d5. Where does the c6 knight go?","options":["Ne7","Bd7","Nxd5"],"answer":0,"why":"Ne7 heads for the kingside, where your play is."},
  {"fen":"r1bq1rk1/pppn1pbp/3p1np1/4p3/2PPP3/2N2NP1/PP3PBP/R1BQ1RK1 b - - 0 8","ask":"White played e4. How do you restrain the centre?","options":["c6","d5","b5"],"answer":0,"why":"c6 covers d5 and readies ...Qb6. d5 at once just gives up a pawn."},
  {"fen":"r1bq1rk1/pp1n1pbp/2pp1np1/4p3/2PPP3/2N2NPP/PP3PB1/R1BQ1RK1 b - - 0 9","ask":"White played h3. How do you pile on the pressure?","options":["d5","Qb6","g5"],"answer":1,"why":"Qb6 hits d4 and b2. g5 is loose: Bxg5 takes it."}
 ],
 punish:[
  {"fen":"r1bq1rk1/ppp2pbp/2np1np1/4p3/2PPP3/2N2N2/PP1BBPPP/R2Q1RK1 b - - 3 8","ask":"White played Bd2. What is the strongest reply?","best":["e5d4"],"before":"r1bq1rk1/ppp2pbp/2np1np1/4p3/2PPP3/2N2N2/PP2BPPP/R1BQ1RK1 w - - 2 8","hint":"White's last move gives you a chance in the centre.","why":"...exd4 wins a pawn. The c3 knight must move, and then ...Nxe4 takes more."},
  {"fen":"rnbq1rk1/ppp2pbp/3p1np1/4N3/2PPP3/2N5/PP2BPPP/R1BQK2R b KQ - 0 7","ask":"White played Nxe5. What is the strongest reply?","best":["d6e5"],"before":"rnbq1rk1/ppp2pbp/3p1np1/4p3/2PPP3/2N2N2/PP2BPPP/R1BQK2R w KQ - 0 7","hint":"White's knight took a defended pawn.","why":"...dxe5 wins the knight. White gets a pawn back, then ...Nfd7 hits e5."},
  {"fen":"rnbq1rk1/ppp2pbp/3p1np1/2P1p3/3PP3/2N2N2/PP2BPPP/R1BQK2R b KQ - 0 7","ask":"White played c5. What is the strongest reply?","best":["e5d4"],"before":"rnbq1rk1/ppp2pbp/3p1np1/4p3/2PPP3/2N2N2/PP2BPPP/R1BQK2R w KQ - 0 7","hint":"Open your long diagonal.","why":"...exd4! After Qxd4, ...Nfd7 attacks c5 and uncovers your g7 bishop."},
  {"fen":"r1bq1rk1/pppn1pbp/3p1np1/4N3/2PP4/2N3P1/PP2PPBP/R1BQ1RK1 b - - 0 8","ask":"White played Nxe5. What is the strongest reply?","best":["d6e5"],"before":"r1bq1rk1/pppn1pbp/3p1np1/4p3/2PP4/2N2NP1/PP2PPBP/R1BQ1RK1 w - - 0 8","hint":"White's knight took a defended pawn.","why":"...dxe5 wins the knight. If dxe5, ...Nxe5 and you are a piece up."},
  {"fen":"r1bq1rk1/ppp1npbp/3p1np1/3PN3/2P1P3/2N5/PP2BPPP/R1BQ1RK1 b - - 0 9","ask":"White played Nxe5. What is the strongest reply?","best":["d6e5"],"before":"r1bq1rk1/ppp1npbp/3p1np1/3Pp3/2P1P3/2N2N2/PP2BPPP/R1BQ1RK1 w - - 1 9","hint":"White's knight took a defended pawn.","why":"...dxe5 takes the knight for a pawn, and the centre is still yours."}
 ],
 targets:[
  {"fen":"r1bq1rk1/ppp2pbp/2np1np1/3Pp3/2P1P3/2N2N2/PP2BPPP/R1BQ1RK1 b - - 0 8","ask":"Classical: where does your knight go now? Tap the square.","squares":["e7"],"why":"Ne7. The knight heads for the kingside."},
  {"fen":"r1bq1rk1/pppn1pbp/3p1np1/4p3/2PPP3/2N2NP1/PP3PBP/R1BQ1RK1 b - - 0 8","ask":"Fianchetto: where does your pawn go now? Tap the square.","squares":["c6"],"why":"c6. Controls d5 and prepares ...Qb6."},
  {"fen":"rnbq1rk1/ppp1ppbp/3p1np1/8/2PPP3/2N2N2/PP2BPPP/R1BQK2R b KQ - 3 6","ask":"Classical: where does your pawn go now? Tap the square.","squares":["e5"],"why":"e5. Hit the centre. White cannot win the pawn cleanly."},
  {"fen":"rnbq1rk1/ppp1ppbp/3p1np1/8/2PP4/5NP1/PP2PPBP/RNBQ1RK1 b - - 1 6","ask":"Fianchetto: where does your knight go now? Tap the square.","squares":["d7"],"why":"Nbd7. Supports ...e5."},
  {"fen":"rnbqk2r/ppppppbp/5np1/8/2PPP3/2N5/PP3PPP/R1BQKBNR b KQkq - 0 4","ask":"Classical: where does your pawn go now? Tap the square.","squares":["d6"],"why":"d6. Now the e4 pawn cannot run you over."}
 ]
},
french:{
 units:[
  {"title":"Advance: first moves","goal":"play the opening moves of the line \"Advance\"","line":"Advance","plies":[1,8]},
  {"title":"Advance: the setup","goal":"carry on to the end of the line \"Advance\"","line":"Advance","plies":[9,16]},
  {"title":"Exchange: first moves","goal":"play the opening moves of the line \"Exchange\"","line":"Exchange","plies":[1,8]},
  {"title":"Exchange: the setup","goal":"carry on to the end of the line \"Exchange\"","line":"Exchange","plies":[9,14]},
  {"title":"Winawer: first moves","goal":"play the opening moves of the line \"Winawer\"","line":"Winawer","plies":[1,8]},
  {"title":"Winawer: the setup","goal":"carry on to the end of the line \"Winawer\"","line":"Winawer","plies":[9,14]}
 ],
 quizzes:[
  {"fen":"r1b1kb1r/pp3ppp/1qn1p2n/3pP3/1P1P4/P4N2/5PPP/RNBQKB1R b KQkq - 0 8","ask":"White recaptured on d4. How do you keep up the pressure?","options":["Nf5","Ne7","Be7"],"answer":0,"why":"Nf5 hits d4 again. Be7 is quiet and lets Bxh6 gxh6 damage your pawns."},
  {"fen":"r1bq1rk1/pp2bppp/2n1pn2/2pp4/4P3/3P1NP1/PPPN1PBP/R1BQR1K1 b - - 6 8","ask":"White has played Re1. Where do you start your play?","options":["c4","b5","g6"],"answer":1,"why":"b5 gains queenside space. c4 releases the centre tension and helps White."},
  {"fen":"r1bqkbnr/pp3ppp/2n1p3/2ppP3/3P4/2P2N2/PP3PPP/RNBQKB1R b KQkq - 2 5","ask":"White played Nf3 to guard d4. How do you add pressure?","options":["b5","Qb6","g5"],"answer":1,"why":"Qb6 is a third attacker and hits b2. b5 looks active, but Bxb5 takes it."},
  {"fen":"r1bqk2r/pp2nppp/2n5/1Bbp4/8/1N3N2/PPP2PPP/R1BQ1RK1 b kq - 3 9","ask":"White's knight is on b3, attacking your bishop. What now?","options":["Bg4","O-O","Bd6"],"answer":2,"why":"Bd6 keeps the bishop active around the isolated pawn."},
  {"fen":"rnbqkbnr/ppp2ppp/4p3/3P4/3P4/8/PPP2PPP/RNBQKBNR b KQkq - 0 3","ask":"White has swapped pawns on d5. How do you take back?","options":["Bd7","Ne7","exd5"],"answer":2,"why":"exd5 frees the c8 bishop and keeps the game level."}
 ],
 punish:[
  {"fen":"r1b1kb1r/pp3ppp/1qn1p2B/2ppP3/3P4/P1P2N2/1P3PPP/RN1QKB1R b KQkq - 0 7","ask":"White played Bxh6. What is the strongest reply?","best":["b6b2"],"before":"r1b1kb1r/pp3ppp/1qn1p2n/2ppP3/3P4/P1P2N2/1P3PPP/RNBQKB1R w KQkq - 1 7","hint":"Do not recapture yet. Your queen has a bigger target.","why":"...Qxb2! Grab the pawn and hit the rook first. Then ...gxh6 gets the piece back."},
  {"fen":"r1bqkbnr/pp3ppp/2n1p3/2ppP3/3P4/2P4N/PP3PPP/RNBQKB1R b KQkq - 2 5","ask":"White played Nh3. What is the strongest reply?","best":["c5d4"],"before":"r1bqkbnr/pp3ppp/2n1p3/2ppP3/3P4/2P5/PP3PPP/RNBQKBNR w KQkq - 1 5","hint":"Which White centre pawn lost a possible defender?","why":"...cxd4 cxd4 Qb6 piles on d4. The h3 knight cannot help, so a pawn falls."},
  {"fen":"rnbqk1nr/pp3ppp/4p3/2ppP3/1bBP4/2N5/PPP2PPP/R1BQK1NR b KQkq - 1 5","ask":"White played Bc4. What is the strongest reply?","best":["d5c4"],"before":"rnbqk1nr/pp3ppp/4p3/2ppP3/1b1P4/2N5/PPP2PPP/R1BQKBNR w KQkq - 0 5","hint":"Check which of your pawns touches White's last move.","why":"...dxc4 wins the bishop: your d5 pawn was already aiming at c4."},
  {"fen":"r1b1kb1r/pp3ppp/1qn1p2n/3pP1B1/1P1p4/P1P2N2/5PPP/RN1QKB1R b KQkq - 1 8","ask":"White played Bg5. What is the strongest reply?","best":["d4c3"],"before":"r1b1kb1r/pp3ppp/1qn1p2n/3pP3/1P1p4/P1P2N2/5PPP/RNBQKB1R w KQkq - 0 8","hint":"White forgot to recapture. Keep going with that pawn.","why":"...dxc3 wins a pawn. White moved the bishop instead of taking back."},
  {"fen":"rnbqkbnr/ppp2ppp/4p3/3p4/3PPP2/8/PPP3PP/RNBQKBNR b KQkq - 0 3","ask":"White played f4. What is the strongest reply?","best":["d5e4"],"before":"rnbqkbnr/ppp2ppp/4p3/3p4/3PP3/8/PPP2PPP/RNBQKBNR w KQkq - 0 3","hint":"What did the f-pawn stop protecting?","why":"...dxe4 wins a pawn. The f-pawn advanced and left e4 behind."}
 ],
 targets:[
  {"fen":"rnbqkbnr/ppp2ppp/4p3/3pP3/3P4/8/PPP2PPP/RNBQKBNR b KQkq - 0 3","ask":"Advance: where does your pawn go now? Tap the square.","squares":["c5"],"why":"c5. Attack the base of the chain."},
  {"fen":"r1b1kb1r/pp3ppp/1qn1p2n/3pP3/1P1P4/P4N2/5PPP/RNBQKB1R b KQkq - 0 8","ask":"Advance: where does your knight go now? Tap the square.","squares":["f5"],"why":"Nf5. Both d4 and White's kingside are under pressure."},
  {"fen":"rnbqkbnr/ppp2ppp/4p3/3P4/3P4/8/PPP2PPP/RNBQKBNR b KQkq - 0 3","ask":"Exchange: where does your pawn go now? Tap the square.","squares":["d5"],"why":"exd5. Your problem bishop on c8 is free now."},
  {"fen":"rnbqkbnr/ppp2ppp/4p3/3p4/3PP3/2N5/PPP2PPP/R1BQKBNR b KQkq - 1 3","ask":"Winawer: where does your bishop go now? Tap the square.","squares":["b4"],"why":"Bb4. Pins the knight that guards e4."},
  {"fen":"r1bq1rk1/pp2bppp/2n1pn2/2pp4/4P3/3P1NP1/PPPN1PBP/R1BQR1K1 b - - 6 8","ask":"King's Indian Attack: where does your pawn go now? Tap the square.","squares":["b5"],"why":"b5. Attack on the queenside before White gets going."}
 ]
},
e4kit:{
 units:[
  {"title":"Against the Sicilian","goal":"play the Alapin setup with c3 and d4","line":"Sicilian: Alapin","plies":[1,9]},
  {"title":"Alapin middlegame","goal":"develop and gain time on the queen","line":"Sicilian: Alapin","plies":[10,18]},
  {"title":"Against the French","goal":"push e5 and hold d4","line":"French: Advance","plies":[1,11]},
  {"title":"French queenside","goal":"gain space with a3 and castle","line":"French: Advance","plies":[12,17]},
  {"title":"Against the Caro-Kann","goal":"use the Advance setup","line":"Caro-Kann: Advance","plies":[1,13]},
  {"title":"Against the Scandinavian","goal":"win time against the early queen","line":"Scandinavian","plies":[1,9]},
  {"title":"Castle long against the Pirc","goal":"set up Be3 and Qd2","line":"Against the Pirc","plies":[1,17]},
  {"title":"The early queen","goal":"punish ...Qh4 in an open game","line":"Against 1...e5 early ...Qh4","plies":[7,17]}
 ],
 quizzes:[
  {"fen":"rnbqkbnr/pp1ppppp/8/2p5/4P3/8/PPPP1PPP/RNBQKBNR w KQkq - 0 2","ask":"You play c3. Why c3 against the Sicilian?","options":["So that d4 can be met by cxd4 with a pawn","To stop ...Nc6","To stop ...d5"],"answer":0,"why":"c3 prepares a two pawn centre."},
  {"fen":"rnbqkbnr/ppp2ppp/4p3/3p4/3PP3/8/PPP2PPP/RNBQKBNR w KQkq - 0 3","ask":"You play e5. Why e5 against the French?","options":["It wins a pawn","It stops ...c5","It gains space and cramps the c8 bishop"],"answer":2,"why":"The pawn chain takes squares from Black."},
  {"fen":"rnbqkbnr/ppp1pppp/8/3p4/4P3/8/PPPP1PPP/RNBQKBNR w KQkq - 0 2","ask":"You play exd5. Why take on d5 in the Scandinavian?","options":["It wins a pawn for good","The queen comes out early and you gain time","It stops ...Nf6"],"answer":1,"why":"After ...Qxd5, Nc3 develops with an attack on the queen."},
  {"fen":"rnbqkbnr/pp3ppp/4p3/2ppP3/3P4/8/PPP2PPP/RNBQKBNR w KQkq - 0 4","ask":"You play c3. What does c3 do here?","options":["Supports d4 with a pawn","To stop ...Qb6","To free the c1 bishop"],"answer":0,"why":"d4 is the base of your chain."},
  {"fen":"rnbqk2r/pp2ppbp/2pp1np1/8/3PP3/2N1B3/PPPQ1PPP/R3KBNR w KQkq - 0 6","ask":"You play f3. What is f3 for?","options":["To prepare an attack on the g7 bishop","To stop Black castling","It protects e4 and helps you castle long safely"],"answer":2,"why":"The pawn on f3 holds e4 and keeps ...Ng4 away."},
  {"fen":"r1bqkbnr/pp3ppp/2n1p3/2ppP3/3P4/2P5/PP3PPP/RNBQKBNR w KQkq - 1 5","ask":"Black added another attacker on d4 with ...Nc6. What now?","options":["dxc5","Bf4","Nf3"],"answer":2,"why":"Nf3 defends d4. dxc5 grabs a pawn but lets ...Nxe5 take your front pawn."},
  {"fen":"r1b1kbnr/pppp1ppp/2n5/8/3NP2q/8/PPP2PPP/RNBQKB1R w KQkq - 1 5","ask":"Black's queen has come to h4, eyeing e4. What now?","options":["Nf5","Nc3","Nb3"],"answer":1,"why":"Nc3 develops and guards e4. Nf5 hits the queen, but ...Qxe4+ comes with check."},
  {"fen":"r3kbnr/pp1b1ppp/1q2p3/n2pP3/2pP4/P1P2N2/1P1NBPPP/R1BQK2R w KQkq - 4 9","ask":"Black played ...Bd7. What is your best move?","options":["g4","O-O","b3"],"answer":1,"why":"Castle first. b3 attacks c4, but ...cxb3 then ...Bb5 swaps off your good bishop."},
  {"fen":"rnbqkbnr/ppp1pppp/8/3p4/4P3/8/PPPP1PPP/RNBQKBNR w KQkq - 0 2","ask":"Black played ...d5, attacking e4. What now?","options":["exd5","Nc3","d3"],"answer":0,"why":"exd5 takes the pawn. Nc3 lets ...d4 chase your knight straight away."},
  {"fen":"r1bk2nr/pppp1ppp/2n5/1N6/4q3/2P5/P1P1BPPP/R1BQK2R w KQ - 1 9","ask":"Black's king is stuck on d8. How do you use your lead in development?","options":["Bg5+","f3","O-O"],"answer":2,"why":"Castle and bring the rook in. Bg5+ is tempting, but ...f6 blocks and gains time."}
 ],
 punish:[
  {"fen":"r1bqkb1r/pp1npppp/2p2n2/8/4N3/5N2/PPPPQPPP/R1B1KB1R w KQkq - 3 6","ask":"Black played ...Ngf6. What is the strongest reply?","best":["e4d6"],"before":"r1bqkbnr/pp1npppp/2p5/8/4N3/5N2/PPPPQPPP/R1B1KB1R b KQkq - 2 5","hint":"Black's e7 pawn cannot really move. Look for a check.","why":"Nd6 is mate. Your queen pins the e7 pawn, so nothing can take the knight."},
  {"fen":"r1b1k1nr/pp3ppp/1q2p3/3pP3/1b1n4/2N2N2/PP2BPPP/R1BQK2R w KQkq - 0 9","ask":"Black played ...Nxd4. What is the strongest reply?","best":["f3d4"],"before":"r1b1k1nr/pp3ppp/1qn1p3/3pP3/1b1P4/2N2N2/PP2BPPP/R1BQK2R b KQkq - 4 8","hint":"Black has taken something in the centre. Can you safely take back?","why":"Nxd4 takes the knight. Black's pieces hit d4, but not enough to win it back."},
  {"fen":"r2qkb1r/pp2pppp/5n2/3P1b2/1nP5/5P2/PP4PP/RNBQKBNR w KQkq - 1 8","ask":"Black played ...Nb4. What is the strongest reply?","best":["d1a4"],"before":"r2qkb1r/pp2pppp/2n2n2/3P1b2/2P5/5P2/PP4PP/RNBQKBNR b KQkq - 0 7","hint":"Is there a check that also sees the jumping knight?","why":"Qa4+ forks the king and the b4 knight. After ...Qd7, Qxb4 wins the piece."},
  {"fen":"r1b1k1nr/pp3ppp/1qn1p3/3pP3/2pP4/b1P2N2/1P1N1PPP/R1BQKB1R w KQkq - 0 8","ask":"Black played ...Bxa3. What is the strongest reply?","best":["a1a3"],"before":"r1b1kbnr/pp3ppp/1qn1p3/3pP3/2pP4/P1P2N2/1P1N1PPP/R1BQKB1R b KQkq - 1 7","hint":"Two pieces can recapture. Which keeps your pawn chain whole?","why":"Rxa3 takes a bishop for one pawn, and your b2 pawn stays to guard c3."},
  {"fen":"rn1qkbnr/pp1bpppp/8/2pP4/8/2P5/PP1P1PPP/RNBQKBNR w KQkq - 1 4","ask":"Black played ...Bd7. What is the strongest reply?","best":["d1b3"],"before":"rnbqkbnr/pp2pppp/8/2pP4/8/2P5/PP1P1PPP/RNBQKBNR b KQkq - 0 3","hint":"Black has not taken back. Can you attack something while you keep it?","why":"...Bd7 blocks Black's queen, so you keep the extra pawn, and Qb3 also hits b7."},
  {"fen":"r2qkbnr/pp3ppp/n3p3/2ppPb2/3P4/4BN2/PPP1BPPP/RN1QK2R w KQkq - 2 7","ask":"Black played ...Na6. What is the strongest reply?","best":["e2b5"],"before":"rn1qkbnr/pp3ppp/4p3/2ppPb2/3P4/4BN2/PPP1BPPP/RN1QK2R b KQkq - 1 6","hint":"Black's king is short of cover. Is there a useful check?","why":"Bb5+! Black's best is to move the king and give up castling. Then dxc5 wins a pawn."}
 ],
 targets:[
  {"fen":"rnbqkbnr/pp3ppp/4p3/2ppP3/3P4/8/PPP2PPP/RNBQKBNR w KQkq - 0 4","ask":"Black plays ...c5. Tap the pawn it is aimed at.","squares":["d4"],"why":"...c5 attacks the base of your chain."},
  {"fen":"rnb1kbnr/ppp1pppp/8/3q4/8/2N5/PPPP1PPP/R1BQKBNR b KQkq - 1 3","ask":"Your Nc3 gains time. Tap the piece it attacks.","squares":["d5"],"why":"The knight on c3 hits the queen on d5."},
  {"fen":"r1b1kbnr/pp3ppp/1qn1p3/2ppP3/3P4/2P2N2/PP3PPP/RNBQKB1R w KQkq - 3 6","ask":"Black's queen came to b6. Tap the two White pawns under pressure.","squares":["b2","d4"],"why":"The queen hits b2 along the file. With c5 and c6 it also presses d4."},
  {"fen":"r1b1kbnr/pppp1ppp/2n5/8/3NP2q/8/PPP2PPP/RNBQKB1R w KQkq - 1 5","ask":"Black's queen is on h4. Tap your unguarded centre pawn that it hits.","squares":["e4"],"why":"The queen eyes e4, so develop with Nc3."},
  {"fen":"rn1qkbnr/pp2pppp/2p5/3pPb2/3P4/8/PPP2PPP/RNBQKBNR w KQkq - 1 4","ask":"Black's bishop came to f5. Tap the pawn chain's front pawn that you pushed.","squares":["e5"],"why":"The e5 pawn takes space."}
 ],
 setup:{"fen":"rnbqkb1r/ppp1pppp/3p1n2/8/4P3/2N5/PPPP1PPP/R1BQKBNR w KQkq - 2 3","pieces":[{"piece":"P","to":"d4"},{"piece":"B","to":"e3"},{"piece":"Q","to":"d2"},{"piece":"K","to":"c1"}],"why":"Against the Pirc set the queen behind the bishop and castle long."}
},
scotch:{
 units:[
  {"title":"Classical 4...Bc5: first moves","goal":"play the opening moves of the line \"Classical 4...Bc5\"","line":"Classical 4...Bc5","plies":[1,8]},
  {"title":"Classical 4...Bc5: the setup","goal":"carry on to the end of the line \"Classical 4...Bc5\"","line":"Classical 4...Bc5","plies":[9,15]},
  {"title":"Mieses 4...Nf6: first moves","goal":"play the opening moves of the line \"Mieses 4...Nf6\"","line":"Mieses 4...Nf6","plies":[1,8]},
  {"title":"Mieses 4...Nf6: the setup","goal":"carry on to the end of the line \"Mieses 4...Nf6\"","line":"Mieses 4...Nf6","plies":[9,17]},
  {"title":"Four Knights Scotch: first moves","goal":"play the opening moves of the line \"Four Knights Scotch\"","line":"Four Knights Scotch","plies":[1,8]},
  {"title":"Four Knights Scotch: the setup","goal":"carry on to the end of the line \"Four Knights Scotch\"","line":"Four Knights Scotch","plies":[9,19]}
 ],
 quizzes:[
  {"fen":"r1b2rk1/ppppnppp/2n2q2/2b5/2BNP3/2P1B3/PP3PPP/RN1QK2R w KQ - 3 8","ask":"Black has castled. What now?","options":["Bb5","Bd5","O-O"],"answer":2,"why":"Castle too: you have the centre. Bd5 just invites ...Nxd5 and a loose pawn."},
  {"fen":"r1b1kb1r/p1ppqppp/2p5/3nP3/8/8/PPP1QPPP/RNB1KB1R w KQkq - 3 8","ask":"Black's knight has jumped to d5. How do you chase it?","options":["Be3","c4","e6"],"answer":1,"why":"c4 hits the knight again. e6 throws the pawn away to ...Qxe6."},
  {"fen":"r1bqkb1r/pppp1ppp/2n2n2/8/3NP3/8/PPP2PPP/RNBQKB1R w KQkq - 1 5","ask":"Black developed ...Nf6, attacking e4. What now?","options":["Bf4","Nf3","Nxc6"],"answer":2,"why":"Nxc6 first, then e5 comes with tempo. Nf3 lets ...Nxe4 take the pawn."},
  {"fen":"r1bqkbnr/pppp1ppp/8/8/3nP3/8/PPP2PPP/RNBQKB1R w KQkq - 0 5","ask":"Black has swapped knights on d4. How do you take back?","options":["Bc4","Nc3","Qxd4"],"answer":2,"why":"Qxd4 puts your queen on a strong central square."},
  {"fen":"r1bk2nr/pppp1ppp/2n5/1N6/4q3/2P5/P1P1BPPP/R1BQK2R w KQ - 1 9","ask":"Black's king is stuck on d8. What now?","options":["Be3","Nxc7","O-O"],"answer":2,"why":"Castle and attack the king. Nxc7 gives a knight for one pawn after ...Kxc7."}
 ],
 punish:[
  {"fen":"r1bqk1nr/ppppbppp/2n5/4p3/3PP3/5N2/PPP2PPP/RNBQKB1R w KQkq - 1 4","ask":"Black played ...Be7. What is the strongest reply?","best":["d4d5"],"before":"r1bqkbnr/pppp1ppp/2n5/4p3/3PP3/5N2/PPP2PPP/RNBQKB1R b KQkq - 0 3","hint":"Your d-pawn can chase a knight.","why":"d5! The knight has to go back to b8, and then Nxe5 wins a pawn."},
  {"fen":"r1bqk2r/ppppbppp/2n2n2/4p3/3PP3/2N2N2/PPP2PPP/R1BQKB1R w KQkq - 1 5","ask":"Black played ...Be7. What is the strongest reply?","best":["d4e5"],"before":"r1bqkb1r/pppp1ppp/2n2n2/4p3/3PP3/2N2N2/PPP2PPP/R1BQKB1R b KQkq - 0 4","hint":"Black gave up the fight for a central pawn.","why":"dxe5 wins a pawn and attacks f6. After ...Ng4, Bf4 holds on to e5."},
  {"fen":"r1bqk2r/pppp1ppp/2n2n2/2b5/3NP3/4B3/PPP2PPP/RN1QKB1R w KQkq - 3 6","ask":"Black played ...Nf6. What is the strongest reply?","best":["d4c6"],"before":"r1bqk1nr/pppp1ppp/2n5/2b5/3NP3/4B3/PPP2PPP/RN1QKB1R b KQkq - 2 5","hint":"Move the d4 knight and see what your e3 bishop looks at.","why":"Nxc6! It opens your e3 bishop's line to c5. After ...bxc6 Bxc5 you are a piece up."},
  {"fen":"r1bqk2r/pppp1ppp/2N2n2/2b5/4P3/8/PPP2PPP/RNBQKB1R w KQkq - 1 6","ask":"Black played ...Bc5. What is the strongest reply?","best":["c6d8"],"before":"r1bqkb1r/pppp1ppp/2N2n2/8/4P3/8/PPP2PPP/RNBQKB1R b KQkq - 0 5","hint":"What can your c6 knight take?","why":"Nxd8 wins the queen. Black forgot your knight had just landed on c6."},
  {"fen":"r1b1k1nr/ppppbppp/2n5/8/3NP2q/2N5/PPP2PPP/R1BQKB1R w KQkq - 3 6","ask":"Black played ...Be7. What is the strongest reply?","best":["d4f5"],"before":"r1b1kbnr/pppp1ppp/2n5/8/3NP2q/2N5/PPP2PPP/R1BQKB1R b KQkq - 2 5","hint":"Your centre knight can gain time on the queen.","why":"Nf5! It hits the queen and e7. After ...Qf6, Nd5 attacks the queen and c7."}
 ],
 targets:[
  {"fen":"r1b1k1nr/pppp1ppp/2n2q2/2b5/3NP3/4B3/PPP2PPP/RN1QKB1R w KQkq - 3 6","ask":"Classical 4...Bc5: where does your pawn go now? Tap the square.","squares":["c3"],"why":"c3. The solid answer. It holds d4 with a pawn."},
  {"fen":"r1bqkb1r/p1pp1ppp/2p2n2/8/4P3/8/PPP2PPP/RNBQKB1R w KQkq - 0 6","ask":"Mieses 4...Nf6: where does your pawn go now? Tap the square.","squares":["e5"],"why":"e5. Kicks the knight."},
  {"fen":"r1bqkbnr/pppp1ppp/2n5/8/3pP3/5N2/PPP2PPP/RNBQKB1R w KQkq - 0 4","ask":"Classical 4...Bc5: where does your knight go now? Tap the square.","squares":["d4"],"why":"Nxd4. A strong central knight."},
  {"fen":"r3kb1r/p1ppqppp/b1p5/3nP3/2P5/8/PP2QPPP/RNB1KB1R w KQkq - 1 9","ask":"Mieses 4...Nf6: where does your pawn go now? Tap the square.","squares":["b3"],"why":"b3. Protects c4 and prepares a home for the bishop."},
  {"fen":"r1bq1rk1/ppp1bppp/3p1n2/6B1/3QP3/2N5/PPP2PPP/2KR1B1R w - - 6 9","ask":"4...Nxd4: where does your pawn go now? Tap the square.","squares":["f3"],"why":"f3. More space and an easy plan."}
 ]
},
vienna:{
 units:[
  {"title":"Main line 3...d5: first moves","goal":"play the opening moves of the line \"Main line 3...d5\"","line":"Main line 3...d5","plies":[1,8]},
  {"title":"Main line 3...d5: the setup","goal":"carry on to the end of the line \"Main line 3...d5\"","line":"Main line 3...d5","plies":[9,17]},
  {"title":"Punishing 3...exf4: first moves","goal":"play the opening moves of the line \"Punishing 3...exf4\"","line":"Punishing 3...exf4","plies":[1,8]},
  {"title":"Punishing 3...exf4: the setup","goal":"carry on to the end of the line \"Punishing 3...exf4\"","line":"Punishing 3...exf4","plies":[9,15]},
  {"title":"Quiet 2...Nc6: first moves","goal":"play the opening moves of the line \"Quiet 2...Nc6\"","line":"Quiet 2...Nc6","plies":[1,8]},
  {"title":"Quiet 2...Nc6: the setup","goal":"carry on to the end of the line \"Quiet 2...Nc6\"","line":"Quiet 2...Nc6","plies":[9,15]}
 ],
 quizzes:[
  {"fen":"rnbqk1nr/ppp1bppp/8/4p3/3P1p2/2N2N2/PPP1Q1PP/R1B1KB1R w KQkq - 2 8","ask":"Black has put the bishop on e7. What now?","options":["Qxe5","Ne4","d5"],"answer":0,"why":"Qxe5 regains the pawn with a lead. d5 leaves e5 to fall after ...Nf6."},
  {"fen":"r1bqk2r/1pp2ppp/1pnp1n2/4p3/2B1P3/3P1N2/PPP2PPP/R1BQK2R w KQkq - 0 8","ask":"Black has recaptured on b6. What now?","options":["O-O","Nh4","Bd5"],"answer":0,"why":"Castle: you have the bishop pair. Bd5 just trades it away after ...Nxd5."},
  {"fen":"rnbqkb1r/ppp2ppp/8/3pP3/4n3/2N5/PPPP2PP/R1BQKBNR w KQkq - 0 5","ask":"Black's knight has landed on e4. What is your best developing move?","options":["Nf3","Bb5+","Bd3"],"answer":0,"why":"Nf3 stops ...Qh4+. Be careful with Bd3: ...Bc5 keeps the knight strong."},
  {"fen":"rnbqkbnr/pppp1ppp/8/4P3/5p2/2N5/PPPP2PP/R1BQKBNR w KQkq - 1 5","ask":"Black's knight went home to g8. What now?","options":["Be2","Ne4","Nf3"],"answer":2,"why":"Nf3 stops ...Qh4+ and prepares d4. Ne4 lets ...d6 break your e5 pawn."},
  {"fen":"r1bqk2r/pppp1ppp/2n2n2/2b1p3/2B1P3/2NP4/PPP2PPP/R1BQK1NR w KQkq - 1 5","ask":"Black developed ...Bc5. What now?","options":["Bb5","d4","Nf3"],"answer":2,"why":"Nf3 develops calmly. d4 is too hasty: ...Nxd4 wins a pawn."}
 ],
 punish:[
  {"fen":"rnbqkb1r/ppp2ppp/5n2/4P3/4p3/2N5/PPPP2PP/R1BQKBNR w KQkq - 0 5","ask":"Black played ...dxe4. What is the strongest reply?","best":["e5f6"],"before":"rnbqkb1r/ppp2ppp/5n2/3pP3/4P3/2N5/PPPP2PP/R1BQKBNR b KQkq - 0 4","hint":"Your e5 pawn is attacking something.","why":"exf6 wins the knight: Black took on e4 instead of moving it."},
  {"fen":"rnbqk2r/pppp1ppp/5n2/2b1p3/4PP2/2N5/PPPP2PP/R1BQKBNR w KQkq - 1 4","ask":"Black played ...Bc5. What is the strongest reply?","best":["f4e5"],"before":"rnbqkb1r/pppp1ppp/5n2/4p3/4PP2/2N5/PPPP2PP/R1BQKBNR b KQkq - 0 3","hint":"You can take a pawn and face down the check that follows.","why":"fxe5! If ...Nxe4 Nxe4 Qh4+, Ng3 blocks, and after ...Bxg1 Rxg1 you are a piece up."},
  {"fen":"rnbqk2r/pppp1ppp/5n2/2b1P3/5p2/2N5/PPPP2PP/R1BQKBNR w KQkq - 1 5","ask":"Black played ...Bc5. What is the strongest reply?","best":["d2d4"],"before":"rnbqkb1r/pppp1ppp/5n2/4P3/5p2/2N5/PPPP2PP/R1BQKBNR b KQkq - 0 4","hint":"Before taking the knight, can you hit something else?","why":"d4 gains time on the bishop, and then exf6 takes the knight."},
  {"fen":"rn1qkb1r/pppb1ppp/8/3pP3/4n3/2N2N2/PPPP2PP/R1BQKB1R w KQkq - 2 6","ask":"Black played ...Bd7. What is the strongest reply?","best":["c3d5"],"before":"rnbqkb1r/ppp2ppp/8/3pP3/4n3/2N2N2/PPPP2PP/R1BQKB1R b KQkq - 1 5","hint":"Which Black pawn lost its defender?","why":"Nxd5 wins a pawn: ...Bd7 stands between Black's queen and d5."},
  {"fen":"rn1qkbnr/pppb1ppp/3p4/4P3/3P1p2/2N2N2/PPP3PP/R1BQKB1R w KQkq - 1 7","ask":"Black played ...Bd7. What is the strongest reply?","best":["c1f4"],"before":"rnbqkbnr/ppp2ppp/3p4/4P3/3P1p2/2N2N2/PPP3PP/R1BQKB1R b KQkq - 0 6","hint":"There is a pawn you can safely win back.","why":"Bxf4 takes back the gambit pawn and you keep a strong centre."}
 ],
 targets:[
  {"fen":"rnbqk2r/ppp1bppp/8/3pP3/4n3/2N2N2/PPPP2PP/R1BQKB1R w KQkq - 2 6","ask":"Main line 3...d5: where does your pawn go now? Tap the square.","squares":["d4"],"why":"d4. Take the centre and challenge the knight."},
  {"fen":"r1bqk2r/ppp2ppp/2np1n2/2b1p3/2B1P3/2NP1N2/PPP2PPP/R1BQK2R w KQkq - 0 6","ask":"Quiet 2...Nc6: where does your knight go now? Tap the square.","squares":["a4"],"why":"Na4. Hunts the strong bishop."},
  {"fen":"rnbqkb1r/pppp1ppp/5n2/8/4Pp2/2N5/PPPP2PP/R1BQKBNR w KQkq - 0 4","ask":"Punishing 3...exf4: where does your pawn go now? Tap the square.","squares":["e5"],"why":"e5. The point. The knight has no good square."},
  {"fen":"r1bqkb1r/pppp1ppp/2n2n2/4p3/2B1P3/2N5/PPPP1PPP/R1BQK1NR w KQkq - 4 4","ask":"Quiet 2...Nc6: where does your pawn go now? Tap the square.","squares":["d3"],"why":"d3. Protects e4. This is a safe, pleasant position."},
  {"fen":"rnbqkb1r/pppp1ppp/8/4p3/2B1n3/2N5/PPPP1PPP/R1BQK1NR w KQkq - 0 4","ask":"3...Nxe4 trick: where does your queen go now? Tap the square.","squares":["h5"],"why":"Qh5. Threatens mate on f7."}
 ]
},
kingsgambit:{
 units:[
  {"title":"Classical 3...g5: first moves","goal":"play the opening moves of the line \"Classical 3...g5\"","line":"Classical 3...g5","plies":[1,8]},
  {"title":"Classical 3...g5: the setup","goal":"carry on to the end of the line \"Classical 3...g5\"","line":"Classical 3...g5","plies":[9,15]},
  {"title":"Modern 3...d5: first moves","goal":"play the opening moves of the line \"Modern 3...d5\"","line":"Modern 3...d5","plies":[1,8]},
  {"title":"Modern 3...d5: the setup","goal":"carry on to the end of the line \"Modern 3...d5\"","line":"Modern 3...d5","plies":[9,17]},
  {"title":"Declined 2...Bc5: first moves","goal":"play the opening moves of the line \"Declined 2...Bc5\"","line":"Declined 2...Bc5","plies":[1,8]},
  {"title":"Declined 2...Bc5: the setup","goal":"carry on to the end of the line \"Declined 2...Bc5\"","line":"Declined 2...Bc5","plies":[9,13]}
 ],
 quizzes:[
  {"fen":"rnbqk2r/ppp2p1p/3b1n2/3PN3/2B2ppP/8/PPPP2P1/RNBQK2R w KQkq - 1 8","ask":"Black put the bishop on d6, eyeing your knight. What now?","options":["Bb5+","O-O","d4"],"answer":2,"why":"d4 supports the knight and takes the centre. O-O allows ...Bxe5 first."},
  {"fen":"rnbqkbnr/pppp1p1p/8/8/4PppP/5N2/PPPP2P1/RNBQKB1R w KQkq - 0 5","ask":"Black played ...g4, attacking your knight. Where does it go?","options":["Nd4","Ne5","Nc3"],"answer":1,"why":"Ne5 is a strong outpost. Nc3 ignores the threat and drops the knight."},
  {"fen":"rnbqkb1r/ppp2ppp/5n2/3P4/5p2/5N2/PPPP2PP/RNBQKB1R w KQkq - 1 5","ask":"Black developed ...Nf6, hitting d5. What now?","options":["Ne5","h3","Bc4"],"answer":2,"why":"Bc4 holds d5 and develops. Ne5 looks active, but ...Bd6 challenges it at once."},
  {"fen":"rnbqk1nr/pppp1ppp/8/2b1p3/4PP2/8/PPPP2PP/RNBQKBNR w KQkq - 1 3","ask":"Black declined with ...Bc5. What is your next move?","options":["d4","Nf3","c4"],"answer":1,"why":"Nf3 develops and now threatens e5. d4 loses a pawn to ...exd4."},
  {"fen":"rnbqk2r/ppp2ppp/3p1n2/8/1b1PPP2/5N2/PP4PP/RNBQKB1R w KQkq - 1 7","ask":"Black checks you with ...Bb4+. How do you block?","options":["Nc3","Nbd2","Bd2"],"answer":2,"why":"Bd2. If ...Bxd2+, take back with the b1 knight to guard e4. Nc3 is pinned, so ...Nxe4 wins a pawn."}
 ],
 punish:[
  {"fen":"rnbqk2r/ppp2ppp/3p1n2/2b5/3PPp2/2P2N2/PP4PP/RNBQKB1R w KQkq - 0 6","ask":"Black played ...exf4. What is the strongest reply?","best":["d4c5"],"before":"rnbqk2r/ppp2ppp/3p1n2/2b1p3/3PPP2/2P2N2/PP4PP/RNBQKB1R b KQkq - 0 5","hint":"Your d-pawn is touching a Black piece.","why":"dxc5 wins the bishop. Black grabbed f4 and left it hanging."},
  {"fen":"r1bqk1nr/pppp1ppp/n7/2b1p3/4PP2/5N2/PPPP2PP/RNBQKB1R w KQkq - 3 4","ask":"Black played ...Na6. What is the strongest reply?","best":["f4e5"],"before":"rnbqk1nr/pppp1ppp/8/2b1p3/4PP2/5N2/PPPP2PP/RNBQKB1R b KQkq - 2 3","hint":"Black's knight went to the side. Look at the centre.","why":"fxe5 wins a pawn. The knight on the edge does nothing for e5."},
  {"fen":"rnbqkb1r/pppp1p1p/5n2/6p1/4Pp1P/5N2/PPPP2P1/RNBQKB1R w KQkq - 1 5","ask":"Black played ...Nf6. What is the strongest reply?","best":["h4g5"],"before":"rnbqkbnr/pppp1p1p/8/6p1/4Pp1P/5N2/PPPP2P1/RNBQKB1R b KQkq - 0 4","hint":"Your h-pawn has something to take.","why":"hxg5! If ...Nxe4, Nc3 hits back, and after ...Qe7 the jump Nd5 attacks the queen."},
  {"fen":"r1bqkbnr/pppp1p1p/n7/4N3/4PppP/8/PPPP2P1/RNBQKB1R w KQkq - 2 6","ask":"Black played ...Na6. What is the strongest reply?","best":["f1c4"],"before":"rnbqkbnr/pppp1p1p/8/4N3/4PppP/8/PPPP2P1/RNBQKB1R b KQkq - 1 5","hint":"Two pieces on one weak square.","why":"Bc4 joins the e5 knight against f7. Black is already struggling to defend it."},
  {"fen":"rn1qkb1r/ppp2ppp/5n2/3P4/2B2p2/5N1b/PPPP2PP/RNBQK2R w KQkq - 3 6","ask":"Black played ...Bh3. What is the strongest reply?","best":["g2h3"],"before":"rnbqkb1r/ppp2ppp/5n2/3P4/2B2p2/5N2/PPPP2PP/RNBQK2R b KQkq - 2 5","hint":"Black's last move landed in front of a pawn.","why":"gxh3 wins the bishop. Your g2 pawn was watching h3."}
 ],
 targets:[
  {"fen":"rnbqkb1r/pppp1p1p/5n2/4N3/4PppP/8/PPPP2P1/RNBQKB1R w KQkq - 2 6","ask":"Classical 3...g5: where does your bishop go now? Tap the square.","squares":["c4"],"why":"Bc4. Aims at f7."},
  {"fen":"rnbqkbnr/pppp1p1p/8/6p1/4Pp2/5N2/PPPP2PP/RNBQKB1R w KQkq - 0 4","ask":"Classical 3...g5: where does your pawn go now? Tap the square.","squares":["h4"],"why":"h4. Break the chain before it is solid."},
  {"fen":"rnbq1rk1/ppp1bppp/8/8/2BP1p2/2n2N2/PPP3PP/R1BQ1RK1 w - - 0 9","ask":"Modern 3...d5: where does your pawn go now? Tap the square.","squares":["c3"],"why":"bxc3. Your centre is broad and f4 will fall."},
  {"fen":"rnbqk1nr/ppp2ppp/3p4/2b1p3/4PP2/5N2/PPPP2PP/RNBQKB1R w KQkq - 0 4","ask":"Declined 2...Bc5: where does your pawn go now? Tap the square.","squares":["c3"],"why":"c3. Prepares d4 to push the bishop away."},
  {"fen":"rnbqkbnr/pppp1ppp/8/4p3/4P3/8/PPPP1PPP/RNBQKBNR w KQkq - 0 2","ask":"Classical 3...g5: where does your pawn go now? Tap the square.","squares":["f4"],"why":"f4. Offers a pawn for the centre and the f-file."}
 ]
},
english:{
 units:[
  {"title":"Reversed Sicilian: first moves","goal":"play the opening moves of the line \"Reversed Sicilian\"","line":"Reversed Sicilian","plies":[1,8]},
  {"title":"Reversed Sicilian: the setup","goal":"carry on to the end of the line \"Reversed Sicilian\"","line":"Reversed Sicilian","plies":[9,17]},
  {"title":"Symmetrical: first moves","goal":"play the opening moves of the line \"Symmetrical\"","line":"Symmetrical","plies":[1,8]},
  {"title":"Symmetrical: the setup","goal":"carry on to the end of the line \"Symmetrical\"","line":"Symmetrical","plies":[9,17]},
  {"title":"Against 1...e6: first moves","goal":"play the opening moves of the line \"Against 1...e6\"","line":"Against 1...e6","plies":[1,8]},
  {"title":"Against 1...e6: the setup","goal":"carry on to the end of the line \"Against 1...e6\"","line":"Against 1...e6","plies":[9,15]}
 ],
 quizzes:[
  {"fen":"r1bqkb1r/ppn2ppp/2n5/2p1p3/8/2N2NP1/PP1PPPBP/R1BQ1RK1 w kq - 0 8","ask":"Black played ...e5. How do you continue?","options":["e4","Nxe5","d3"],"answer":2,"why":"d3 is solid, and Nd2 to c4 follows. Nxe5 loses a piece: ...Nxe5 Qa4+ Nc6."},
  {"fen":"r1bq1rk1/ppp1bppp/1nn5/4p3/8/2NP1NP1/PP2PPBP/R1BQ1RK1 w - - 1 9","ask":"Black has castled. How do you start queenside play?","options":["Nh4","b4","a3"],"answer":2,"why":"a3 prepares b4. Playing b4 at once drops the pawn to ...Bxb4."},
  {"fen":"r1bqk2r/ppn1bppp/2n5/2p1p3/8/2NP1NP1/PP2PPBP/R1BQ1RK1 w kq - 1 9","ask":"Black put the bishop on e7. What now?","options":["Nd2","e4","b4"],"answer":0,"why":"Nd2 heads for c4 and opens the bishop. b4 just loses a pawn to ...cxb4."},
  {"fen":"r1bqkb1r/pppp1ppp/2n2n2/4p3/2P5/2N2N2/PP1PPPPP/R1BQKB1R w KQkq - 4 4","ask":"Black has developed both knights. Where does your light bishop belong?","options":["Ng5","g3","Nxe5"],"answer":1,"why":"g3 prepares Bg2 on the long diagonal. Nxe5 gives up a knight for one pawn."}
 ],
 punish:[
  {"fen":"rnbqk2r/pppp1ppp/5n2/2b1p3/2P5/2N2N2/PP1PPPPP/R1BQKB1R w KQkq - 4 4","ask":"Black played ...Bc5. What is the strongest reply?","best":["f3e5"],"before":"rnbqkb1r/pppp1ppp/5n2/4p3/2P5/2N2N2/PP1PPPPP/R1BQKB1R b KQkq - 3 3","hint":"Is Black's centre pawn guarded?","why":"Nxe5 wins a pawn: with the queen's knight unmoved, nothing defends e5."},
  {"fen":"r1b1kb1r/ppp2ppp/2n2n2/3qp3/8/2N2NP1/PP1PPP1P/R1BQKB1R w KQkq - 0 6","ask":"Black played ...Qxd5. What is the strongest reply?","best":["c3d5"],"before":"r1bqkb1r/ppp2ppp/2n2n2/3Pp3/8/2N2NP1/PP1PPP1P/R1BQKB1R b KQkq - 0 5","hint":"Which piece of yours watches d5?","why":"Nxd5 wins the queen. Your c3 knight was guarding d5."},
  {"fen":"r2qkb1r/pp1bpppp/2n2n2/2pP4/8/2N2NP1/PP1PPP1P/R1BQKB1R w KQkq - 1 6","ask":"Black played ...Bd7. What is the strongest reply?","best":["d5c6"],"before":"r1bqkb1r/pp2pppp/2n2n2/2pP4/8/2N2NP1/PP1PPP1P/R1BQKB1R b KQkq - 0 5","hint":"Your pawn on d5 is still there. What can it take?","why":"dxc6 takes the knight. Black never recaptured on d5, so your pawn strikes again."},
  {"fen":"r1b1kb1r/ppp2ppp/1nn5/4p3/8/2N2NP1/PP1qPPBP/R1BQ1RK1 w kq - 0 8","ask":"Black played ...Qxd2. What is the strongest reply?","best":["c1d2"],"before":"r1bqkb1r/ppp2ppp/1nn5/4p3/8/2N2NP1/PP1PPPBP/R1BQ1RK1 b kq - 3 7","hint":"Check which pieces cover d2.","why":"Bxd2 wins the queen for a pawn. Your c1 bishop was guarding d2."},
  {"fen":"r1bqkb1r/ppn1pppp/2n5/8/2p5/2N2NP1/PP1PPPBP/R1BQ1RK1 w kq - 0 8","ask":"Black played ...c4. What is the strongest reply?","best":["d1a4"],"before":"r1bqkb1r/ppn1pppp/2n5/2p5/8/2N2NP1/PP1PPPBP/R1BQ1RK1 b kq - 3 7","hint":"One queen move can attack two weak spots.","why":"Qa4! It hits c4 and adds pressure to the pinned c6 knight, so material falls."}
 ],
 targets:[
  {"fen":"r1bqkb1r/pp2pppp/2n5/2pn4/8/2N2NP1/PP1PPP1P/R1BQKB1R w KQkq - 0 6","ask":"Symmetrical: where does your bishop go now? Tap the square.","squares":["g2"],"why":"Bg2. Once the f3 knight moves, this bishop looks straight at d5."},
  {"fen":"rnbq1rk1/ppp1bppp/4pn2/3p4/2P5/5NP1/PP1PPPBP/RNBQ1RK1 w - - 5 6","ask":"Against 1...e6: where does your pawn go now? Tap the square.","squares":["b3"],"why":"b3. A second long diagonal."},
  {"fen":"r1bqkb1r/pppp1ppp/2n2n2/4p3/2P5/2N2N2/PP1PPPPP/R1BQKB1R w KQkq - 4 4","ask":"Reversed Sicilian: where does your pawn go now? Tap the square.","squares":["g3"],"why":"g3. The bishop will rule the long diagonal."},
  {"fen":"r1bq1rk1/ppp1bppp/1nn5/4p3/8/2NP1NP1/PP2PPBP/R1BQ1RK1 w - - 1 9","ask":"Reversed Sicilian: where does your pawn go now? Tap the square.","squares":["a3"],"why":"a3. Prepares b4 and queenside play."},
  {"fen":"r1bqk2r/ppn1bppp/2n5/2p1p3/8/2NP1NP1/PP2PPBP/R1BQ1RK1 w kq - 1 9","ask":"Symmetrical: where does your knight go now? Tap the square.","squares":["d2"],"why":"Nd2. Opens the bishop and heads to c4."}
 ]
},
catalan:{
 units:[
  {"title":"Open Catalan: first moves","goal":"play the opening moves of the line \"Open Catalan\"","line":"Open Catalan","plies":[1,8]},
  {"title":"Open Catalan: the setup","goal":"carry on to the end of the line \"Open Catalan\"","line":"Open Catalan","plies":[9,19]},
  {"title":"Closed Catalan: first moves","goal":"play the opening moves of the line \"Closed Catalan\"","line":"Closed Catalan","plies":[1,8]},
  {"title":"Closed Catalan: the setup","goal":"carry on to the end of the line \"Closed Catalan\"","line":"Closed Catalan","plies":[9,21]}
 ],
 quizzes:[
  {"fen":"rnbqkb1r/pppp1ppp/4pn2/8/2PP4/8/PP2PPPP/RNBQKBNR w KQkq - 0 3","ask":"You play g3. What is the plan for the f1 bishop?","options":["To defend the c4 pawn","From g2 it presses the long diagonal towards d5 and b7","To get ready to castle long"],"answer":1,"why":"The g2 bishop is the point of the Catalan."},
  {"fen":"rnbq1rk1/1pp1bppp/p3pn2/8/2pP4/5NP1/PPQ1PPBP/RNB2RK1 w - - 0 8","ask":"Black played ...a6, preparing ...b5. What now?","options":["Be3","Qxc4","h3"],"answer":1,"why":"Qxc4 takes the pawn back now. After h3, ...b5 defends it."},
  {"fen":"rn1q1rk1/1bp1bppp/p3pn2/1p6/3P4/5NP1/PPQ1PPBP/RNB2RK1 w - - 2 10","ask":"Black put the bishop on b7. How do you develop your last minor piece?","options":["Na3","Bd2","Ng5"],"answer":1,"why":"Bd2 prepares Ba5 or Rc1. Ng5 lets ...Bxg2 and then ...Qxd4."},
  {"fen":"r2q1rk1/pb1nbppp/1pp1pn2/3p4/2PPP3/5NP1/PPQN1PBP/R1B2RK1 w - - 1 10","ask":"Black put the bishop on b7. What is your next move?","options":["e5","exd5","Ng5"],"answer":0,"why":"e5 gains space and pushes the knight back. exd5 releases all the pressure."}
 ],
 punish:[
  {"fen":"rnb1kb1r/ppp2ppp/4pn2/8/2pq4/5NP1/PP2PPBP/RNBQK2R w KQkq - 0 6","ask":"Black played ...Qxd4. What is the strongest reply?","best":["f3d4"],"before":"rnbqkb1r/ppp2ppp/4pn2/8/2pP4/5NP1/PP2PPBP/RNBQK2R b KQkq - 1 5","hint":"Count who is watching d4.","why":"Nxd4 wins the queen. Your f3 knight was guarding d4."},
  {"fen":"rnb2rk1/1pp1bppp/p3pn2/3q4/2QP4/5NP1/PP2PPBP/RNB2RK1 w - - 1 9","ask":"Black played ...Qd5. What is the strongest reply?","best":["c4c7"],"before":"rnbq1rk1/1pp1bppp/p3pn2/8/2QP4/5NP1/PP2PPBP/RNB2RK1 b - - 0 8","hint":"Before trading queens, look further up the board.","why":"Qxc7! Black offered a trade but left c7 loose. Take the pawn first."},
  {"fen":"r2q1rk1/pb1nbppp/1pp1pn2/4P3/2pP4/5NP1/PPQN1PBP/R1B2RK1 w - - 0 11","ask":"Black played ...dxc4. What is the strongest reply?","best":["e5f6"],"before":"r2q1rk1/pb1nbppp/1pp1pn2/3pP3/2PP4/5NP1/PPQN1PBP/R1B2RK1 b - - 0 10","hint":"Your e5 pawn is already attacking something.","why":"exf6 wins a piece. Deal with the f6 knight first, then take c4 back."},
  {"fen":"rn1q1rk1/2pbbppp/p3pn2/1p6/3P4/5NP1/PPQ1PPBP/RNB2RK1 w - - 2 10","ask":"Black played ...Bd7. What is the strongest reply?","best":["f3e5"],"before":"rnbq1rk1/2p1bppp/p3pn2/1p6/3P4/5NP1/PPQ1PPBP/RNB2RK1 b - - 1 9","hint":"A knight move can uncover your best bishop.","why":"Ne5 opens your g2 bishop towards a8 and eyes d7. Black has to scramble."},
  {"fen":"rnb1k2r/ppp1bppp/4pn2/8/2pq4/5NP1/PP2PPBP/RNBQ1RK1 w kq - 0 7","ask":"Black played ...Qxd4. What is the strongest reply?","best":["f3d4"],"before":"rnbqk2r/ppp1bppp/4pn2/8/2pP4/5NP1/PP2PPBP/RNBQ1RK1 b kq - 3 6","hint":"Count who is watching d4.","why":"Nxd4 wins the queen. If ...e5 Nf5, your g2 bishop still takes on b7."}
 ],
 targets:[
  {"fen":"r2qnrk1/pb1nbppp/1pp1p3/3pP3/2PP4/5NP1/PPQN1PBP/R1B2RK1 w - - 1 11","ask":"Closed Catalan: where does your pawn go now? Tap the square.","squares":["b3"],"why":"b3. Holds c4 firmly."},
  {"fen":"r1bq1rk1/p2nbppp/1pp1pn2/3p4/2PP4/5NP1/PPQNPPBP/R1B2RK1 w - - 0 9","ask":"Closed Catalan: where does your pawn go now? Tap the square.","squares":["e4"],"why":"e4. The thematic break."},
  {"fen":"rnbq1rk1/ppp1bppp/4pn2/8/2pP4/5NP1/PP2PPBP/RNBQ1RK1 w - - 4 7","ask":"Open Catalan: where does your queen go now? Tap the square.","squares":["c2"],"why":"Qc2. Goes after the c4 pawn."},
  {"fen":"r1bq1rk1/pppnbppp/4pn2/3p4/2PP4/5NP1/PP2PPBP/RNBQ1RK1 w - - 6 7","ask":"Closed Catalan: where does your queen go now? Tap the square.","squares":["c2"],"why":"Qc2. Protects c4 and supports e4."},
  {"fen":"rn1q1rk1/1bp1bppp/p3pn2/1p6/3P4/5NP1/PPQ1PPBP/RNB2RK1 w - - 2 10","ask":"Open Catalan: where does your bishop go now? Tap the square.","squares":["d2"],"why":"Bd2. Prepares Ba5 or Rc1, pressing c7."}
 ]
},
scandi:{
 units:[
  {"title":"The first moves","goal":"challenge e4 at once and place your queen on a5","line":"Main line 3...Qa5","plies":[1,6]},
  {"title":"Bishop first","goal":"get ...Bf5 in before ...e6","line":"Main line 3...Qa5","plies":[7,12]},
  {"title":"Solid finish","goal":"play ...c6 and ...Nbd7","line":"Main line 3...Qa5","plies":[13,16]},
  {"title":"Against 3.Nf3","goal":"develop with ...Bg4 and castle long","line":"Quiet 3.Nf3","plies":[5,10]},
  {"title":"Strike with ...e5","goal":"hit the centre before White castles","line":"Quiet 3.Nf3","plies":[11,12]},
  {"title":"White pushes e5","goal":"play ...Bf5 and attack the chain","line":"White does not take","plies":[3,12]},
  {"title":"The quiet 2.Nc3","goal":"take on e4 and trade knights","line":"2.Nc3","plies":[1,16]},
  {"title":"The b4 gambit","goal":"take the pawn and stay safe","line":"3.Nc3 Qa5 with b4","plies":[5,14]}
 ],
 quizzes:[
  {"fen":"rnb1kbnr/ppp1pppp/8/3q4/8/2N5/PPPP1PPP/R1BQKBNR b KQkq - 1 3","ask":"You play Qa5. Why does the queen go to a5?","options":["It is a safe square with an eye on c3","To win the knight on c3","It stops d4"],"answer":0,"why":"From a5 the queen is hard to chase for now."},
  {"fen":"rnb1kb1r/ppp1pppp/5n2/q7/3P4/2N2N2/PPP2PPP/R1BQKB1R b KQkq - 2 5","ask":"You play Bf5. Why ...Bf5 before ...e6?","options":["To win the c2 pawn","To stop White castling","...e6 would shut the bishop in"],"answer":2,"why":"The bishop gets outside the pawn chain."},
  {"fen":"rn2kb1r/ppp2ppp/4pn2/q4b2/2BP4/2N2N2/PPPB1PPP/R2QK2R b KQkq - 1 7","ask":"You play c6. What is ...c6 for?","options":["To attack the c4 bishop","It gives the queen a way back","To stop White castling"],"answer":1,"why":"The queen can retreat to c7 or d8."},
  {"fen":"rnb1kb1r/pp2pppp/2p2n2/q7/2B5/2NP4/PPPB1PPP/R2QK1NR b KQkq - 1 6","ask":"You play Qc7. Why step back to c7?","options":["A discovered attack on the queen is coming","To win the c4 bishop","To defend f7"],"answer":0,"why":"With a bishop on d2, a knight move would uncover an attack on a5."},
  {"fen":"rnbqkbnr/ppp1pppp/8/3pP3/8/8/PPPP1PPP/RNBQKBNR b KQkq - 0 2","ask":"You play Bf5. Why ...Bf5 after e5?","options":["It attacks e5","It stops d4","The bishop gets out before ...e6"],"answer":2,"why":"You get a French structure with a free bishop."},
  {"fen":"rn2kbnr/ppp1pppp/8/3q4/6b1/5N2/PPPPBPPP/RNBQK2R b KQkq - 3 4","ask":"White blocked your pin with Be2. How do you carry on?","options":["Nc6","Bh5","Nh6"],"answer":0,"why":"Nc6 develops and presses d4. Bh5 wastes time: d4 and c4 push your queen back."},
  {"fen":"rn1qkbnr/ppp2ppp/4p3/3pPb2/3P4/5N2/PPP2PPP/RNBQKB1R b KQkq - 1 4","ask":"White developed the knight to f3. How do you attack White's centre?","options":["g5","c5","Qe7"],"answer":1,"why":"c5 hits the base of the chain. g5 looks sharp, but Bxg5 just takes it."},
  {"fen":"rn2kb1r/pp3ppp/2p1pn2/q4b2/2BP4/2N2N2/PPPB1PPP/R2Q1RK1 b kq - 1 8","ask":"White has castled. How do you finish developing?","options":["h5","Nfd7","Nbd7"],"answer":2,"why":"Nbd7 develops and supports f6. h5 is too soon: Nd5 jumps in at your queen."},
  {"fen":"r2qkb1r/ppp2ppp/4pn2/8/3P2b1/5N2/PPP1BPPP/R1BQ1RK1 b kq - 1 8","ask":"White has castled. What completes your development?","options":["c5","Ne4","Be7"],"answer":2,"why":"Be7 readies castling. c5 opens things too early: Bb5+ arrives while your king is still in the centre."},
  {"fen":"rnb1kb1r/ppp1pppp/5n2/q7/3P4/2N2N2/PPP2PPP/R1BQKB1R b KQkq - 2 5","ask":"White developed the knight to f3. What now?","options":["Na6","Bf5","e5"],"answer":1,"why":"Bf5 gets the bishop out before ...e6. e5 is tempting, but Nxe5 wins the pawn."}
 ],
 punish:[
  {"fen":"rn2kb1r/pp2pppp/1qp2n2/1N3Q2/3P4/8/PPPB1PPP/R3KB1R b KQkq - 1 9","ask":"White played Qf5. What is the strongest reply?","best":["e7e6"],"before":"rn2kb1r/pp2pppp/1qp2n2/1N6/3P4/5Q2/PPPB1PPP/R3KB1R w KQkq - 0 9","hint":"White's queen and knight are both exposed. Hit one, then take the other.","why":"...e6! It hits White's queen, and after Qe5 cxb5 you win the knight."},
  {"fen":"r3kb1r/pppnpppp/5nb1/q7/1PBP2P1/2N2P2/P1P1N2P/R1BQK2R b KQkq - 0 9","ask":"White played b4. What is the strongest reply?","best":["a5b4"],"before":"r3kb1r/pppnpppp/5nb1/q7/2BP2P1/2N2P2/PPP1N2P/R1BQK2R w KQkq - 1 9","hint":"White pushed a pawn at your queen. Is it really protected?","why":"...Qxb4 wins a pawn. Then castle long and your rook lines up against d4."},
  {"fen":"rnbqkbnr/ppp1pppp/8/3p4/4P3/5Q2/PPPP1PPP/RNB1KBNR b KQkq - 1 2","ask":"White played Qf3. What is the strongest reply?","best":["d5e4"],"before":"rnbqkbnr/ppp1pppp/8/3p4/4P3/8/PPPP1PPP/RNBQKBNR w KQkq - 0 2","hint":"White brought out the queen instead of defending. What can you take?","why":"...dxe4 wins a pawn. After Qxe4, ...Nf6 hits the queen and gains time."},
  {"fen":"rnb1kbnr/ppp1pppp/8/3q4/8/8/PPPPBPPP/RNBQK1NR b KQkq - 1 3","ask":"White played Be2. What is the strongest reply?","best":["d5g2"],"before":"rnb1kbnr/ppp1pppp/8/3q4/8/8/PPPP1PPP/RNBQKBNR w KQkq - 0 3","hint":"White's last move stopped guarding something near the king.","why":"...Qxg2 wins a pawn that the bishop stopped guarding. If Bf3, retreat to g6."},
  {"fen":"r1bqkb1r/pppnpppp/5n2/8/3PN3/4B3/PPP2PPP/R2QKBNR b KQkq - 2 5","ask":"White played Be3. What is the strongest reply?","best":["f6e4"],"before":"r1bqkb1r/pppnpppp/5n2/8/3PN3/8/PPP2PPP/R1BQKBNR w KQkq - 1 5","hint":"Count the attackers and defenders of e4.","why":"...Nxe4 wins a knight: two of yours hit e4 and Be3 did not help defend it."},
  {"fen":"2kr1bnr/ppp1pppp/2n5/3q4/3P1Bb1/5N2/PPP1BPPP/RN1QK2R b KQ - 2 6","ask":"White played Bf4. What is the strongest reply?","best":["g4f3"],"before":"2kr1bnr/ppp1pppp/2n5/3q4/3P2b1/5N2/PPP1BPPP/RNBQK2R w KQ - 1 6","hint":"Which White piece guards d4? Think about removing it.","why":"...Bxf3 removes a guard of d4. After Bxf3 Qxd4 you win a pawn."}
 ],
 targets:[
  {"fen":"rnb1kbnr/ppp1pppp/8/q7/8/2N5/PPPP1PPP/R1BQKBNR w KQkq - 2 4","ask":"Your queen on a5 eyes a White knight. Tap it.","squares":["c3"],"why":"The queen looks along the diagonal to c3."},
  {"fen":"r3kbnr/ppp1pppp/2n5/3q4/6b1/5N2/PPPPBPPP/RNBQK2R w KQkq - 4 5","ask":"You pinned a knight. Tap the White knight.","squares":["f3"],"why":"The bishop on g4 pins it to the bishop on e2."},
  {"fen":"2kr1bnr/ppp1pppp/2n5/3q4/3P2b1/5N2/PPP1BPPP/RNBQK2R w KQ - 1 6","ask":"You castled long. Tap the White pawn your pieces are pressing.","squares":["d4"],"why":"The queen and c6 knight both hit d4, with the d8 rook lined up behind."},
  {"fen":"r3kbnr/pp3ppp/1qn1p3/2ppPb2/3P4/2P2N2/PP2BPPP/RNBQK2R w KQkq - 3 7","ask":"Your queen is on b6. Tap the two White pawns it helps to attack.","squares":["b2","d4"],"why":"The queen hits b2 directly and, behind the c5 pawn, supports the attack on d4."},
  {"fen":"rnbqkbnr/ppp1pppp/8/3p4/4P3/8/PPPP1PPP/RNBQKBNR w KQkq - 0 2","ask":"Tap the White pawn your first move attacks.","squares":["e4"],"why":"1...d5 challenges e4 at once."}
 ]
},
dragon:{
 units:[
  {"title":"Yugoslav Attack: first moves","goal":"play the opening moves of the line \"Yugoslav Attack\"","line":"Yugoslav Attack","plies":[1,8]},
  {"title":"Yugoslav Attack: the setup","goal":"carry on to the end of the line \"Yugoslav Attack\"","line":"Yugoslav Attack","plies":[9,22]},
  {"title":"Classical 6.Be2: first moves","goal":"play the opening moves of the line \"Classical 6.Be2\"","line":"Classical 6.Be2","plies":[1,8]},
  {"title":"Classical 6.Be2: the setup","goal":"carry on to the end of the line \"Classical 6.Be2\"","line":"Classical 6.Be2","plies":[9,20]}
 ],
 quizzes:[
  {"fen":"rnbq1rk1/pp2ppbp/3p1np1/8/3NP3/2N1B3/PPP1BPPP/R2Q1RK1 b - - 5 8","ask":"White has developed Be3. How do you develop with pressure on d4?","options":["Nc6","b5","e5"],"answer":0,"why":"Nc6 presses d4. e5 looks active, but Ndb5 heads for d6."},
  {"fen":"rnbqkb1r/pp2pppp/3p1n2/8/3NP3/2N5/PPP2PPP/R1BQKB1R b KQkq - 2 5","ask":"White played Nc3. What makes this the Dragon?","options":["Be6","Qd7","g6"],"answer":2,"why":"g6 readies the bishop for g7. Be6 allows Nxe6 fxe6 and doubled pawns."},
  {"fen":"r1bq1rk1/pp2ppbp/2np1np1/8/4P3/1NN1B3/PPP1BPPP/R2Q1RK1 b - - 7 9","ask":"White has played Nb3. What now?","options":["Be6","Nh5","d5"],"answer":0,"why":"Be6 eyes c4 and prepares ...d5. ...d5 at once simply drops a pawn."},
  {"fen":"r2q1rk1/pp1bppbp/2np1np1/8/2BNP3/2N1BP2/PPPQ2PP/2KR3R b - - 6 10","ask":"White has castled long. How do you join the attack?","options":["Bh8","Nh5","Rc8"],"answer":2,"why":"Rc8 uses the c-file. Nh5 wastes time while White pushes on your king."}
 ],
 punish:[
  {"fen":"rnbqkb1r/pp2pppp/3p1n2/6B1/3NP3/8/PPP2PPP/RN1QKB1R b KQkq - 2 5","ask":"White played Bg5. What is the strongest reply?","best":["f6e4"],"before":"rnbqkb1r/pp2pppp/3p1n2/8/3NP3/8/PPP2PPP/RNBQKB1R w KQkq - 1 5","hint":"The bishop left the knights free to take something.","why":"...Nxe4! You grab a pawn and hit the g5 bishop."},
  {"fen":"rnbq1rk1/pp2ppbp/3p1np1/8/3NPB2/2N5/PPP1BPPP/R2Q1RK1 b - - 5 8","ask":"White played Bf4. What is the strongest reply?","best":["e7e5"],"before":"rnbq1rk1/pp2ppbp/3p1np1/8/3NP3/2N5/PPP1BPPP/R1BQ1RK1 w - - 4 8","hint":"One pawn move can attack two pieces.","why":"...e5 forks the bishop on f4 and the knight on d4."},
  {"fen":"r1bq1rk1/pp2ppbp/B1np1np1/8/3NP3/2N1BP2/PPPQ2PP/R3K2R b KQ - 4 9","ask":"White played Ba6. What is the strongest reply?","best":["c6d4"],"before":"r1bq1rk1/pp2ppbp/2np1np1/8/3NP3/2N1BP2/PPPQ2PP/R3KB1R w KQ - 3 9","hint":"The a6 bishop is loose, but trade something first.","why":"...Nxd4 Bxd4 bxa6: swap knights first, then your pawn wins the bishop."},
  {"fen":"rnbqk2r/pp2ppbp/3p1np1/8/3NP3/2N1B3/PPP2PPP/RQ2KB1R b KQkq - 3 7","ask":"White played Qb1. What is the strongest reply?","best":["f6g4"],"before":"rnbqk2r/pp2ppbp/3p1np1/8/3NP3/2N1B3/PPP2PPP/R2QKB1R w KQkq - 2 7","hint":"Which White piece can your knight harass?","why":"...Ng4! It goes after the e3 bishop, one of White's most useful pieces."}
 ],
 targets:[
  {"fen":"rnbq1rk1/pp2ppbp/3p1np1/8/3NP3/2N1B3/PPP1BPPP/R2Q1RK1 b - - 5 8","ask":"Classical 6.Be2: where does your knight go now? Tap the square.","squares":["c6"],"why":"Nc6. Pressures d4."},
  {"fen":"2rq1rk1/pp1bppbp/2np1np1/8/3NP3/1BN1BP2/PPPQ2PP/2KR3R b - - 8 11","ask":"Yugoslav Attack: where does your knight go now? Tap the square.","squares":["e5"],"why":"Ne5. Heading for c4."},
  {"fen":"r1bq1rk1/pp2ppbp/2np1np1/8/4P3/1NN1B3/PPP1BPPP/R2Q1RK1 b - - 7 9","ask":"Classical 6.Be2: where does your bishop go now? Tap the square.","squares":["e6"],"why":"Be6. Eyes c4 and supports ...d5."},
  {"fen":"rnbqkb1r/pp2pppp/3p1n2/8/3NP3/2N5/PPP2PPP/R1BQKB1R b KQkq - 2 5","ask":"Yugoslav Attack: where does your pawn go now? Tap the square.","squares":["g6"],"why":"g6. The Dragon. The bishop will be your best piece."},
  {"fen":"r2q1rk1/pp1bppbp/2np1np1/8/2BNP3/2N1BP2/PPPQ2PP/2KR3R b - - 6 10","ask":"Yugoslav Attack: where does your rook go now? Tap the square.","squares":["c8"],"why":"Rc8. The rook joins the attack on the c-file."}
 ]
},
slav:{
 units:[
  {"title":"Main line: first moves","goal":"play the opening moves of the line \"Main line\"","line":"Main line","plies":[1,8]},
  {"title":"Main line: the setup","goal":"carry on to the end of the line \"Main line\"","line":"Main line","plies":[9,18]},
  {"title":"Exchange: first moves","goal":"play the opening moves of the line \"Exchange\"","line":"Exchange","plies":[1,8]},
  {"title":"Exchange: the setup","goal":"carry on to the end of the line \"Exchange\"","line":"Exchange","plies":[9,20]}
 ],
 quizzes:[
  {"fen":"rnbqkb1r/pp2pppp/2p2n2/8/P1pP4/2N2N2/1P2PPPP/R1BQKB1R b KQkq - 0 5","ask":"White played a4 to stop ...b5. What now?","options":["Bf5","Be6","Bd7"],"answer":0,"why":"Bf5 gets the bishop out to a good square. Be6 blocks your e-pawn and allows e4."},
  {"fen":"rnbqkbnr/ppp1pppp/8/3p4/2PP4/8/PP2PPPP/RNBQKBNR b KQkq - 0 2","ask":"White offers the Queen's Gambit with c4. How do you support d5?","options":["Nd7","Bg4","c6"],"answer":2,"why":"c6 holds d5 and keeps the c8 bishop free. Bg4 allows cxd5, and after ...Qxd5 Nc3 gains time on your queen."},
  {"fen":"r2qkb1r/pp3ppp/2n1pn2/3p4/3P1B2/2NQPN2/PP3PPP/R3K2R b KQkq - 0 9","ask":"White has recaptured on d3 with the queen. How do you trade off the f4 bishop?","options":["Bd6","Nb4","Nb8"],"answer":0,"why":"Bd6 offers the swap. Nb4 runs into Qb5+ and helps White."},
  {"fen":"r1bqkb1r/pp2pppp/2n2n2/3p4/3P1B2/2N1P3/PP3PPP/R2QKBNR b KQkq - 0 6","ask":"White played e3. What do you do with your light bishop?","options":["Bf5","e5","g5"],"answer":0,"why":"Bf5 develops actively. e5 is tempting, but Bxe5 just takes the pawn."}
 ],
 punish:[
  {"fen":"rnbqkb1r/pp2pppp/5n2/3N4/3P4/8/PP2PPPP/R1BQKBNR b KQkq - 0 5","ask":"White played Nxd5. What is the strongest reply?","best":["d8d5"],"before":"rnbqkb1r/pp2pppp/5n2/3p4/3P4/2N5/PP2PPPP/R1BQKBNR w KQkq - 2 5","hint":"White has just taken on d5. Recapture.","why":"...Qxd5 wins a knight for a pawn. Your queen can safely take back."},
  {"fen":"rn1qk2r/pp3ppp/2p1Bn2/5b2/Pb1P4/2N1PN2/1P3PPP/R1BQK2R b KQkq - 0 8","ask":"White played Bxe6. What is the strongest reply?","best":["f5e6"],"before":"rn1qk2r/pp3ppp/2p1pn2/5b2/PbBP4/2N1PN2/1P3PPP/R1BQK2R w KQkq - 1 8","hint":"White has given something away. Which capture is tidiest?","why":"...Bxe6 takes a bishop for a pawn, and your pawns stay whole."},
  {"fen":"r1bqkb1r/pp2pppp/2n2n2/3p4/3P1B2/1QN5/PP2PPPP/R3KBNR b KQkq - 5 6","ask":"White played Qb3. What is the strongest reply?","best":["c6d4"],"before":"r1bqkb1r/pp2pppp/2n2n2/3p4/3P1B2/2N5/PP2PPPP/R2QKBNR w KQkq - 4 6","hint":"White's queen left a centre pawn short of help.","why":"...Nxd4 wins a pawn. After Qa4+, ...Nc6 blocks and you keep it."},
  {"fen":"r2qkb1r/pp2pppp/2n2n2/3N1b2/3P1B2/4P3/PP3PPP/R2QKBNR b KQkq - 0 7","ask":"White played Nxd5. What is the strongest reply?","best":["f6d5"],"before":"r2qkb1r/pp2pppp/2n2n2/3p1b2/3P1B2/2N1P3/PP3PPP/R2QKBNR w KQkq - 1 7","hint":"Take back with the piece that also hits something.","why":"...Nxd5 wins the knight, and it attacks the f4 bishop too."},
  {"fen":"r2qkb1r/pp3ppp/2n1pn2/3p4/3PPB2/2Nb1N2/PP3PPP/R2QK2R b KQkq - 0 9","ask":"White played e4. What is the strongest reply?","best":["d5e4"],"before":"r2qkb1r/pp3ppp/2n1pn2/3p4/3P1B2/2NbPN2/PP3PPP/R2QK2R w KQkq - 0 9","hint":"White did not recapture. Can a pawn support your piece?","why":"...dxe4 guards your bishop on d3 and attacks f3. White forgot to take back."}
 ],
 targets:[
  {"fen":"r1bqkb1r/pp2pppp/2n2n2/3p4/3P1B2/2N1P3/PP3PPP/R2QKBNR b KQkq - 0 6","ask":"Exchange: where does your bishop go now? Tap the square.","squares":["f5"],"why":"Bf5. Mirror White and stay active."},
  {"fen":"rnbqkb1r/pp2pppp/2p2n2/3p4/2PP4/2N2N2/PP2PPPP/R1BQKB1R b KQkq - 3 4","ask":"Main line: where does your pawn go now? Tap the square.","squares":["c4"],"why":"dxc4. Now the pawn is hard to regain quickly."},
  {"fen":"rn1q1rk1/pp3ppp/2p1pn2/5b2/PbBP4/2N1PN2/1P2QPPP/R1B2RK1 b - - 4 9","ask":"Main line: where does your knight go now? Tap the square.","squares":["d7"],"why":"Nbd7. All your knights and bishops are out."},
  {"fen":"r2qkb1r/pp3ppp/2n1pn2/3p4/3P1B2/2NQPN2/PP3PPP/R3K2R b KQkq - 0 9","ask":"Exchange: where does your bishop go now? Tap the square.","squares":["d6"],"why":"Bd6. Trade the strong f4 bishop."},
  {"fen":"rnbqkbnr/ppp1pppp/8/3p4/2PP4/8/PP2PPPP/RNBQKBNR b KQkq - 0 2","ask":"Main line: where does your pawn go now? Tap the square.","squares":["c6"],"why":"c6. Supports d5 without blocking the bishop."}
 ]
},
nimzo:{
 units:[
  {"title":"Rubinstein 4.e3: first moves","goal":"play the opening moves of the line \"Rubinstein 4.e3\"","line":"Rubinstein 4.e3","plies":[1,8]},
  {"title":"Rubinstein 4.e3: the setup","goal":"carry on to the end of the line \"Rubinstein 4.e3\"","line":"Rubinstein 4.e3","plies":[9,16]},
  {"title":"Classical 4.Qc2: first moves","goal":"play the opening moves of the line \"Classical 4.Qc2\"","line":"Classical 4.Qc2","plies":[1,8]},
  {"title":"Classical 4.Qc2: the setup","goal":"carry on to the end of the line \"Classical 4.Qc2\"","line":"Classical 4.Qc2","plies":[9,16]},
  {"title":"When White plays 3.Nf3: first moves","goal":"play the opening moves of the line \"When White plays 3.Nf3\"","line":"When White plays 3.Nf3","plies":[1,8]},
  {"title":"When White plays 3.Nf3: the setup","goal":"carry on to the end of the line \"When White plays 3.Nf3\"","line":"When White plays 3.Nf3","plies":[9,14]}
 ],
 quizzes:[
  {"fen":"rnbqkb1r/pppp1ppp/4pn2/8/2PP4/2N5/PP2PPPP/R1BQKBNR b KQkq - 1 3","ask":"You play Bb4. Why ...Bb4?","options":["It wins the c4 pawn","It pins the c3 knight and so fights for e4","It threatens to win the knight at once"],"answer":1,"why":"A pinned knight cannot support e4."},
  {"fen":"rnbq1rk1/pppp1ppp/4pn2/8/1bPP4/P1N5/1PQ1PPPP/R1B1KBNR b KQ - 0 5","ask":"You play Bxc3+. What do you give White by taking on c3?","options":["The bishop pair, while you gain development","A free extra pawn","The e4 square for ever"],"answer":0,"why":"It is a trade of one advantage for another."},
  {"fen":"rnbqkb1r/pppp1ppp/4pn2/8/2PP4/5N2/PP2PPPP/RNBQKB1R b KQkq - 1 3","ask":"You play d5. Why ...d5 and not ...Bb4 here?","options":["Because ...Bb4+ would lose the bishop","Because ...d5 wins the c4 pawn at once","There is no knight on c3 to pin"],"answer":2,"why":"With the knight on f3 you can transpose to the Queen's Gambit Declined."},
  {"fen":"rnbq1rk1/pp2bppp/4pn2/2Pp4/2P2B2/2N1PN2/PP3PPP/R2QKB1R b KQ - 0 7","ask":"White has taken on c5. How do you take back?","options":["Bd7","Bxc5","Nh5"],"answer":1,"why":"Bxc5 develops and evens the pawns. Nh5 ignores c5 and lets Bxb8 and cxd5."}
 ],
 punish:[
  {"fen":"rnbq1rk1/pp3ppp/4pn2/2P5/1bp5/2NBPN2/PP3PPP/R1BQ1RK1 b - - 0 8","ask":"White played dxc5. What is the strongest reply?","best":["c4d3"],"before":"rnbq1rk1/pp3ppp/4pn2/2p5/1bpP4/2NBPN2/PP3PPP/R1BQ1RK1 w - - 0 8","hint":"Your c4 pawn is touching something.","why":"...cxd3 wins a bishop. White took on c5 and forgot d3 was attacked."},
  {"fen":"rnbq1rk1/pppp1ppQ/4pn2/8/1bPP4/2N5/PP2PPPP/R1B1KBNR b KQ - 0 5","ask":"White played Qxh7. What is the strongest reply?","best":["f6h7"],"before":"rnbq1rk1/pppp1ppp/4pn2/8/1bPP4/2N5/PPQ1PPPP/R1B1KBNR w KQ - 4 5","hint":"The check is not as scary as it looks.","why":"...Nxh7 wins the queen. Your f6 knight guards h7."},
  {"fen":"rnbqk2r/ppp1bppp/4pn2/3N4/2PP4/5N2/PP2PPPP/R1BQKB1R b KQkq - 0 5","ask":"White played Nxd5. What is the strongest reply?","best":["e6d5"],"before":"rnbqk2r/ppp1bppp/4pn2/3p4/2PP4/2N2N2/PP2PPPP/R1BQKB1R w KQkq - 2 5","hint":"Recapture and count the pieces.","why":"...exd5 wins a knight for a pawn. Your e6 pawn takes back."},
  {"fen":"rnbq1rk1/ppB1bppp/4pn2/3p4/2PP4/2N2N2/PP2PPPP/R2QKB1R b KQ - 0 6","ask":"White played Bxc7. What is the strongest reply?","best":["d8c7"],"before":"rnbq1rk1/ppp1bppp/4pn2/3p4/2PP1B2/2N2N2/PP2PPPP/R2QKB1R w KQ - 4 6","hint":"White has given something away.","why":"...Qxc7 wins a bishop for a pawn. Your queen can take safely."},
  {"fen":"rnbq1rk1/ppp2ppp/4pn2/3p4/2PP4/P4Q2/1P2PPPP/R1B1KBNR b KQ - 1 7","ask":"White played Qf3. What is the strongest reply?","best":["d5c4"],"before":"rnbq1rk1/ppp2ppp/4pn2/3p4/2PP4/P1Q5/1P2PPPP/R1B1KBNR w KQ - 0 7","hint":"Which White pawn is left alone?","why":"...dxc4 wins a pawn. The queen stepped away and c4 has no defender."}
 ],
 targets:[
  {"fen":"rnbqkb1r/pppp1ppp/4pn2/8/2PP4/2N5/PP2PPPP/R1BQKBNR b KQkq - 1 3","ask":"Rubinstein 4.e3: where does your bishop go now? Tap the square.","squares":["b4"],"why":"Bb4. The pin stops e4."},
  {"fen":"rnbq1rk1/pp3ppp/4pn2/2p5/1bBP4/2N1PN2/PP3PPP/R1BQ1RK1 b - - 0 8","ask":"Rubinstein 4.e3: where does your knight go now? Tap the square.","squares":["d7"],"why":"Nbd7. Flexible. Next comes ...b6 and ...Bb7."},
  {"fen":"rnbq1rk1/ppp2ppp/4pn2/8/2QP4/P4N2/1P2PPPP/R1B1KB1R b KQ - 0 8","ask":"Classical 4.Qc2: where does your pawn go now? Tap the square.","squares":["b6"],"why":"b6. The bishop goes to b7 or a6."},
  {"fen":"rnbqkb1r/pppp1ppp/4pn2/8/2PP4/5N2/PP2PPPP/RNBQKB1R b KQkq - 1 3","ask":"When White plays 3.Nf3: where does your pawn go now? Tap the square.","squares":["d5"],"why":"d5. No pin is available, so switch to a Queen's Gambit Declined."},
  {"fen":"rnbq1rk1/ppp2ppp/4pn2/3p4/1bPP4/2NBPN2/PP3PPP/R1BQK2R b KQ - 1 6","ask":"Rubinstein 4.e3: where does your pawn go now? Tap the square.","squares":["c5"],"why":"c5. Hits d4 from the other side."}
 ]
},
dutch:{
 units:[
  {"title":"Leningrad: first moves","goal":"play the opening moves of the line \"Leningrad\"","line":"Leningrad","plies":[1,8]},
  {"title":"Leningrad: the setup","goal":"carry on to the end of the line \"Leningrad\"","line":"Leningrad","plies":[9,14]},
  {"title":"Stonewall: first moves","goal":"play the opening moves of the line \"Stonewall\"","line":"Stonewall","plies":[1,8]},
  {"title":"Stonewall: the setup","goal":"carry on to the end of the line \"Stonewall\"","line":"Stonewall","plies":[9,14]}
 ],
 quizzes:[
  {"fen":"rnbqkb1r/pppp2pp/4pn2/5p2/3P4/5NP1/PPP1PPBP/RNBQK2R b KQkq - 1 4","ask":"White played Nf3. How do you take hold of the light squares?","options":["e5","h5","d5"],"answer":2,"why":"d5 locks them down. e5 just gives a pawn to dxe5."},
  {"fen":"rnbqkb1r/ppp3pp/4pn2/3p1p2/3P4/5NP1/PPP1PPBP/RNBQ1RK1 b kq - 1 5","ask":"White has castled. Where does your dark bishop go?","options":["h5","Bd6","e5"],"answer":1,"why":"Bd6 is its active square. e5 is premature and dxe5 wins a pawn."},
  {"fen":"rnbq1rk1/ppppp1bp/5np1/5p2/2PP4/5NP1/PP2PPBP/RNBQ1RK1 b - - 0 6","ask":"White played c4. How do you prepare ...e5?","options":["h5","d6","e5"],"answer":1,"why":"d6 prepares it. Playing ...e5 at once loses a pawn to dxe5."},
  {"fen":"rnbqkb1r/ppppp1pp/5n2/5p2/3P4/6P1/PPP1PPBP/RNBQK1NR b KQkq - 2 3","ask":"White fianchettoed with Bg2. Where does your dark bishop head?","options":["Ng4","e5","g6"],"answer":2,"why":"g6 gets it to g7. e5 at once simply drops a pawn."}
 ],
 punish:[
  {"fen":"rnbqkb1r/pBppp2p/5np1/5p2/3P4/6P1/PPP1PP1P/RNBQK1NR b KQkq - 0 4","ask":"White played Bxb7. What is the strongest reply?","best":["c8b7"],"before":"rnbqkb1r/ppppp2p/5np1/5p2/3P4/6P1/PPP1PPBP/RNBQK1NR w KQkq - 0 4","hint":"White grabbed a pawn without support.","why":"...Bxb7 wins a bishop for a pawn. White had nothing behind it."},
  {"fen":"rnbqkb1r/pBpp2pp/4pn2/5p2/3P4/6P1/PPP1PP1P/RNBQK1NR b KQkq - 0 4","ask":"White played Bxb7. What is the strongest reply?","best":["c8b7"],"before":"rnbqkb1r/pppp2pp/4pn2/5p2/3P4/6P1/PPP1PPBP/RNBQK1NR w KQkq - 0 4","hint":"White grabbed a pawn without support.","why":"...Bxb7 wins a bishop for a pawn. White had nothing behind it."},
  {"fen":"rnbqkb1r/ppppp1pp/5n1B/5p2/3P4/6P1/PPP1PP1P/RN1QKBNR b KQkq - 2 3","ask":"White played Bh6. What is the strongest reply?","best":["g7h6"],"before":"rnbqkb1r/ppppp1pp/5n2/5p2/3P4/6P1/PPP1PP1P/RNBQKBNR w KQkq - 1 3","hint":"Check your pawns before your pieces.","why":"...gxh6 wins the bishop. Your g7 pawn covers h6."},
  {"fen":"rnbqk2r/ppppp1bp/5np1/5p2/3PP3/5NP1/PPP2PBP/RNBQK2R b KQkq - 0 5","ask":"White played e4. What is the strongest reply?","best":["f5e4"],"before":"rnbqk2r/ppppp1bp/5np1/5p2/3P4/5NP1/PPP1PPBP/RNBQK2R w KQkq - 2 5","hint":"Your f-pawn can do some work.","why":"...fxe4 wins a pawn. When the knight moves, ...d5 holds on to e4."},
  {"fen":"rnbqkb1r/ppp3pp/4pn2/3p1p2/3PP3/5NP1/PPP2PBP/RNBQK2R b KQkq - 0 5","ask":"White played e4. What is the strongest reply?","best":["f5e4"],"before":"rnbqkb1r/ppp3pp/4pn2/3p1p2/3P4/5NP1/PPP1PPBP/RNBQK2R w KQkq - 0 5","hint":"Your f-pawn can do some work.","why":"...fxe4 wins a pawn. If Ne5, ...c5 hits back in the centre."}
 ],
 targets:[
  {"fen":"rnbqkb1r/ppppp1pp/5n2/5p2/3P4/6P1/PPP1PPBP/RNBQK1NR b KQkq - 2 3","ask":"Leningrad: where does your pawn go now? Tap the square.","squares":["g6"],"why":"g6. A King's Indian bishop with extra kingside space."},
  {"fen":"rnbq1rk1/ppppp1bp/5np1/5p2/2PP4/5NP1/PP2PPBP/RNBQ1RK1 b - - 0 6","ask":"Leningrad: where does your pawn go now? Tap the square.","squares":["d6"],"why":"d6. Prepares ...e5."},
  {"fen":"rnbqk2r/ppp3pp/3bpn2/3p1p2/2PP4/5NP1/PP2PPBP/RNBQ1RK1 b kq - 0 6","ask":"Stonewall: where does your pawn go now? Tap the square.","squares":["c6"],"why":"c6. The wall is complete."},
  {"fen":"rnbqkb1r/pppp2pp/4pn2/5p2/3P4/5NP1/PPP1PPBP/RNBQK2R b KQkq - 1 4","ask":"Stonewall: where does your pawn go now? Tap the square.","squares":["d5"],"why":"d5. Locks the light squares."},
  {"fen":"rnbq1rk1/ppp1p1bp/3p1np1/5p2/2PP4/2N2NP1/PP2PPBP/R1BQ1RK1 b - - 1 7","ask":"Leningrad: where does your queen go now? Tap the square.","squares":["e8"],"why":"Qe8. Supports ...e5."}
 ]
},
flank:{
 units:[
  {"title":"English: 1...e5: first moves","goal":"play the opening moves of the line \"English: 1...e5\"","line":"English: 1...e5","plies":[1,8]},
  {"title":"English: 1...e5: the setup","goal":"carry on to the end of the line \"English: 1...e5\"","line":"English: 1...e5","plies":[9,16]},
  {"title":"Reti: 1.Nf3: first moves","goal":"play the opening moves of the line \"Reti: 1.Nf3\"","line":"Reti: 1.Nf3","plies":[1,8]},
  {"title":"Reti: 1.Nf3: the setup","goal":"carry on to the end of the line \"Reti: 1.Nf3\"","line":"Reti: 1.Nf3","plies":[9,16]},
  {"title":"Reti with c4: first moves","goal":"play the opening moves of the line \"Reti with c4\"","line":"Reti with c4","plies":[1,8]},
  {"title":"Reti with c4: the setup","goal":"carry on to the end of the line \"Reti with c4\"","line":"Reti with c4","plies":[9,16]}
 ],
 quizzes:[
  {"fen":"rnbqkb1r/pp2pppp/2p2n2/3p4/8/5NP1/PPPPPPBP/RNBQ1RK1 b kq - 1 4","ask":"White has castled. How do you develop your light bishop?","options":["e5","Bg4","g5"],"answer":1,"why":"Bg4 gets out before ...e6. e5 is too early: Nxe5 wins the pawn."},
  {"fen":"r1bqkbnr/ppp2ppp/2n5/1B1pp3/8/1P2P3/PBPP1PPP/RN1QK1NR b KQkq - 1 4","ask":"White played Bb5, pinning your knight. How do you hold e5?","options":["Bf5","Nf6","Bd6"],"answer":2,"why":"Bd6 guards e5. Nf6 develops but lets Bxe5 take the pawn."},
  {"fen":"rnbqkb1r/ppp2ppp/8/3np3/8/2N3P1/PP1PPPBP/R1BQK1NR b KQkq - 1 5","ask":"White played Bg2, attacking your knight. Where should it go?","options":["Na6","Bb4","Nb6"],"answer":2,"why":"Nb6 is safe and still controls the centre."},
  {"fen":"rn1qkb1r/pp2pppp/2p2n2/3p4/6b1/3P1NP1/PPP1PPBP/RNBQ1RK1 b kq - 0 5","ask":"White played d3, challenging your bishop's diagonal. What now?","options":["Nbd7","c5","e5"],"answer":0,"why":"Nbd7 supports ...e5 first. Playing e5 at once loses it to Nxe5."},
  {"fen":"r1bqk1nr/ppp2ppp/2nb4/1B1pp3/8/1P2PN2/PBPP1PPP/RN1QK2R b KQkq - 3 5","ask":"White played Nf3, attacking e5. How do you defend it?","options":["Ne7","f6","Bd7"],"answer":1,"why":"f6 holds e5 firmly. Bd7 adds no guard to e5, so White can trade on c6 and go after it."}
 ],
 punish:[
  {"fen":"rnbqkb1r/ppp2ppp/5n2/3pp3/2P5/2N3PN/PP1PPP1P/R1BQKB1R b KQkq - 1 4","ask":"White played Nh3. What is the strongest reply?","best":["d5d4"],"before":"rnbqkb1r/ppp2ppp/5n2/3pp3/2P5/2N3P1/PP1PPP1P/R1BQKBNR w KQkq - 0 4","hint":"Your d-pawn can gain time on a knight.","why":"...d4 chases the c3 knight, while the other knight is stuck on the edge."},
  {"fen":"r1bqkb1r/ppp2ppp/1nn5/4N3/8/2N3P1/PP1PPPBP/R1BQK2R b KQkq - 0 7","ask":"White played Nxe5. What is the strongest reply?","best":["c6e5"],"before":"r1bqkb1r/ppp2ppp/1nn5/4p3/8/2N2NP1/PP1PPPBP/R1BQK2R w KQkq - 4 7","hint":"White's knight took a defended pawn.","why":"...Nxe5 wins a knight for a pawn. If d4, the knight just hops to c4."},
  {"fen":"r2qkb1r/pp1n1ppp/2p2n2/3pN3/6b1/3P2P1/PPPNPPBP/R1BQ1RK1 b kq - 0 7","ask":"White played Nxe5. What is the strongest reply?","best":["d7e5"],"before":"r2qkb1r/pp1n1ppp/2p2n2/3pp3/6b1/3P1NP1/PPPNPPBP/R1BQ1RK1 w kq - 0 7","hint":"White's knight took a defended pawn.","why":"...Nxe5 wins a knight for a pawn, and your g4 bishop stays active."},
  {"fen":"r2qkb1r/pp1n1ppp/2p2n2/4p3/3Pp1b1/5NP1/PPPN1PBP/R1BQ1RK1 b kq - 0 8","ask":"White played d4. What is the strongest reply?","best":["e4f3"],"before":"r2qkb1r/pp1n1ppp/2p2n2/4p3/4p1b1/3P1NP1/PPPN1PBP/R1BQ1RK1 w kq - 0 8","hint":"Your e4 pawn is touching something.","why":"...exf3 wins the knight: your pawn was attacking it and White looked elsewhere."},
  {"fen":"r1bqk1nr/ppp2ppp/2nb4/1B1pB3/8/1P2P3/P1PP1PPP/RN1QK1NR b KQkq - 0 5","ask":"White played Bxe5. What is the strongest reply?","best":["d6e5"],"before":"r1bqk1nr/ppp2ppp/2nb4/1B1pp3/8/1P2P3/PBPP1PPP/RN1QK1NR w KQkq - 2 5","hint":"White's bishop took a defended pawn.","why":"...Bxe5 wins a bishop for a pawn. After d4, drop back with ...Bf6."}
 ],
 targets:[
  {"fen":"rnbqkb1r/pppp1ppp/5n2/4p3/2P5/2N3P1/PP1PPP1P/R1BQKBNR b KQkq - 0 3","ask":"English: 1...e5: where does your pawn go now? Tap the square.","squares":["d5"],"why":"d5. Free your game before the bishop arrives."},
  {"fen":"rnbqkb1r/ppp1pppp/5n2/3p4/8/5NP1/PPPPPPBP/RNBQK2R b KQkq - 2 3","ask":"Reti: 1.Nf3: where does your pawn go now? Tap the square.","squares":["c6"],"why":"c6. Blunts the long diagonal."},
  {"fen":"r1bq1rk1/pp2bppp/2n1pn2/2pp4/2P5/1P2PNP1/PB1P1PBP/RN1Q1RK1 b - - 0 8","ask":"Reti with c4: where does your pawn go now? Tap the square.","squares":["b6"],"why":"b6. The bishop will oppose White's on the long diagonal."},
  {"fen":"r2qkb1r/pp1npppp/2p2n2/3p4/6b1/3P1NP1/PPPNPPBP/R1BQ1RK1 b kq - 2 6","ask":"Reti: 1.Nf3: where does your pawn go now? Tap the square.","squares":["e5"],"why":"e5. A full centre with easy play."},
  {"fen":"rnbq1rk1/ppp1bppp/4pn2/3p4/2P5/1P3NP1/P2PPPBP/RNBQ1RK1 b - - 0 6","ask":"Reti with c4: where does your pawn go now? Tap the square.","squares":["c5"],"why":"c5. Take space."}
 ]
},
pirc:{
 units:[
  {"title":"Classical: first moves","goal":"play the opening moves of the line \"Classical\"","line":"Classical","plies":[1,8]},
  {"title":"Classical: the setup","goal":"carry on to the end of the line \"Classical\"","line":"Classical","plies":[9,16]},
  {"title":"Austrian Attack: first moves","goal":"play the opening moves of the line \"Austrian Attack\"","line":"Austrian Attack","plies":[1,8]},
  {"title":"Austrian Attack: the setup","goal":"carry on to the end of the line \"Austrian Attack\"","line":"Austrian Attack","plies":[9,26]},
  {"title":"150 Attack: first moves","goal":"play the opening moves of the line \"150 Attack\"","line":"150 Attack","plies":[1,8]},
  {"title":"150 Attack: the setup","goal":"carry on to the end of the line \"150 Attack\"","line":"150 Attack","plies":[9,16]}
 ],
 quizzes:[
  {"fen":"rnbqkb1r/ppp1pp1p/3p1np1/8/3PP3/2N1B3/PPP2PPP/R2QKBNR b KQkq - 1 4","ask":"White played Be3. What useful move prepares queenside play?","options":["c6","Nfd7","d5"],"answer":0,"why":"c6 readies ...b5. d5 lets e5 chase your knight with a big centre."},
  {"fen":"rnbqk2r/ppp1ppbp/3p1np1/8/3PP3/2N2N2/PPP1BPPP/R1BQK2R b KQkq - 3 5","ask":"White has played Be2. What now?","options":["e5","g5","O-O"],"answer":2,"why":"Castle first. e5 too soon lets dxe5 dxe5 Qxd8+ and your king cannot castle."},
  {"fen":"rnbqk2r/ppp1ppbp/3p1np1/8/3PPP2/2N2N2/PPP3PP/R1BQKB1R b KQkq - 2 5","ask":"White has grabbed space with f4. How do you hit back?","options":["Ng4","c5","d5"],"answer":1,"why":"c5 attacks d4 at once. d5 lets e5 lock you in."},
  {"fen":"rnbqkb1r/pp2pp1p/2pp1np1/8/3PP3/2N1B3/PPPQ1PPP/R3KBNR b KQkq - 1 5","ask":"White played Qd2, planning Bh6. What is your counterplay?","options":["b5","Na6","h5"],"answer":0,"why":"b5 starts play on the queenside. Na6 simply allows Bxa6."},
  {"fen":"rn1q3r/pp1kpPbp/3p2p1/1Np5/3P1Pn1/5N2/PPP3PP/R1BQK2R b KQ - 0 10","ask":"White has taken your b5 bishop with the knight. What now?","options":["Nh6","Qa5+","Nc6"],"answer":1,"why":"Qa5+ checks and hits the b5 knight, so White must block on c3. Nc6 lets White take over."}
 ],
 punish:[
  {"fen":"rnbqkb1r/p3pp1p/2pp1np1/1B6/3PP3/2N1B3/PPPQ1PPP/R3K1NR b KQkq - 0 6","ask":"White played Bxb5. What is the strongest reply?","best":["c6b5"],"before":"rnbqkb1r/p3pp1p/2pp1np1/1p6/3PP3/2N1B3/PPPQ1PPP/R3KBNR w KQkq - 0 6","hint":"White has given something away.","why":"...cxb5 wins the bishop. If e5, ...b4 hits the knight first."},
  {"fen":"rn1qk2r/pp2ppbp/3pP1p1/1bP5/5Pn1/2N2N2/PPP3PP/R1BQK2R b KQkq - 0 9","ask":"White played dxc5. What is the strongest reply?","best":["b5c4"],"before":"rn1qk2r/pp2ppbp/3pP1p1/1bp5/3P1Pn1/2N2N2/PPP3PP/R1BQK2R w KQkq - 0 9","hint":"How do you keep what you have just won?","why":"...Bc4! White did not take back, so save your bishop and stay material up."},
  {"fen":"rnbqkb1r/ppp1pppp/3p1n2/8/3PP3/N7/PPP2PPP/R1BQKBNR b KQkq - 2 3","ask":"White played Na3. What is the strongest reply?","best":["f6e4"],"before":"rnbqkb1r/ppp1pppp/3p1n2/8/3PP3/8/PPP2PPP/RNBQKBNR w KQkq - 1 3","hint":"Is White's centre pawn guarded?","why":"...Nxe4 wins a pawn. The a3 knight left it undefended."},
  {"fen":"rn1qk2r/pp1bppbp/3p1np1/1Bp5/3PPP2/2N2N2/PPPB2PP/R2QK2R b KQkq - 3 7","ask":"White played Bd2. What is the strongest reply?","best":["d7b5"],"before":"rn1qk2r/pp1bppbp/3p1np1/1Bp5/3PPP2/2N2N2/PPP3PP/R1BQK2R w KQkq - 2 7","hint":"Trade first, then look for a double attack.","why":"...Bxb5 Nxb5 Qb6 hits the knight and b2 at once."},
  {"fen":"rn1qk2r/pp1bppbp/3p2p1/1Bp1PP2/3P2n1/2N2N2/PPP3PP/R1BQK2R b KQkq - 0 8","ask":"White played f5. What is the strongest reply?","best":["d7b5"],"before":"rn1qk2r/pp1bppbp/3p2p1/1Bp1P3/3P1Pn1/2N2N2/PPP3PP/R1BQK2R w KQkq - 1 8","hint":"Take what is offered before anything else.","why":"...Bxb5 takes the bishop. After Nxb5, ...Qa5+ keeps you on top."}
 ],
 targets:[
  {"fen":"r1bq1rk1/pp1nppbp/2pp1np1/8/P2PP3/2N2N1P/1PP1BPP1/R1BQ1RK1 b - - 0 8","ask":"Classical: where does your pawn go now? Tap the square.","squares":["e5"],"why":"e5. The break. Black now has a full share of the centre."},
  {"fen":"r1bqkb1r/p2n1p1p/2pp1np1/1p2p3/3PP3/2NBBN2/PPPQ1PPP/R4RK1 b kq - 1 8","ask":"150 Attack: where does your bishop go now? Tap the square.","squares":["g7"],"why":"Bg7. Develop and keep the king flexible until you see White's plan."},
  {"fen":"rnbq1rk1/ppp1ppbp/3p1np1/8/3PP3/2N2N2/PPP1BPPP/R1BQ1RK1 b - - 5 6","ask":"Classical: where does your pawn go now? Tap the square.","squares":["c6"],"why":"c6. Controls b5 and d5."},
  {"fen":"rn1qk2r/pp2pPbp/3p2p1/1bp5/3P1Pn1/2N2N2/PPP3PP/R1BQK2R b KQkq - 0 9","ask":"Austrian Attack: where does your king go now? Tap the square.","squares":["d7"],"why":"Kd7. Calm. The f7 pawn can be picked up later."},
  {"fen":"rnbqkb1r/ppp1pp1p/3p1np1/8/3PP3/2N1B3/PPP2PPP/R2QKBNR b KQkq - 1 4","ask":"150 Attack: where does your pawn go now? Tap the square.","squares":["c6"],"why":"c6. A useful wait that prepares ...b5."}
 ]
},
modern:{
 units:[
  {"title":"Against Nc3 and Be3: first moves","goal":"play the opening moves of the line \"Against Nc3 and Be3\"","line":"Against Nc3 and Be3","plies":[1,8]},
  {"title":"Against Nc3 and Be3: the setup","goal":"carry on to the end of the line \"Against Nc3 and Be3\"","line":"Against Nc3 and Be3","plies":[9,14]},
  {"title":"Three pawns centre: first moves","goal":"play the opening moves of the line \"Three pawns centre\"","line":"Three pawns centre","plies":[1,8]},
  {"title":"Three pawns centre: the setup","goal":"carry on to the end of the line \"Three pawns centre\"","line":"Three pawns centre","plies":[9,16]}
 ],
 quizzes:[
  {"fen":"rnbqkbnr/pppppppp/8/8/4P3/8/PPPP1PPP/RNBQKBNR b KQkq - 0 1","ask":"You play g6. Why ...g6?","options":["To start an attack on the e4 pawn","To put the bishop on g7, aiming at d4","To get ready to castle long"],"answer":1,"why":"The fianchetto bishop pressures the centre."},
  {"fen":"rnbqk1nr/ppp1ppbp/3p2p1/8/3PP3/2N1B3/PPP2PPP/R2QKBNR b KQkq - 1 4","ask":"White played Be3. What is your next move?","options":["Bh6","a6","b5"],"answer":1,"why":"a6 prepares ...b5. Playing b5 at once just gives a pawn to Bxb5+."},
  {"fen":"rnbq1rk1/pp2ppbp/5np1/2p5/4P3/2PB1N1P/PP3PP1/RNBQ1RK1 b - - 0 8","ask":"White played h3. How do you develop?","options":["Bxh3","e5","Nc6"],"answer":2,"why":"Nc6 develops and keeps it level. Bxh3 gives a bishop for one pawn."},
  {"fen":"rnbqk1nr/1pp1ppbp/p2p2p1/8/3PP3/2N1B3/PPPQ1PPP/R3KBNR b KQkq - 1 5","ask":"White played Qd2. How do you develop your queen's knight?","options":["e5","Nd7","c5"],"answer":1,"why":"Nd7 keeps the g7 bishop's diagonal open. c5 drops a pawn and swaps queens."}
 ],
 punish:[
  {"fen":"r1bqk1nr/1ppnppbp/B2p2p1/8/3PP3/2N1B3/PPPQ1PPP/R3K1NR b KQkq - 0 6","ask":"White played Bxa6. What is the strongest reply?","best":["a8a6"],"before":"r1bqk1nr/1ppnppbp/p2p2p1/8/3PP3/2N1B3/PPPQ1PPP/R3KBNR w KQkq - 2 6","hint":"White gave a piece for a pawn.","why":"...Rxa6 wins a bishop for a pawn and brings your rook into play."},
  {"fen":"r1bqk1nr/2pnppbp/p2p2p1/1B6/3PP3/2N1BN2/PPPQ1PPP/R3K2R b KQkq - 0 7","ask":"White played Bxb5. What is the strongest reply?","best":["a6b5"],"before":"r1bqk1nr/2pnppbp/p2p2p1/1p6/3PP3/2N1BN2/PPPQ1PPP/R3KB1R w KQkq - 0 7","hint":"White gave a piece for a pawn.","why":"...axb5 wins a bishop for a pawn. If Nxb5, ...Bb7 presses e4."},
  {"fen":"rnbqk2r/ppp1ppbp/3p1np1/8/2BPP3/2P2N2/PP3PPP/RNBQK2R b KQkq - 3 5","ask":"White played Bc4. What is the strongest reply?","best":["f6e4"],"before":"rnbqk2r/ppp1ppbp/3p1np1/8/3PP3/2P2N2/PP3PPP/RNBQKB1R w KQkq - 2 5","hint":"Is White's centre pawn guarded?","why":"...Nxe4 takes a loose pawn. Nothing was defending e4."},
  {"fen":"rnbq1rk1/pp2ppbp/5np1/2p5/4P3/2PB1N2/PP1N1PPP/R1BQ1RK1 b - - 1 8","ask":"White played Nbd2. What is the strongest reply?","best":["d8d3"],"before":"rnbq1rk1/pp2ppbp/5np1/2p5/4P3/2PB1N2/PP3PPP/RNBQ1RK1 w - - 0 8","hint":"Which White piece lost its defender?","why":"...Qxd3 wins the bishop: Nbd2 cut White's queen off from it."},
  {"fen":"rnbqk1nr/ppppppbp/6p1/8/3PP1Q1/8/PPP2PPP/RNB1KBNR b KQkq - 2 3","ask":"White played Qg4. What is the strongest reply?","best":["d7d5"],"before":"rnbqk1nr/ppppppbp/6p1/8/3PP3/8/PPP2PPP/RNBQKBNR w KQkq - 1 3","hint":"A pawn move can open a line at the queen.","why":"...d5 takes the centre and uncovers your c8 bishop against the queen."}
 ],
 targets:[
  {"fen":"rnbq1rk1/pp2ppbp/5np1/2p5/4P3/2PB1N1P/PP3PP1/RNBQ1RK1 b - - 0 8","ask":"Three pawns centre: where does your knight go now? Tap the square.","squares":["c6"],"why":"Nc6. Level and easy to play."},
  {"fen":"rnbq1rk1/ppp1ppbp/3p1np1/8/3PP3/2PB1N2/PP3PPP/RNBQ1RK1 b - - 5 6","ask":"Three pawns centre: where does your pawn go now? Tap the square.","squares":["c5"],"why":"c5. Now challenge the base."},
  {"fen":"rnbqk1nr/ppp1ppbp/3p2p1/8/3PP3/2N1B3/PPP2PPP/R2QKBNR b KQkq - 1 4","ask":"Against Nc3 and Be3: where does your pawn go now? Tap the square.","squares":["a6"],"why":"a6. Prepares ...b5."},
  {"fen":"rnbqkbnr/pppppp1p/6p1/8/3PP3/8/PPP2PPP/RNBQKBNR b KQkq - 0 2","ask":"Against Nc3 and Be3: where does your bishop go now? Tap the square.","squares":["g7"],"why":"Bg7. The bishop already looks at d4."},
  {"fen":"r1bqk1nr/2pnppbp/p2p2p1/1p6/3PP3/2NBBN2/PPPQ1PPP/R3K2R b KQkq - 1 7","ask":"Against Nc3 and Be3: where does your bishop go now? Tap the square.","squares":["b7"],"why":"Bb7. Both bishops bear on the centre."}
 ]
},
alekhine:{
 units:[
  {"title":"Modern Variation: first moves","goal":"play the opening moves of the line \"Modern Variation\"","line":"Modern Variation","plies":[1,8]},
  {"title":"Modern Variation: the setup","goal":"carry on to the end of the line \"Modern Variation\"","line":"Modern Variation","plies":[9,16]},
  {"title":"Exchange: first moves","goal":"play the opening moves of the line \"Exchange\"","line":"Exchange","plies":[1,8]},
  {"title":"Exchange: the setup","goal":"carry on to the end of the line \"Exchange\"","line":"Exchange","plies":[9,22]}
 ],
 quizzes:[
  {"fen":"rnbqkb1r/ppp1pppp/3p4/3nP3/3P4/5N2/PPP2PPP/RNBQKB1R b KQkq - 1 4","ask":"White played Nf3. How do you reduce White's space?","options":["f6","g5","dxe5"],"answer":2,"why":"dxe5 trades off the front pawn. f6 lets c4 drive your knight back first."},
  {"fen":"rnbqkb1r/ppp1pppp/8/3nN3/3P4/8/PPP2PPP/RNBQKB1R b KQkq - 0 5","ask":"White recaptured on e5 with the knight. How do you support your d5 knight?","options":["Bd7","c5","c6"],"answer":2,"why":"c6 holds d5. Bd7 walks into Nxf7 Kxf7 Qh5+."},
  {"fen":"rnbqkb1r/ppp1pppp/1n1P4/8/2PP4/8/PP3PPP/RNBQKBNR b KQkq - 0 5","ask":"White has taken on d6. How do you take back?","options":["cxd6","Be6","c6"],"answer":0,"why":"cxd6 keeps an extra centre pawn. c6 lets dxe7 and leaves you a pawn down."},
  {"fen":"rnbq1rk1/pp2ppbp/1n1p2p1/8/2PP4/1PN1B3/P4PPP/2RQKBNR b K - 0 9","ask":"White played b3. How do you strike at the centre?","options":["f6","e5","g5"],"answer":1,"why":"e5 hits d4 and frees your pieces. f6 allows d5 and you get squeezed."}
 ],
 punish:[
  {"fen":"rnbqkb1r/ppp1pppp/8/1B1np3/3P4/5N2/PPP2PPP/RNBQK2R b KQkq - 1 5","ask":"White played Bb5. What is the strongest reply?","best":["c7c6"],"before":"rnbqkb1r/ppp1pppp/8/3np3/3P4/5N2/PPP2PPP/RNBQKB1R w KQkq - 0 5","hint":"Meet the check in a way that attacks something.","why":"...c6 blocks and hits the bishop. Next ...exd4 keeps the extra pawn."},
  {"fen":"rnbqkb1r/ppp1pppp/1n1p4/4P3/2PP4/7N/PP3PPP/RNBQKB1R b KQkq - 2 5","ask":"White played Nh3. What is the strongest reply?","best":["d6e5"],"before":"rnbqkb1r/ppp1pppp/1n1p4/4P3/2PP4/8/PP3PPP/RNBQKBNR w KQkq - 1 5","hint":"The h3 knight is not helping the centre.","why":"...dxe5 wins a pawn, and ...Bxh3 can wreck White's kingside later."},
  {"fen":"rnbqkb1r/pp2pppp/2p5/3nN1B1/3P4/8/PPP2PPP/RN1QKB1R b KQkq - 1 6","ask":"White played Bg5. What is the strongest reply?","best":["f7f6"],"before":"rnbqkb1r/pp2pppp/2p5/3nN3/3P4/8/PPP2PPP/RNBQKB1R w KQkq - 0 6","hint":"One pawn move can attack two pieces.","why":"...f6 forks the bishop on g5 and the knight on e5."},
  {"fen":"r2qkb1r/pp1npppp/2p5/3nNb2/3P4/4B3/PPP1BPPP/RN1Q1RK1 b kq - 5 8","ask":"White played Be3. What is the strongest reply?","best":["d7e5"],"before":"r2qkb1r/pp1npppp/2p5/3nNb2/3P4/8/PPP1BPPP/RNBQ1RK1 w kq - 4 8","hint":"Trade knights in a way that damages White's pawns.","why":"...Nxe5 dxe5 Nxe3 fxe3 leaves White with weak doubled e-pawns to attack."},
  {"fen":"rnbq1rk1/pp2ppbp/1n1p2p1/8/2PP4/2N1B3/PP2NPPP/2RQKB1R b K - 5 9","ask":"White played Nge2. What is the strongest reply?","best":["b6c4"],"before":"rnbq1rk1/pp2ppbp/1n1p2p1/8/2PP4/2N1B3/PP3PPP/2RQKBNR w K - 4 9","hint":"Which White pawn lost its defender?","why":"...Nxc4 wins a pawn. Nge2 blocked the f1 bishop, so c4 was left alone."}
 ],
 targets:[
  {"fen":"rnbqkb1r/pppppppp/8/3nP3/3P4/8/PPP2PPP/RNBQKBNR b KQkq - 0 3","ask":"Modern Variation: where does your pawn go now? Tap the square.","squares":["d6"],"why":"d6. Challenge the front pawn at once."},
  {"fen":"rnbQ1rk1/pp3pbp/1n4p1/4p3/2P5/1PN1B3/P4PPP/2R1KBNR b K - 0 11","ask":"Exchange: where does your rook go now? Tap the square.","squares":["d8"],"why":"Rxd8. Level. The g7 bishop will be strong."},
  {"fen":"rnbqkb1r/ppp1pppp/3p4/3nP3/3P4/5N2/PPP2PPP/RNBQKB1R b KQkq - 1 4","ask":"Modern Variation: where does your pawn go now? Tap the square.","squares":["e5"],"why":"dxe5. Trading removes White's space."},
  {"fen":"rnbq1rk1/pp2ppbp/1n1p2p1/8/2PP4/1PN1B3/P4PPP/2RQKBNR b K - 0 9","ask":"Exchange: where does your pawn go now? Tap the square.","squares":["e5"],"why":"e5. Hits d4 and opens up your pieces."},
  {"fen":"rnbqkb1r/pppppppp/5n2/4P3/8/8/PPPP1PPP/RNBQKBNR b KQkq - 0 2","ask":"Modern Variation: where does your knight go now? Tap the square.","squares":["d5"],"why":"Nd5. The knight stands in the centre for now."}
 ]
},
philidor:{
 units:[
  {"title":"Hanham setup: first moves","goal":"play the opening moves of the line \"Hanham setup\"","line":"Hanham setup","plies":[1,8]},
  {"title":"Hanham setup: the setup","goal":"carry on to the end of the line \"Hanham setup\"","line":"Hanham setup","plies":[9,16]},
  {"title":"Exchange on e5: first moves","goal":"play the opening moves of the line \"Exchange on e5\"","line":"Exchange on e5","plies":[1,8]},
  {"title":"Exchange on e5: the setup","goal":"carry on to the end of the line \"Exchange on e5\"","line":"Exchange on e5","plies":[9,16]},
  {"title":"Exchange on d4: first moves","goal":"play the opening moves of the line \"Exchange on d4\"","line":"Exchange on d4","plies":[1,8]},
  {"title":"Exchange on d4: the setup","goal":"carry on to the end of the line \"Exchange on d4\"","line":"Exchange on d4","plies":[9,18]}
 ],
 quizzes:[
  {"fen":"rnbqkb1r/ppp2ppp/3p1n2/4p3/3PP3/2N2N2/PPP2PPP/R1BQKB1R b KQkq - 1 4","ask":"White has played Nf3. How do you support e5?","options":["d5","Nxe4","Nbd7"],"answer":2,"why":"Nbd7 holds e5 calmly. Nxe4 gives up a knight after Nxe4 d5 Nc3."},
  {"fen":"r1bqkb1r/pppn1ppp/3p1n2/4p3/2BPP3/2N2N2/PPP2PPP/R1BQK2R b KQkq - 3 5","ask":"White played Bc4. What is your developing move?","options":["Be7","d5","c5"],"answer":0,"why":"Be7 just develops. c5 opens lines and Ng5 will aim at f7."},
  {"fen":"rnbqrbk1/ppp2ppp/3p1n2/8/3NPP2/2N2B2/PPP3PP/R1BQ1RK1 b - - 2 9","ask":"White put the bishop on f3. How do you kick the d4 knight?","options":["Bd7","b5","c5"],"answer":2,"why":"c5 chases it. Bd7 is slow and e5 breaks through."},
  {"fen":"rnbk1b1r/ppp2ppp/5n2/4p3/2B1P3/2N5/PPP2PPP/R1B1K1NR b KQ - 1 6","ask":"White developed Bc4, eyeing f7. What now?","options":["Bd6","Be6","Nbd7"],"answer":1,"why":"Be6 trades the active bishop. Nbd7 lets Bxf7 take a pawn."},
  {"fen":"rnbqkbnr/ppp2ppp/3p4/4p3/3PP3/5N2/PPP2PPP/RNBQKB1R b KQkq - 0 3","ask":"White played d4. How do you free your position?","options":["Be6","h6","exd4"],"answer":2,"why":"exd4 opens lines for your pieces. Be6 allows dxe5 and you lose a pawn."}
 ],
 punish:[
  {"fen":"rnbqkb1r/ppp1pppp/3p1n2/6B1/3PP3/8/PPP2PPP/RN1QKBNR b KQkq - 2 3","ask":"White played Bg5. What is the strongest reply?","best":["f6e4"],"before":"rnbqkb1r/ppp1pppp/3p1n2/8/3PP3/8/PPP2PPP/RNBQKBNR w KQkq - 1 3","hint":"The bishop left the e4 pawn behind.","why":"...Nxe4 wins a pawn and hits the g5 bishop."},
  {"fen":"rnbqkb1r/ppp2ppp/5n2/4p3/4PB2/2N5/PPP2PPP/R2QKBNR b KQkq - 1 5","ask":"White played Bf4. What is the strongest reply?","best":["e5f4"],"before":"rnbqkb1r/ppp2ppp/5n2/4p3/4P3/2N5/PPP2PPP/R1BQKBNR w KQkq - 0 5","hint":"White's bishop is in reach of a pawn.","why":"...exf4! After Qxd8+ Kxd8, you are a bishop up, and ...Bd7 answers O-O-O+."},
  {"fen":"rn1k1b1r/ppp2ppp/4bn2/4p3/2B1P3/2N2N2/PPP2PPP/R1B1K2R b KQ - 3 7","ask":"White played Nf3. What is the strongest reply?","best":["e6c4"],"before":"rn1k1b1r/ppp2ppp/4bn2/4p3/2B1P3/2N5/PPP2PPP/R1B1K1NR w KQ - 2 7","hint":"White did not defend or trade something.","why":"...Bxc4 wins the bishop. If Nxe5, ...Be6 comes back and you stay ahead."},
  {"fen":"rnbqkbnr/ppp2ppp/3p4/8/2PpP3/5N2/PP3PPP/RNBQKB1R b KQkq c3 0 4","ask":"White played c4. What is the strongest reply?","best":["c7c5"],"before":"rnbqkbnr/ppp2ppp/3p4/8/3pP3/5N2/PPP2PPP/RNBQKB1R w KQkq - 0 4","hint":"Protect your advanced pawn with tempo.","why":"...c5 hits the knight and props up d4, so you keep the extra pawn."},
  {"fen":"r1bqkb1r/pppn1ppp/3p1n2/4N3/3PP3/2N5/PPP2PPP/R1BQKB1R b KQkq - 0 5","ask":"White played Nxe5. What is the strongest reply?","best":["d6e5"],"before":"r1bqkb1r/pppn1ppp/3p1n2/4p3/3PP3/2N2N2/PPP2PPP/R1BQKB1R w KQkq - 2 5","hint":"White's knight took a defended pawn.","why":"...dxe5 wins the knight. If dxe5, ...Nxe5 and you are a piece up."}
 ],
 targets:[
  {"fen":"rnbqkb1r/ppp1pppp/3p1n2/8/3PP3/2N5/PPP2PPP/R1BQKBNR b KQkq - 2 3","ask":"Hanham setup: where does your pawn go now? Tap the square.","squares":["e5"],"why":"e5. This move order reaches the Philidor safely."},
  {"fen":"r1bq1rk1/pp1nbppp/2pp1n2/4p3/P1BPP3/2N2N2/1PP2PPP/R1BQR1K1 b - - 0 8","ask":"Hanham setup: where does your pawn go now? Tap the square.","squares":["b6"],"why":"b6. Prepares ...a6 and ...Bb7."},
  {"fen":"rnbqkbnr/ppp2ppp/3p4/4p3/3PP3/5N2/PPP2PPP/RNBQKB1R b KQkq - 0 3","ask":"Exchange on d4: where does your pawn go now? Tap the square.","squares":["d4"],"why":"exd4. Give up the centre to free your pieces."},
  {"fen":"rnbk1b1r/ppp2ppp/5n2/4p3/2B1P3/2N5/PPP2PPP/R1B1K1NR b KQ - 1 6","ask":"Exchange on e5: where does your bishop go now? Tap the square.","squares":["e6"],"why":"Be6. Trade the active bishop."},
  {"fen":"rnbqkb1r/ppp2ppp/3p1n2/4p3/3PP3/2N2N2/PPP2PPP/R1BQKB1R b KQkq - 1 4","ask":"Hanham setup: where does your knight go now? Tap the square.","squares":["d7"],"why":"Nbd7. Supports e5."}
 ]
},
petroff:{
 units:[
  {"title":"Classical: first moves","goal":"play the opening moves of the line \"Classical\"","line":"Classical","plies":[1,8]},
  {"title":"Classical: the setup","goal":"carry on to the end of the line \"Classical\"","line":"Classical","plies":[9,18]},
  {"title":"5.Nc3: first moves","goal":"play the opening moves of the line \"5.Nc3\"","line":"5.Nc3","plies":[1,8]},
  {"title":"5.Nc3: the setup","goal":"carry on to the end of the line \"5.Nc3\"","line":"5.Nc3","plies":[9,18]},
  {"title":"3.d4: first moves","goal":"play the opening moves of the line \"3.d4\"","line":"3.d4","plies":[1,8]},
  {"title":"3.d4: the setup","goal":"carry on to the end of the line \"3.d4\"","line":"3.d4","plies":[9,16]}
 ],
 quizzes:[
  {"fen":"rnbqkb1r/pppp1ppp/8/4p3/3Pn3/3B1N2/PPP2PPP/RNBQK2R b KQkq - 1 4","ask":"White developed Bd3, attacking your knight. How do you hold it?","options":["d5","d6","Nf6"],"answer":0,"why":"d5 supports the knight. Nf6 retreats and lets dxe5 take space."},
  {"fen":"r1bqk2r/ppp1bppp/2n5/3p4/2PPn3/3B1N2/PP3PPP/RNBQ1RK1 b kq - 0 8","ask":"White played c4. What is your active reply?","options":["Nd6","f5","Nb4"],"answer":2,"why":"Nb4 hits the d3 bishop. f5 just weakens d5 after cxd5."},
  {"fen":"r2qk2r/pppb1ppp/3b4/3p4/2PPn3/3B4/PP3PPP/RNBQ1RK1 b kq - 0 8","ask":"White played c4, hitting d5. How do you hold it?","options":["Bc6","c6","f5"],"answer":1,"why":"c6 keeps d5 solid. Bc6 allows cxd5 and Bxe4."},
  {"fen":"rnbqkbnr/pppp1ppp/8/4p3/4P3/5N2/PPPP1PPP/RNBQKB1R b KQkq - 1 2","ask":"White attacks e5 with Nf3. What now?","options":["Be7","Nf6","Bc5"],"answer":1,"why":"Nf6 counterattacks e4. Be7 is passive and Nxe5 wins a pawn."},
  {"fen":"rnbqkb1r/ppp2ppp/3p4/8/8/2P2N2/PPP2PPP/R1BQKB1R b KQkq - 0 6","ask":"White recaptured on c3 and the e-file is open. How do you get safe?","options":["g6","f6","Be7"],"answer":2,"why":"Be7 blocks the e-file in good time. g6 allows Bb5+ and Qd4."}
 ],
 punish:[
  {"fen":"rnbqkb1r/ppp2ppp/3p1n2/4N3/2B1P3/8/PPPP1PPP/RNBQK2R b KQkq - 1 4","ask":"White played Bc4. What is the strongest reply?","best":["d6e5"],"before":"rnbqkb1r/ppp2ppp/3p1n2/4N3/4P3/8/PPPP1PPP/RNBQKB1R w KQkq - 0 4","hint":"Your d-pawn is still attacking something.","why":"...dxe5 wins the knight. You asked it to move and White did not."},
  {"fen":"rnbqkb1r/pppp1ppp/8/4p3/3Pn3/5N2/PPPB1PPP/RN1QKB1R b KQkq - 1 4","ask":"White played Bd2. What is the strongest reply?","best":["e5d4"],"before":"rnbqkb1r/pppp1ppp/8/4p3/3Pn3/5N2/PPP2PPP/RNBQKB1R w KQkq - 0 4","hint":"There is another pawn to take.","why":"...exd4 takes a second pawn while your e4 knight holds firm."},
  {"fen":"r2qkb1r/pppb1ppp/8/3p4/3Pn3/N2B4/PPP2PPP/R1BQK2R b KQkq - 1 7","ask":"White played Na3. What is the strongest reply?","best":["f8b4"],"before":"r2qkb1r/pppb1ppp/8/3p4/3Pn3/3B4/PPP2PPP/RNBQK2R w KQkq - 0 7","hint":"A check can take away White's castling.","why":"...Bb4+! If c3, ...Nxc3 hits the queen. So White plays Kf1 and can no longer castle."},
  {"fen":"r1bqk2r/ppp1bppp/8/3p4/1nPPn3/3B1N2/PP1N1PPP/R1BQ1RK1 b kq - 2 9","ask":"White played Nbd2. What is the strongest reply?","best":["b4d3"],"before":"r1bqk2r/ppp1bppp/8/3p4/1nPPn3/3B1N2/PP3PPP/RNBQ1RK1 w kq - 1 9","hint":"What did White's knight move cut off?","why":"...Nxd3 wins the bishop: Nbd2 blocked White's queen from guarding it."},
  {"fen":"rnbqkb1r/ppp2ppp/3p4/8/2B5/2n2N2/PPPP1PPP/R1BQK2R b KQkq - 1 6","ask":"White played Bc4. What is the strongest reply?","best":["c3d1"],"before":"rnbqkb1r/ppp2ppp/3p4/8/8/2n2N2/PPPP1PPP/R1BQKB1R w KQkq - 0 6","hint":"Look at what your c3 knight touches.","why":"...Nxd1 simply takes the queen. Your c3 knight was attacking it."}
 ],
 targets:[
  {"fen":"rnbqkb1r/pppp1ppp/5n2/4N3/4P3/8/PPPP1PPP/RNBQKB1R b KQkq - 0 3","ask":"Classical: where does your pawn go now? Tap the square.","squares":["d6"],"why":"d6. Essential. Taking on e4 at once runs into Qe2."},
  {"fen":"r1bqk2r/ppp1bppp/2n5/3p4/2PPn3/3B1N2/PP3PPP/RNBQ1RK1 b kq - 0 8","ask":"Classical: where does your knight go now? Tap the square.","squares":["b4"],"why":"Nb4. Hits the bishop."},
  {"fen":"rnbqkb1r/pppp1ppp/5n2/4p3/3PP3/5N2/PPP2PPP/RNBQKB1R b KQkq - 0 3","ask":"3.d4: where does your knight go now? Tap the square.","squares":["e4"],"why":"Nxe4. Takes a pawn and keeps the knight central."},
  {"fen":"r2qk2r/pppb1ppp/3b4/3p4/2PPn3/3B4/PP3PPP/RNBQ1RK1 b kq - 0 8","ask":"3.d4: where does your pawn go now? Tap the square.","squares":["c6"],"why":"c6. Holds d5."},
  {"fen":"rnbqkb1r/ppp2ppp/3p4/8/8/2P2N2/PPP2PPP/R1BQKB1R b KQkq - 0 6","ask":"5.Nc3: where does your bishop go now? Tap the square.","squares":["e7"],"why":"Be7. Block the e-file before White uses it."}
 ]
},
accdragon:{
 units:[
  {"title":"Main line: first moves","goal":"play the opening moves of the line \"Main line\"","line":"Main line","plies":[1,8]},
  {"title":"Main line: the setup","goal":"carry on to the end of the line \"Main line\"","line":"Main line","plies":[9,22]},
  {"title":"Maroczy Bind: first moves","goal":"play the opening moves of the line \"Maroczy Bind\"","line":"Maroczy Bind","plies":[1,8]},
  {"title":"Maroczy Bind: the setup","goal":"carry on to the end of the line \"Maroczy Bind\"","line":"Maroczy Bind","plies":[9,22]}
 ],
 quizzes:[
  {"fen":"r1bqkbnr/pp1ppppp/2n5/8/3NP3/8/PPP2PPP/RNBQKB1R b KQkq - 0 4","ask":"You play g6. Why ...g6 before ...d6?","options":["You may later play ...d5 in one move","It wins the d4 knight","Because ...d6 would lose a pawn"],"answer":0,"why":"Saving a tempo makes ...d5 possible."},
  {"fen":"r1bqkbnr/pp1ppp1p/2n3p1/8/3NP3/8/PPP2PPP/RNBQKB1R w KQkq - 0 5","ask":"Your opponent plays c4. What is c4 aiming to stop?","options":["...Nf6","Black castling","...d5"],"answer":2,"why":"c4 and e4 both watch d5."},
  {"fen":"r2q1rk1/pp1bppbp/3p1np1/8/3BP3/1BN2P2/PPPQ2PP/R3K2R b KQ - 0 11","ask":"White has recaptured on d4 with the bishop. How do you get queenside play?","options":["b5","Be8","h6"],"answer":0,"why":"b5 gains space and attacks. h6 gives White a target for g4."},
  {"fen":"r1bq1rk1/pp2ppbp/2np1np1/8/2PNP3/2N1B3/PP2BPPP/R2Q1RK1 b - - 1 9","ask":"White has castled. How do you prepare to fight back?","options":["Ng4","Bd7","d5"],"answer":1,"why":"Bd7 readies a trade on d4 and ...Bc6. Ng4 just loses material to Bxg4."}
 ],
 punish:[
  {"fen":"r1bqkbnr/pp1ppppp/2n5/6B1/3pP3/5N2/PPP2PPP/RN1QKB1R b KQkq - 1 4","ask":"White played Bg5. What is the strongest reply?","best":["h7h6"],"before":"r1bqkbnr/pp1ppppp/2n5/8/3pP3/5N2/PPP2PPP/RNBQKB1R w KQkq - 0 4","hint":"Ask the bishop a question first.","why":"...h6 Bh4 g5 drives the bishop back while you keep the extra pawn on d4."},
  {"fen":"r1bqkbnr/pp1ppp1p/2n3p1/8/3NP3/8/PPPB1PPP/RN1QKB1R b KQkq - 1 5","ask":"White played Bd2. What is the strongest reply?","best":["c6d4"],"before":"r1bqkbnr/pp1ppp1p/2n3p1/8/3NP3/8/PPP2PPP/RNBQKB1R w KQkq - 0 5","hint":"White's knight has lost its protection.","why":"...Nxd4 wins a knight. If Bc3, ...e5 holds your piece on d4."},
  {"fen":"r1bqk1nr/pp1pppbp/2n3p1/8/3NP3/2N5/PPPB1PPP/R2QKB1R b KQkq - 3 6","ask":"White played Bd2. What is the strongest reply?","best":["g7d4"],"before":"r1bqk1nr/pp1pppbp/2n3p1/8/3NP3/2N5/PPP2PPP/R1BQKB1R w KQkq - 2 6","hint":"What did the bishop move cut off?","why":"...Bxd4 wins the knight: Bd2 blocked White's queen from d4."},
  {"fen":"r1bqk1nr/pp1pppbp/2n3p1/8/2PNP3/2N5/PP3PPP/R1BQKB1R b KQkq - 2 6","ask":"White played Nc3. What is the strongest reply?","best":["g7d4"],"before":"r1bqk1nr/pp1pppbp/2n3p1/8/2PNP3/8/PP3PPP/RNBQKB1R w KQkq - 1 6","hint":"Count your attackers on d4.","why":"...Bxd4! If Qxd4, ...Nxd4 wins the queen, as your knight also covers d4."},
  {"fen":"r1bqk2r/pp1pppbp/2n2np1/8/2PNP3/N3B3/PP3PPP/R2QKB1R b KQkq - 4 7","ask":"White played Na3. What is the strongest reply?","best":["f6e4"],"before":"r1bqk2r/pp1pppbp/2n2np1/8/2PNP3/4B3/PP3PPP/RN1QKB1R w KQkq - 3 7","hint":"Is White's centre pawn guarded?","why":"...Nxe4 wins a pawn. Na3 left e4 without a defender."}
 ],
 targets:[
  {"fen":"r1bq1rk1/pp1pppbp/2n2np1/8/3NP3/1BN1B3/PPP2PPP/R2QK2R b KQ - 7 8","ask":"Main line: where does your pawn go now? Tap the square.","squares":["d6"],"why":"d6. Now ...Ng4 and ...Na5 ideas are in the air."},
  {"fen":"r2q1rk1/pp1bppbp/3p1np1/8/3BP3/1BN2P2/PPPQ2PP/R3K2R b KQ - 0 11","ask":"Main line: where does your pawn go now? Tap the square.","squares":["b5"],"why":"b5. Queenside play."},
  {"fen":"r1bqkbnr/pp1ppppp/2n5/8/3NP3/8/PPP2PPP/RNBQKB1R b KQkq - 0 4","ask":"Main line: where does your pawn go now? Tap the square.","squares":["g6"],"why":"g6. The bishop goes to g7 before ...d6."},
  {"fen":"r1bq1rk1/pp2ppbp/2np1np1/8/2PNP3/2N1B3/PP2BPPP/R2Q1RK1 b - - 1 9","ask":"Maroczy Bind: where does your bishop go now? Tap the square.","squares":["d7"],"why":"Bd7. Prepares to trade on d4 and play ...Bc6."}
 ]
},
sveshnikov:{
 units:[
  {"title":"Main line 9.Bxf6: first moves","goal":"play the opening moves of the line \"Main line 9.Bxf6\"","line":"Main line 9.Bxf6","plies":[1,8]},
  {"title":"Main line 9.Bxf6: the setup","goal":"carry on to the end of the line \"Main line 9.Bxf6\"","line":"Main line 9.Bxf6","plies":[9,20]},
  {"title":"Positional 9.Nd5: first moves","goal":"play the opening moves of the line \"Positional 9.Nd5\"","line":"Positional 9.Nd5","plies":[1,8]},
  {"title":"Positional 9.Nd5: the setup","goal":"carry on to the end of the line \"Positional 9.Nd5\"","line":"Positional 9.Nd5","plies":[9,28]}
 ],
 quizzes:[
  {"fen":"r1bqkb1r/pp1ppppp/2n2n2/8/3NP3/2N5/PPP2PPP/R1BQKB1R b KQkq - 2 5","ask":"White played Nc3. What is the move that defines this line?","options":["Ng4","d5","e5"],"answer":2,"why":"e5 kicks the knight and takes space. d5 is too soon: Bb5 pins you down."},
  {"fen":"r1bq1rk1/5ppp/p1np1b2/1p1Np3/4P3/2P5/PPN2PPP/R2QKB1R b KQ - 2 12","ask":"White played Nc2. What do you do with your dark bishop?","options":["b4","Bg5","g5"],"answer":1,"why":"Bg5 keeps it active. b4 just hands White a pawn."},
  {"fen":"r1bqkb1r/5ppp/p1np1B2/1p2p3/4P3/N1N5/PPP2PPP/R2QKB1R b KQkq - 0 9","ask":"White has taken on f6. How do you take back?","options":["Qxf6","Be7","gxf6"],"answer":2,"why":"gxf6 lets the f-pawn fight for the centre from f5."},
  {"fen":"r1bqkb1r/5ppp/p1np1n2/1p1Np1B1/4P3/N7/PPP2PPP/R2QKB1R b KQkq - 1 9","ask":"White's knight has jumped to d5. What now?","options":["Be7","Bb7","Nb8"],"answer":0,"why":"Be7 breaks the pin and offers a trade. Bb7 allows Bxf6 gxf6 and weak pawns."}
 ],
 punish:[
  {"fen":"r1bqkb1r/5ppp/p1np1n2/1B2p1B1/4P3/N1N5/PPP2PPP/R2QK2R b KQkq - 0 9","ask":"White played Bxb5. What is the strongest reply?","best":["a6b5"],"before":"r1bqkb1r/5ppp/p1np1n2/1p2p1B1/4P3/N1N5/PPP2PPP/R2QKB1R w KQkq - 0 9","hint":"White gave a bishop for a pawn. Take it.","why":"...axb5 wins the bishop. After Bxf6 gxf6 Naxb5, White has only two pawns for it."},
  {"fen":"r1bqkbnr/pp1ppppp/2n5/8/3pPB2/5N2/PPP2PPP/RN1QKB1R b KQkq - 1 4","ask":"White played Bf4. What is the strongest reply?","best":["e7e5"],"before":"r1bqkbnr/pp1ppppp/2n5/8/3pP3/5N2/PPP2PPP/RNBQKB1R w KQkq - 0 4","hint":"Gain time on the bishop.","why":"...e5 hits the bishop and keeps your extra pawn on d4."},
  {"fen":"r1bqkb1r/pp1ppppp/2n2n2/6B1/3NP3/8/PPP2PPP/RN1QKB1R b KQkq - 2 5","ask":"White played Bg5. What is the strongest reply?","best":["f6e4"],"before":"r1bqkb1r/pp1ppppp/2n2n2/8/3NP3/8/PPP2PPP/RNBQKB1R w KQkq - 1 5","hint":"The bishop move left e4 short of help.","why":"...Nxe4 wins a pawn and hits the g5 bishop."},
  {"fen":"r1bqkb1r/pp1p1ppp/2n2n2/4p1B1/3NP3/2N5/PPP2PPP/R2QKB1R b KQkq - 1 6","ask":"White played Bg5. What is the strongest reply?","best":["e5d4"],"before":"r1bqkb1r/pp1p1ppp/2n2n2/4p3/3NP3/2N5/PPP2PPP/R1BQKB1R w KQkq - 0 6","hint":"Your e-pawn is touching something.","why":"...exd4 wins the knight. Your e5 pawn was already attacking it."},
  {"fen":"r1bqkb1r/pp3ppp/2nQ1n2/1N2p3/4P3/2N5/PPP2PPP/R1B1KB1R b KQkq - 0 7","ask":"White played Qxd6. What is the strongest reply?","best":["f8d6"],"before":"r1bqkb1r/pp3ppp/2np1n2/1N2p3/4P3/2N5/PPP2PPP/R1BQKB1R w KQkq - 0 7","hint":"Which piece of yours covers d6?","why":"...Bxd6 wins the queen. Even after Nxd6+, your queen recaptures and you are far ahead."}
 ],
 targets:[
  {"fen":"r1bqkb1r/5ppp/p1np1B2/1p2p3/4P3/N1N5/PPP2PPP/R2QKB1R b KQkq - 0 9","ask":"Main line 9.Bxf6: where does your pawn go now? Tap the square.","squares":["f6"],"why":"gxf6. Your f-pawn can later go to f5."},
  {"fen":"r1bqkb1r/5ppp/p1np1n2/1p1Np1B1/4P3/N7/PPP2PPP/R2QKB1R b KQkq - 1 9","ask":"Positional 9.Nd5: where does your bishop go now? Tap the square.","squares":["e7"],"why":"Be7. Unpins and offers a trade."},
  {"fen":"r1bqkb1r/pp3ppp/2np1n2/1N2p1B1/4P3/2N5/PPP2PPP/R2QKB1R b KQkq - 1 7","ask":"Main line 9.Bxf6: where does your pawn go now? Tap the square.","squares":["a6"],"why":"a6. Sends the knight back to the rim."},
  {"fen":"r1bq1rk1/5ppp/p1np1b2/1p1Np3/4P3/2P5/PPN2PPP/R2QKB1R b KQ - 2 12","ask":"Positional 9.Nd5: where does your bishop go now? Tap the square.","squares":["g5"],"why":"Bg5. Keeps your dark bishop active."},
  {"fen":"r1bqkb1r/pp1ppppp/2n2n2/8/3NP3/2N5/PPP2PPP/R1BQKB1R b KQkq - 2 5","ask":"Main line 9.Bxf6: where does your pawn go now? Tap the square.","squares":["e5"],"why":"e5. Kicks the knight and takes space."}
 ]
},
winawer:{
 units:[
  {"title":"Positional 7.Nf3: first moves","goal":"play the opening moves of the line \"Positional 7.Nf3\"","line":"Positional 7.Nf3","plies":[1,8]},
  {"title":"Positional 7.Nf3: the setup","goal":"carry on to the end of the line \"Positional 7.Nf3\"","line":"Positional 7.Nf3","plies":[9,20]},
  {"title":"7.Qg4: first moves","goal":"play the opening moves of the line \"7.Qg4\"","line":"7.Qg4","plies":[1,8]},
  {"title":"7.Qg4: the setup","goal":"carry on to the end of the line \"7.Qg4\"","line":"7.Qg4","plies":[9,22]}
 ],
 quizzes:[
  {"fen":"rnbqkbnr/ppp2ppp/4p3/3p4/3PP3/2N5/PPP2PPP/R1BQKBNR b KQkq - 1 3","ask":"You play Bb4. Why ...Bb4?","options":["It attacks f2","It pins the knight that guards e4","It wins the e4 pawn at once"],"answer":1,"why":"The knight on c3 cannot move freely."},
  {"fen":"rnbqk1nr/ppp2ppp/4p3/3pP3/1b1P4/2N5/PPP2PPP/R1BQKBNR b KQkq - 0 4","ask":"You play c5. Why ...c5?","options":["It hits the base of White's centre","To free the c8 bishop","To trade queens early"],"answer":0,"why":"d4 holds up the e5 pawn."},
  {"fen":"r2qk2r/p3nppp/np2p3/2ppP3/P2P4/2PQ1N2/2P2PPP/R1B1K2R b KQkq - 1 10","ask":"White's queen is on d3. How do you regroup the a6 knight?","options":["Nb8","cxd4","O-O"],"answer":0,"why":"Nb8 heads back to c6, its best square."},
  {"fen":"rnbqk2r/pp2nppp/4p3/2ppP3/3P2Q1/P1P5/2P2PPP/R1B1KBNR b KQkq - 2 7","ask":"White's queen came to g4, eyeing g7. What now?","options":["O-O","Bd7","h6"],"answer":0,"why":"Castle: it is sound with good follow-up. h6 leaves g7 to fall to Qxg7."}
 ],
 punish:[
  {"fen":"r1bq1rk1/pp2nppp/2n1p3/2PpP3/6Q1/P1PB4/2P2PPP/R1B1K1NR b KQ - 0 9","ask":"White played dxc5. What is the strongest reply?","best":["c6e5"],"before":"r1bq1rk1/pp2nppp/2n1p3/2ppP3/3P2Q1/P1PB4/2P2PPP/R1B1K1NR w KQ - 5 9","hint":"Black's knight can grab something and hit the queen.","why":"...Nxe5 wins a centre pawn and hits the queen. If Bxh7+ Kxh7 Qh5+, ...Kg8 holds."},
  {"fen":"rnbqk1nr/ppp2ppp/4p3/3p4/1b1PP3/2N2N2/PPP2PPP/R1BQKB1R b KQkq - 3 4","ask":"White played Nf3. What is the strongest reply?","best":["d5e4"],"before":"rnbqk1nr/ppp2ppp/4p3/3p4/1b1PP3/2N5/PPP2PPP/R1BQKBNR w KQkq - 2 4","hint":"Is White's e4 pawn really guarded?","why":"...dxe4 wins a pawn: Nf3 does not defend e4, and your bishop pins c3."},
  {"fen":"rnbq1rk1/pp2nppp/4p3/1BppP3/3P2Q1/P1P5/2P2PPP/R1B1K1NR b KQ - 4 8","ask":"White played Bb5. What is the strongest reply?","best":["d8a5"],"before":"rnbq1rk1/pp2nppp/4p3/2ppP3/3P2Q1/P1P5/2P2PPP/R1B1KBNR w KQ - 3 8","hint":"Find one queen move with two targets.","why":"...Qa5! The queen attacks the b5 bishop and the c3 pawn at once."},
  {"fen":"rnbqk1nr/pp3ppp/4p3/2ppP1B1/1b1P4/2N5/PPP2PPP/R2QKBNR b KQkq - 1 5","ask":"White played Bg5. What is the strongest reply?","best":["d8g5"],"before":"rnbqk1nr/pp3ppp/4p3/2ppP3/1b1P4/2N5/PPP2PPP/R1BQKBNR w KQkq - 0 5","hint":"Look along your queen's diagonal.","why":"...Qxg5 wins the bishop. Your queen sees all the way to g5."},
  {"fen":"rnbqkbnr/ppp2ppp/4p3/3p4/3PP1Q1/8/PPP2PPP/RNB1KBNR b KQkq - 1 3","ask":"White played Qg4. What is the strongest reply?","best":["g8f6"],"before":"rnbqkbnr/ppp2ppp/4p3/3p4/3PP3/8/PPP2PPP/RNBQKBNR w KQkq - 0 3","hint":"Develop and attack the queen together.","why":"...Nf6 develops with a hit on the queen, and then ...Nxe4 wins a pawn."}
 ],
 targets:[
  {"fen":"rnbqkbnr/ppp2ppp/4p3/3p4/3PP3/2N5/PPP2PPP/R1BQKBNR b KQkq - 1 3","ask":"Positional 7.Nf3: where does your bishop go now? Tap the square.","squares":["b4"],"why":"Bb4. Pins the knight that guards e4."},
  {"fen":"r1b2rk1/ppq2ppp/2n1p1n1/2ppP2Q/3P4/P1PBBN2/2P2PPP/R3K2R b KQ - 10 11","ask":"7.Qg4: where does your pawn go now? Tap the square.","squares":["c4"],"why":"c4. Hits the d3 bishop, which is aiming at your king's side."},
  {"fen":"rnbqk1nr/ppp2ppp/4p3/3pP3/1b1P4/2N5/PPP2PPP/R1BQKBNR b KQkq - 0 4","ask":"Positional 7.Nf3: where does your pawn go now? Tap the square.","squares":["c5"],"why":"c5. Hits the base."},
  {"fen":"r1bq1rk1/pp2nppp/2n1p3/2ppP2Q/3P4/P1PB4/2P2PPP/R1B1K1NR b KQ - 6 9","ask":"7.Qg4: where does your knight go now? Tap the square.","squares":["g6"],"why":"Ng6. Shuts the d3 bishop's line to h7."},
  {"fen":"rnbqk2r/pp2nppp/4p3/2ppP3/3P4/P1P2N2/2P2PPP/R1BQKB1R b KQkq - 2 7","ask":"Positional 7.Nf3: where does your pawn go now? Tap the square.","squares":["b6"],"why":"b6. Prepares ...Ba6 to swap your bad bishop."}
 ]
},
qga:{
 units:[
  {"title":"Classical: first moves","goal":"play the opening moves of the line \"Classical\"","line":"Classical","plies":[1,8]},
  {"title":"Classical: the setup","goal":"carry on to the end of the line \"Classical\"","line":"Classical","plies":[9,16]},
  {"title":"3.e4 centre: first moves","goal":"play the opening moves of the line \"3.e4 centre\"","line":"3.e4 centre","plies":[1,8]},
  {"title":"3.e4 centre: the setup","goal":"carry on to the end of the line \"3.e4 centre\"","line":"3.e4 centre","plies":[9,16]},
  {"title":"3.e3: first moves","goal":"play the opening moves of the line \"3.e3\"","line":"3.e3","plies":[1,8]},
  {"title":"3.e3: the setup","goal":"carry on to the end of the line \"3.e3\"","line":"3.e3","plies":[9,14]}
 ],
 quizzes:[
  {"fen":"r2qkbnr/ppp3pp/2n1p3/8/3pP3/1Q3N2/PP3PPP/RNB2RK1 b kq - 1 8","ask":"White's queen came to b3, hitting e6 and b7. What now?","options":["Nf6","Qd7","e5"],"answer":1,"why":"Qd7 guards e6 and readies long castling. Nf6 drops b7 to Qxb7."},
  {"fen":"rnbqkb1r/ppp2ppp/4pn2/8/2BP4/4PN2/PP3PPP/RNBQK2R b KQkq - 0 5","ask":"White has taken back on c4. How do you challenge the centre?","options":["Nd5","c5","Ng4"],"answer":1,"why":"c5 hits d4. Nd5 moves a piece twice and lets White castle first."},
  {"fen":"rnbqkbnr/ppp2ppp/8/8/2BpP3/5N2/PP3PPP/RNBQK2R b KQkq - 0 5","ask":"White took back with Bxc4. How do you develop and keep your pawn?","options":["Nc6","Be7","Bc5"],"answer":0,"why":"Nc6 develops and holds d4. Be7 allows Qb3 and trouble on f7."},
  {"fen":"rnbqkbnr/ppp1pppp/8/3p4/2PP4/8/PP2PPPP/RNBQKBNR b KQkq - 0 2","ask":"White offers the Queen's Gambit. How do you accept it?","options":["dxc4","Bg4","Nd7"],"answer":0,"why":"dxc4 takes the pawn and frees your pieces. Bg4 allows cxd5, and after ...Qxd5 Nc3 gains time on your queen."},
  {"fen":"rnbqkbnr/ppp1pppp/8/8/2pP4/4P3/PP3PPP/RNBQKBNR b KQkq - 0 3","ask":"White played e3 to win the pawn back. How do you strike?","options":["e5","f6","Qd5"],"answer":0,"why":"e5 hits d4 at once. Qd5 brings the queen out to be chased by Nc3."}
 ],
 punish:[
  {"fen":"rnbqkb1r/5ppp/p3pn2/1pP5/2B5/4PN2/PP2QPPP/RNB2RK1 b kq - 0 8","ask":"White played dxc5. What is the strongest reply?","best":["b5c4"],"before":"rnbqkb1r/5ppp/p3pn2/1pp5/2BP4/4PN2/PP2QPPP/RNB2RK1 w kq - 0 8","hint":"Your b5 pawn is touching something.","why":"...bxc4 wins the bishop. White took on c5 and forgot it was attacked."},
  {"fen":"rnbqkbnr/ppp2ppp/8/8/2ppP3/5N2/PP1N1PPP/R1BQKB1R b KQkq - 1 5","ask":"White played Nbd2. What is the strongest reply?","best":["c4c3"],"before":"rnbqkbnr/ppp2ppp/8/8/2ppP3/5N2/PP3PPP/RNBQKB1R w KQkq - 0 5","hint":"Your far-advanced pawn can move with a threat.","why":"...c3! The pawn forks the d2 knight and the b2 pawn."},
  {"fen":"rnbqkbnr/ppp2ppp/8/8/2Bp4/4P3/PP1N1PPP/R1BQK1NR b KQkq - 1 5","ask":"White played Nd2. What is the strongest reply?","best":["d4e3"],"before":"rnbqkbnr/ppp2ppp/8/8/2Bp4/4P3/PP3PPP/RNBQK1NR w KQkq - 0 5","hint":"White forgot to take back on d4.","why":"...dxe3 wins a pawn and hits d2 and f2 together."},
  {"fen":"r2qkbnr/ppp2ppp/2n1b3/8/2BpP3/2N2N2/PP3PPP/R1BQ1RK1 b kq - 4 7","ask":"White played Nc3. What is the strongest reply?","best":["e6c4"],"before":"r2qkbnr/ppp2ppp/2n1b3/8/2BpP3/5N2/PP3PPP/RNBQ1RK1 w kq - 3 7","hint":"Your e6 bishop has a target.","why":"...Bxc4 wins the bishop. If Qa4, ...Bxf1 takes a rook as well."},
  {"fen":"rnbqkbnr/ppp1pppp/8/8/2pP4/5P2/PP2P1PP/RNBQKBNR b KQkq - 0 3","ask":"White played f3. What is the strongest reply?","best":["e7e5"],"before":"rnbqkbnr/ppp1pppp/8/8/2pP4/8/PP2PPPP/RNBQKBNR w KQkq - 0 3","hint":"Strike in the centre while White wastes time.","why":"...e5! If dxe5, ...Qxd1+ swaps queens and White cannot castle."}
 ],
 targets:[
  {"fen":"rnbqkbnr/ppp1pppp/8/8/2pP4/5N2/PP2PPPP/RNBQKB1R b KQkq - 1 3","ask":"Classical: where does your knight go now? Tap the square.","squares":["f6"],"why":"Nf6. Develops and stops e4."},
  {"fen":"rnbqkb1r/5ppp/p3pn2/1pp5/3P4/1B2PN2/PP2QPPP/RNB2RK1 b kq - 1 8","ask":"Classical: where does your bishop go now? Tap the square.","squares":["b7"],"why":"Bb7. A lovely diagonal for your bishop."},
  {"fen":"rnbqkbnr/ppp1pppp/8/8/2pPP3/8/PP3PPP/RNBQKBNR b KQkq - 0 3","ask":"3.e4 centre: where does your pawn go now? Tap the square.","squares":["e5"],"why":"e5. Hit the big centre straight away."},
  {"fen":"r2qkbnr/ppp3pp/2n1p3/8/3pP3/1Q3N2/PP3PPP/RNB2RK1 b kq - 1 8","ask":"3.e4 centre: where does your queen go now? Tap the square.","squares":["d7"],"why":"Qd7. Guards e6 and prepares to castle long."},
  {"fen":"rnbqkbnr/ppp1pppp/8/8/2pP4/4P3/PP3PPP/RNBQKBNR b KQkq - 0 3","ask":"3.e3: where does your pawn go now? Tap the square.","squares":["e5"],"why":"e5. The pawn cannot stop you hitting back."}
 ]
},
semislav:{
 units:[
  {"title":"Meran: first moves","goal":"play the opening moves of the line \"Meran\"","line":"Meran","plies":[1,8]},
  {"title":"Meran: the setup","goal":"carry on to the end of the line \"Meran\"","line":"Meran","plies":[9,20]},
  {"title":"Anti-Meran 6.Qc2: first moves","goal":"play the opening moves of the line \"Anti-Meran 6.Qc2\"","line":"Anti-Meran 6.Qc2","plies":[1,8]},
  {"title":"Anti-Meran 6.Qc2: the setup","goal":"carry on to the end of the line \"Anti-Meran 6.Qc2\"","line":"Anti-Meran 6.Qc2","plies":[9,20]}
 ],
 quizzes:[
  {"fen":"r1bqkb1r/pp1n1ppp/2p1pn2/3p4/2PP4/2NBPN2/PP3PPP/R1BQK2R b KQkq - 2 6","ask":"You play dxc4. Why take on c4 only now?","options":["Because White can no longer win the pawn back","To stop White castling","White has already moved the bishop, so recapturing costs a move"],"answer":2,"why":"The bishop has to move twice."},
  {"fen":"r1bqkb1r/pp1n1ppp/2p1pn2/8/2BP4/2N1PN2/PP3PPP/R1BQK2R b KQkq - 0 7","ask":"You play b5. What does ...b5 do?","options":["To win the c4 bishop","Gains time on the bishop and takes queenside space","To stop White castling"],"answer":1,"why":"The bishop must move again."},
  {"fen":"r1bqkb1r/pp1n1ppp/2p1pn2/3p4/2PP4/2NBPN2/PP3PPP/R1BQK2R b KQkq - 2 6","ask":"White put the bishop on d3. What now?","options":["Nh5","dxc4","Ne4"],"answer":1,"why":"dxc4 takes now, so the bishop must move again. Ne4 just lets White trade and gain."},
  {"fen":"r2qkb1r/1b1n1ppp/p1p1pn2/1p6/3PP3/2NB1N2/PP3PPP/R1BQ1RK1 b kq - 0 10","ask":"White played e4. What is your key break?","options":["c5","Nb6","Be7"],"answer":0,"why":"c5 hits back at once. Be7 is slow and e5 drives your knight away."}
 ],
 punish:[
  {"fen":"rnbqkb1r/pp3ppp/2p1pn2/3N4/2PP4/5N2/PP2PPPP/R1BQKB1R b KQkq - 0 5","ask":"White played Nxd5. What is the strongest reply?","best":["e6d5"],"before":"rnbqkb1r/pp3ppp/2p1pn2/3p4/2PP4/2N2N2/PP2PPPP/R1BQKB1R w KQkq - 0 5","hint":"Recapture and count the pieces.","why":"...exd5 wins a knight for a pawn. Your e6 pawn takes back."},
  {"fen":"r1bqkb1r/pp1n1ppp/2p1pn2/8/2pP4/2NBPN2/PP1B1PPP/R2QK2R b KQkq - 1 7","ask":"White played Bd2. What is the strongest reply?","best":["c4d3"],"before":"r1bqkb1r/pp1n1ppp/2p1pn2/8/2pP4/2NBPN2/PP3PPP/R1BQK2R w KQkq - 0 7","hint":"Your c4 pawn is touching something.","why":"...cxd3 wins the bishop. White developed instead of taking back on c4."},
  {"fen":"r1bqkb1r/p2n1ppp/2p1pn2/1p1P4/2B5/2N1PN2/PP3PPP/R1BQK2R b KQkq - 0 8","ask":"White played d5. What is the strongest reply?","best":["b5c4"],"before":"r1bqkb1r/p2n1ppp/2p1pn2/1p6/2BP4/2N1PN2/PP3PPP/R1BQK2R w KQkq - 0 8","hint":"Two things are attacked. Take the bigger one.","why":"...bxc4 takes the bishop. Even after dxc6, ...Nc5 and a queen trade leave you ahead."},
  {"fen":"r1bq1rk1/pp1n1ppB/2pbpn2/3p4/2PP4/2N1PN2/PPQ2PPP/R1B1K2R b KQ - 0 8","ask":"White played Bxh7. What is the strongest reply?","best":["f6h7"],"before":"r1bq1rk1/pp1n1ppp/2pbpn2/3p4/2PP4/2NBPN2/PPQ2PPP/R1B1K2R w KQ - 5 8","hint":"Just recapture, then check for danger.","why":"...Nxh7 wins the bishop. The sacrifice has no follow-up."},
  {"fen":"r2qkb1r/pb1n1ppp/2p1pn2/1N6/3P4/3BPN2/PP3PPP/R1BQK2R b KQkq - 0 9","ask":"White played Nxb5. What is the strongest reply?","best":["c6b5"],"before":"r2qkb1r/pb1n1ppp/2p1pn2/1p6/3P4/2NBPN2/PP3PPP/R1BQK2R w KQkq - 2 9","hint":"Recapture and count the pieces.","why":"...cxb5 wins a knight for a pawn. Your c6 pawn takes back."}
 ],
 targets:[
  {"fen":"r1bqkb1r/pp1n1ppp/2p1pn2/3p4/2PP4/2NBPN2/PP3PPP/R1BQK2R b KQkq - 2 6","ask":"Meran: where does your pawn go now? Tap the square.","squares":["c4"],"why":"dxc4. Take once White has moved the bishop."},
  {"fen":"rnbqkb1r/pp2pppp/2p2n2/3p4/2PP4/2N2N2/PP2PPPP/R1BQKB1R b KQkq - 3 4","ask":"Meran: where does your pawn go now? Tap the square.","squares":["e6"],"why":"e6. A small triangle that holds d5."},
  {"fen":"r1bqkb1r/pp1n1ppp/2p1pn2/8/2BP4/2N1PN2/PP3PPP/R1BQK2R b KQkq - 0 7","ask":"Meran: where does your pawn go now? Tap the square.","squares":["b5"],"why":"b5. Gains time on the bishop."},
  {"fen":"r1bq1rk1/p2n1ppp/2pbpn2/1p6/3P4/2N1PN2/PPQ1BPPP/R1B2RK1 b - - 1 10","ask":"Anti-Meran 6.Qc2: where does your bishop go now? Tap the square.","squares":["b7"],"why":"Bb7. Next comes ...Rc8 and ...c5."}
 ]
},
grunfeld:{
 units:[
  {"title":"Exchange: first moves","goal":"play the opening moves of the line \"Exchange\"","line":"Exchange","plies":[1,8]},
  {"title":"Exchange: the setup","goal":"carry on to the end of the line \"Exchange\"","line":"Exchange","plies":[9,22]},
  {"title":"Russian System: first moves","goal":"play the opening moves of the line \"Russian System\"","line":"Russian System","plies":[1,8]},
  {"title":"Russian System: the setup","goal":"carry on to the end of the line \"Russian System\"","line":"Russian System","plies":[9,20]}
 ],
 quizzes:[
  {"fen":"rnbqkb1r/pppppp1p/5np1/8/2PP4/2N5/PP2PPPP/R1BQKBNR b KQkq - 1 3","ask":"You play d5. Why ...d5?","options":["To challenge White's centre at once","To lock the centre","To win the c4 pawn for good"],"answer":0,"why":"You ask White to take and then attack the big centre."},
  {"fen":"rnbqkb1r/ppp1pp1p/6p1/8/3PP3/2P5/P4PPP/R1BQKBNR b KQkq - 0 6","ask":"White has recaptured on c3. Where does your bishop go?","options":["Bg7","Nc6","f6"],"answer":0,"why":"Bg7 aims at d4 and c3. f6 blunts your own diagonal."},
  {"fen":"rnbq1rk1/4ppbp/p4np1/1pP5/4P3/1QN2N2/PP2BPPP/R1B1K2R b KQ - 0 10","ask":"White has taken on c5. How do you get your play going?","options":["Bg4","Bb7","Ng4"],"answer":1,"why":"Bb7 develops with pressure on e4. Ng4 wastes time and allows Nd5."},
  {"fen":"rnbq1rk1/ppp1ppbp/5np1/8/2QPP3/2N2N2/PP3PPP/R1B1KB1R b KQ - 0 7","ask":"White played e4. How do you chase the queen?","options":["Nxe4","a6","c5"],"answer":1,"why":"a6 prepares ...b5. Nxe4 gives up a knight for a pawn."}
 ],
 punish:[
  {"fen":"rnbq1rk1/1pQ1ppbp/p4np1/8/3PP3/2N2N2/PP3PPP/R1B1KB1R b KQ - 0 8","ask":"White played Qxc7. What is the strongest reply?","best":["d8c7"],"before":"rnbq1rk1/1pp1ppbp/p4np1/8/2QPP3/2N2N2/PP3PPP/R1B1KB1R w KQ - 0 8","hint":"Which of your pieces covers c7?","why":"...Qxc7 wins the queen. White grabbed a pawn that your queen was guarding."},
  {"fen":"rnbq1rk1/2p1pQbp/p4np1/1p6/3PP3/2N2N2/PP2BPPP/R1B1K2R b KQ - 0 9","ask":"White played Qxf7. What is the strongest reply?","best":["f8f7"],"before":"rnbq1rk1/2p1ppbp/p4np1/1p6/2QPP3/2N2N2/PP2BPPP/R1B1K2R w KQ - 0 9","hint":"The check is not as strong as it looks.","why":"...Rxf7 wins the queen for a pawn. Your f8 rook guards f7."},
  {"fen":"rnbqkb1r/ppp1pp1p/6p1/8/3PP3/2n5/PP1B1PPP/R2QKBNR b KQkq - 1 6","ask":"White played Bd2. What is the strongest reply?","best":["c3d1"],"before":"rnbqkb1r/ppp1pp1p/6p1/8/3PP3/2n5/PP3PPP/R1BQKBNR w KQkq - 0 6","hint":"Look at what your c3 knight touches.","why":"...Nxd1 takes the queen. Your c3 knight was attacking it."},
  {"fen":"rnbqk2r/pQp1ppbp/5np1/8/2pP4/2N2N2/PP2PPPP/R1B1KB1R b KQkq - 0 6","ask":"White played Qxb7. What is the strongest reply?","best":["c8b7"],"before":"rnbqk2r/ppp1ppbp/5np1/8/2pP4/1QN2N2/PP2PPPP/R1B1KB1R w KQkq - 0 6","hint":"Which of your pieces covers b7?","why":"...Bxb7 wins the queen for a pawn. Your c8 bishop was watching b7."},
  {"fen":"rnbqk2r/ppp1ppbp/6p1/8/2PPP3/8/P4PPP/R1BQKBNR b KQkq - 0 7","ask":"White played c4. What is the strongest reply?","best":["g7d4"],"before":"rnbqk2r/ppp1ppbp/6p1/8/3PP3/2P5/P4PPP/R1BQKBNR w KQkq - 1 7","hint":"Use your g7 bishop.","why":"...Bxd4 wins a pawn and opens the long diagonal to the a1 rook."}
 ],
 targets:[
  {"fen":"rnbqkb1r/pppppp1p/5np1/8/2PP4/2N5/PP2PPPP/R1BQKBNR b KQkq - 1 3","ask":"Exchange: where does your pawn go now? Tap the square.","squares":["d5"],"why":"d5. Challenge the centre at once."},
  {"fen":"rnbqkb1r/ppp1pp1p/6p1/8/3PP3/2P5/P4PPP/R1BQKBNR b KQkq - 0 6","ask":"Exchange: where does your bishop go now? Tap the square.","squares":["g7"],"why":"Bg7. The bishop aims at c3 and d4."},
  {"fen":"rnb2rk1/pp2ppbp/6p1/q7/3PP3/5N2/P2BBPPP/1R1QK2R b K - 2 11","ask":"Exchange: where does your queen go now? Tap the square.","squares":["a2"],"why":"Qxa2. Wins a pawn, though White gets activity for it."},
  {"fen":"rnbq1rk1/ppp1ppbp/5np1/8/2QPP3/2N2N2/PP3PPP/R1B1KB1R b KQ - 0 7","ask":"Russian System: where does your pawn go now? Tap the square.","squares":["a6"],"why":"a6. Prepares ...b5 to chase the queen."},
  {"fen":"rnbq1rk1/4ppbp/p4np1/1pP5/4P3/1QN2N2/PP2BPPP/R1B1K2R b KQ - 0 10","ask":"Russian System: where does your bishop go now? Tap the square.","squares":["b7"],"why":"Bb7. Lively play for the pawn, which you can win back."}
 ]
},
qid:{
 units:[
  {"title":"Fianchetto 4.g3: first moves","goal":"play the opening moves of the line \"Fianchetto 4.g3\"","line":"Fianchetto 4.g3","plies":[1,8]},
  {"title":"Fianchetto 4.g3: the setup","goal":"carry on to the end of the line \"Fianchetto 4.g3\"","line":"Fianchetto 4.g3","plies":[9,18]},
  {"title":"Petrosian 4.a3: first moves","goal":"play the opening moves of the line \"Petrosian 4.a3\"","line":"Petrosian 4.a3","plies":[1,8]},
  {"title":"Petrosian 4.a3: the setup","goal":"carry on to the end of the line \"Petrosian 4.a3\"","line":"Petrosian 4.a3","plies":[9,20]}
 ],
 quizzes:[
  {"fen":"rnbqkb1r/pppp1ppp/4pn2/8/2PP4/5N2/PP2PPPP/RNBQKB1R b KQkq - 1 3","ask":"You play b6. Why ...b6?","options":["It wins c4 at once","It stops d5 for ever","The bishop will help control e4"],"answer":2,"why":"The bishop goes to b7 or a6."},
  {"fen":"rn1qk2r/p3bppp/bpp1pn2/3pN3/2PP4/1PB3P1/P3PPBP/RN1QK2R b KQkq - 1 9","ask":"White's knight has landed on e5. What now?","options":["Nh5","Nbd7","Nfd7"],"answer":2,"why":"Nfd7 offers to trade it safely. Nbd7 is natural, but Nxc6 wins material."},
  {"fen":"rn1qk2r/p1pp1ppp/bp2pn2/8/1bPP4/1P3NP1/P2BPP1P/RN1QKB1R b KQkq - 2 6","ask":"White has blocked your check with Bd2. Where does your bishop go?","options":["Be7","d5","Bxc4"],"answer":0,"why":"Be7 keeps it, and White's bishop is now less well placed."},
  {"fen":"rn1q1rk1/pbp1bppp/1p2p3/8/3PP3/P1PB1N2/2Q2PPP/R1B1K2R b KQ - 2 10","ask":"White developed Bd3. How do you hit the centre?","options":["Nc6","Bc8","c5"],"answer":2,"why":"c5 challenges d4. Nc6 blocks the c-pawn and lets White build up."}
 ],
 punish:[
  {"fen":"rn1qkb1r/pbp2ppp/1p2p2B/3n4/3P4/P1N2N2/1P2PPPP/R2QKB1R b KQkq - 1 7","ask":"White played Bh6. What is the strongest reply?","best":["d5c3"],"before":"rn1qkb1r/pbp2ppp/1p2p3/3n4/3P4/P1N2N2/1P2PPPP/R1BQKB1R w KQkq - 0 7","hint":"The h6 bishop is loose, but swap something first.","why":"...Nxc3 bxc3 gxh6 wins the bishop: trade knights, then take with the pawn."},
  {"fen":"rn1qkb1r/pbp2ppp/1p2p3/6B1/3P4/P1n2N2/1PQ1PPPP/R3KB1R b KQkq - 1 8","ask":"White played Bg5. What is the strongest reply?","best":["f7f6"],"before":"rn1qkb1r/pbp2ppp/1p2p3/8/3P4/P1n2N2/1PQ1PPPP/R1B1KB1R w KQkq - 0 8","hint":"Ask the bishop a question with a pawn.","why":"...f6 attacks the bishop, and after Qxc3, ...fxg5 wins it."},
  {"fen":"rn1qkb1r/pbp2ppp/1p2pn2/3N4/2PP4/P4N2/1P2PPPP/R1BQKB1R b KQkq - 0 6","ask":"White played Nxd5. What is the strongest reply?","best":["e6d5"],"before":"rn1qkb1r/pbp2ppp/1p2pn2/3p4/2PP4/P1N2N2/1P2PPPP/R1BQKB1R w KQkq - 0 6","hint":"Recapture and count the pieces.","why":"...exd5 wins a knight for a pawn. Your e6 pawn takes back."},
  {"fen":"rn1qk2r/pbp1bppQ/1p2p3/8/3P4/P1P2N2/4PPPP/R1B1KB1R b KQkq - 0 9","ask":"White played Qxh7. What is the strongest reply?","best":["h8h7"],"before":"rn1qk2r/pbp1bppp/1p2p3/8/3P4/P1P2N2/2Q1PPPP/R1B1KB1R w KQkq - 1 9","hint":"Which piece of yours covers h7?","why":"...Rxh7 wins the queen for one pawn. Your rook stood behind it."}
 ],
 targets:[
  {"fen":"rnbqkb1r/pppp1ppp/4pn2/8/2PP4/5N2/PP2PPPP/RNBQKB1R b KQkq - 1 3","ask":"Fianchetto 4.g3: where does your pawn go now? Tap the square.","squares":["b6"],"why":"b6. The bishop will control e4."},
  {"fen":"rn1qk2r/p1pp1ppp/bp2pn2/8/1bPP4/1P3NP1/P2BPP1P/RN1QKB1R b KQkq - 2 6","ask":"Fianchetto 4.g3: where does your bishop go now? Tap the square.","squares":["e7"],"why":"Be7. White's bishop is now less well placed on d2."},
  {"fen":"rnbqkb1r/p1pp1ppp/1p2pn2/8/2PP4/5NP1/PP2PP1P/RNBQKB1R b KQkq - 0 4","ask":"Fianchetto 4.g3: where does your bishop go now? Tap the square.","squares":["a6"],"why":"Ba6. Attacks c4 first."},
  {"fen":"rn1q1rk1/pbp1bppp/1p2p3/8/3PP3/P1PB1N2/2Q2PPP/R1B1K2R b KQ - 2 10","ask":"Petrosian 4.a3: where does your pawn go now? Tap the square.","squares":["c5"],"why":"c5. Hit the centre."}
 ]
},
benoni:{
 units:[
  {"title":"Classical: first moves","goal":"play the opening moves of the line \"Classical\"","line":"Classical","plies":[1,8]},
  {"title":"Classical: the setup","goal":"carry on to the end of the line \"Classical\"","line":"Classical","plies":[9,20]},
  {"title":"Fianchetto: first moves","goal":"play the opening moves of the line \"Fianchetto\"","line":"Fianchetto","plies":[1,8]},
  {"title":"Fianchetto: the setup","goal":"carry on to the end of the line \"Fianchetto\"","line":"Fianchetto","plies":[9,22]}
 ],
 quizzes:[
  {"fen":"rnbqkb1r/pp1ppppp/5n2/2pP4/2P5/8/PP2PPPP/RNBQKBNR b KQkq - 0 3","ask":"You play e6. Why ...e6?","options":["To lock the centre","To break down the d5 pawn","To stop Nc3"],"answer":1,"why":"You trade your e-pawn for White's d-pawn."},
  {"fen":"rnbqr1k1/1p3pbp/p2p1np1/2pP4/P7/2N3P1/1P1NPPBP/R1BQ1RK1 b - - 2 11","ask":"White played Nd2. How do you develop your queen's knight?","options":["Nbd7","Ng4","Nh5"],"answer":0,"why":"Nbd7 supports ...b5. Ng4 wanders off and h3 sends it back."},
  {"fen":"rnbqkb1r/pp1ppppp/5n2/2pP4/2P5/8/PP2PPPP/RNBQKBNR b KQkq - 0 3","ask":"White has pushed d5. How do you undermine it?","options":["e6","Nh5","g5"],"answer":0,"why":"e6 attacks the d5 pawn. g5 just drops a pawn to Bxg5."},
  {"fen":"rnbqr1k1/pp3pbp/3p1np1/2pP4/4P3/2N5/PP1NBPPP/R1BQ1RK1 b - - 7 10","ask":"White played Nd2. Where does your queen's knight go?","options":["Na6","Nc6","Qa5"],"answer":0,"why":"Na6 heads for c7 and supports ...b5. Nc6 loses material to dxc6."}
 ],
 punish:[
  {"fen":"rnbqkb1r/pp1ppppp/5n2/2p5/2PP4/8/PP1BPPPP/RN1QKBNR b KQkq - 1 3","ask":"White played Bd2. What is the strongest reply?","best":["c5d4"],"before":"rnbqkb1r/pp1ppppp/5n2/2p5/2PP4/8/PP2PPPP/RNBQKBNR w KQkq - 0 3","hint":"Your c-pawn is touching something.","why":"...cxd4 wins a pawn. White developed and forgot c5 was attacking d4."},
  {"fen":"rnbqkb1r/pp1p1ppp/4pn2/2pP4/2P5/8/PP1NPPPP/R1BQKBNR b KQkq - 1 4","ask":"White played Nd2. What is the strongest reply?","best":["e6d5"],"before":"rnbqkb1r/pp1p1ppp/4pn2/2pP4/2P5/8/PP2PPPP/RNBQKBNR w KQkq - 0 4","hint":"What did the knight move block?","why":"...exd5 cxd5 Nxd5 wins a pawn: Nd2 cut White's queen off from d5."},
  {"fen":"rnbqkb1r/pp1p1ppp/5n2/2pp4/2P5/2N5/PP1BPPPP/R2QKBNR b KQkq - 1 5","ask":"White played Bd2. What is the strongest reply?","best":["d5d4"],"before":"rnbqkb1r/pp1p1ppp/5n2/2pp4/2P5/2N5/PP2PPPP/R1BQKBNR w KQkq - 0 5","hint":"White never took back. Use that pawn.","why":"...d4 pushes the knight away, and your extra pawn now stands deep in White's half."},
  {"fen":"rnbqkb1r/pp1ppppp/5n2/2p5/2PP4/7N/PP2PPPP/RNBQKB1R b KQkq - 1 3","ask":"White played Nh3. What is the strongest reply?","best":["c5d4"],"before":"rnbqkb1r/pp1ppppp/5n2/2p5/2PP4/8/PP2PPPP/RNBQKBNR w KQkq - 0 3","hint":"Your c-pawn is touching something.","why":"...cxd4 wins a pawn. If Qxd4, ...Nc6 chases the queen."},
  {"fen":"rnbqkb1r/pp1p1ppp/4pn2/2pP4/2P5/8/PP1BPPPP/RN1QKBNR b KQkq - 1 4","ask":"White played Bd2. What is the strongest reply?","best":["e6d5"],"before":"rnbqkb1r/pp1p1ppp/4pn2/2pP4/2P5/8/PP2PPPP/RNBQKBNR w KQkq - 0 4","hint":"White never took back. Win the pawn.","why":"...exd5 cxd5 Nxd5 wins a pawn. If e4, the knight can drop back to c7."}
 ],
 targets:[
  {"fen":"rnbqkb1r/pp1ppppp/5n2/2pP4/2P5/8/PP2PPPP/RNBQKBNR b KQkq - 0 3","ask":"Classical: where does your pawn go now? Tap the square.","squares":["e6"],"why":"e6. Undermine the d5 pawn."},
  {"fen":"rnbqr1k1/1p3pbp/p2p1np1/2pP4/P7/2N3P1/1P1NPPBP/R1BQ1RK1 b - - 2 11","ask":"Fianchetto: where does your knight go now? Tap the square.","squares":["d7"],"why":"Nbd7. Next comes ...Rb8 and ...b5."},
  {"fen":"rnbq1rk1/pp3pbp/3p1np1/2pP4/4P3/2N2N2/PP2BPPP/R1BQ1RK1 b - - 5 9","ask":"Classical: where does your rook go now? Tap the square.","squares":["e8"],"why":"Re8. Pressure e4."},
  {"fen":"rnbqkb1r/pppppppp/5n2/8/2PP4/8/PP2PPPP/RNBQKBNR b KQkq - 0 2","ask":"Classical: where does your pawn go now? Tap the square.","squares":["c5"],"why":"c5. Challenge d4 from the side."}
 ]
},
budapest:{
 units:[
  {"title":"4.Bf4: first moves","goal":"play the opening moves of the line \"4.Bf4\"","line":"4.Bf4","plies":[1,8]},
  {"title":"4.Bf4: the setup","goal":"carry on to the end of the line \"4.Bf4\"","line":"4.Bf4","plies":[9,20]},
  {"title":"4.Nf3: first moves","goal":"play the opening moves of the line \"4.Nf3\"","line":"4.Nf3","plies":[1,8]},
  {"title":"4.Nf3: the setup","goal":"carry on to the end of the line \"4.Nf3\"","line":"4.Nf3","plies":[9,20]}
 ],
 quizzes:[
  {"fen":"rnbqkb1r/pppp1ppp/8/4P3/2P3n1/5N2/PP2PPPP/RNBQKB1R b KQkq - 2 4","ask":"White played Nf3. How do you develop with a gain of time?","options":["Bc5","d6","Na6"],"answer":0,"why":"Bc5 forces e3, shutting in the c1 bishop. d6 gives a second pawn for little."},
  {"fen":"r1bqk2r/pppp1ppp/2n5/2b1P3/2P3n1/4PN2/PP2BPPP/RNBQK2R b KQkq - 2 6","ask":"White played Be2. How do you get your pawn back?","options":["Nh6","Ngxe5","Bb6"],"answer":1,"why":"Ngxe5 levels material. Bb6 is calm, but White keeps the extra pawn."},
  {"fen":"r1bqk2r/pppp1ppp/2n5/4P3/1bP2Bn1/5N2/PP1NPPPP/R2QKB1R b KQkq - 6 6","ask":"White blocked your check with Nbd2. How do you add an attacker?","options":["O-O","Qe7","Be7"],"answer":1,"why":"Qe7 hits e5 a third time. Castling is natural but lets h3 push your knight back."},
  {"fen":"rnbqkb1r/pppp1ppp/5n2/4P3/2P5/8/PP2PPPP/RNBQKBNR b KQkq - 0 3","ask":"White has taken your e-pawn. What now?","options":["Bb4+","Ng8","Ng4"],"answer":2,"why":"Ng4 goes after e5. Bb4+ just helps White develop with Bd2."}
 ],
 punish:[
  {"fen":"rnbqkb1r/pppp1ppp/5n2/4p3/2PP4/7N/PP2PPPP/RNBQKB1R b KQkq - 1 3","ask":"White played Nh3. What is the strongest reply?","best":["e5d4"],"before":"rnbqkb1r/pppp1ppp/5n2/4p3/2PP4/8/PP2PPPP/RNBQKBNR w KQkq - 0 3","hint":"White's knight move leaves the centre loose.","why":"...exd4 takes a centre pawn. If Qxd4, ...Nc6 chases the queen."},
  {"fen":"r1bqkb1r/pppp1ppp/2n5/4P3/2P2Bn1/N7/PP2PPPP/R2QKBNR b KQkq - 4 5","ask":"White played Na3. What is the strongest reply?","best":["g4e5"],"before":"r1bqkb1r/pppp1ppp/2n5/4P3/2P2Bn1/8/PP2PPPP/RN1QKBNR w KQkq - 3 5","hint":"Your gambit pawn can be regained.","why":"...Ngxe5 wins your pawn back with an easy game."},
  {"fen":"rnbqk2r/pppp1ppp/8/2b1P1B1/2P3n1/5N2/PP2PPPP/RN1QKB1R b KQkq - 4 5","ask":"White played Bg5. What is the strongest reply?","best":["c5f2"],"before":"rnbqk2r/pppp1ppp/8/2b1P3/2P3n1/5N2/PP2PPPP/RNBQKB1R w KQkq - 3 5","hint":"A check on the weakest square changes everything.","why":"...Bxf2+! The king must step out, and then ...f6 goes after the g5 bishop."},
  {"fen":"r1bqk2r/pppp1ppp/2n5/2b1P3/2P1P1n1/5N2/PP3PPP/RNBQKB1R b KQkq - 0 6","ask":"White played e4. What is the strongest reply?","best":["g4f2"],"before":"r1bqk2r/pppp1ppp/2n5/2b1P3/2P3n1/4PN2/PP3PPP/RNBQKB1R w KQkq - 1 6","hint":"Your knight and bishop both look at one square.","why":"...Nxf2! It forks queen and rook, and your c5 bishop supports it."},
  {"fen":"r1bq1rk1/pppQ1ppp/2n5/2b1P3/2P3n1/4PN2/PP2BPPP/RNB1K2R b KQ - 0 7","ask":"White played Qxd7. What is the strongest reply?","best":["c8d7"],"before":"r1bq1rk1/pppp1ppp/2n5/2b1P3/2P3n1/4PN2/PP2BPPP/RNBQK2R w KQ - 3 7","hint":"Which piece of yours covers d7?","why":"...Bxd7 takes the queen. Your c8 bishop was guarding d7."}
 ],
 targets:[
  {"fen":"rnbqkb1r/pppp1ppp/5n2/4P3/2P5/8/PP2PPPP/RNBQKBNR b KQkq - 0 3","ask":"4.Bf4: where does your knight go now? Tap the square.","squares":["g4"],"why":"Ng4. Goes after e5."},
  {"fen":"r1bqk2r/pppp1ppp/2n5/2b1P3/2P3n1/4PN2/PP2BPPP/RNBQK2R b KQkq - 2 6","ask":"4.Nf3: where does your knight go now? Tap the square.","squares":["e5"],"why":"Ngxe5. Material is level again."},
  {"fen":"r1bqk2r/pppp1ppp/2n5/4P3/1bP2Bn1/5N2/PP1NPPPP/R2QKB1R b KQkq - 6 6","ask":"4.Bf4: where does your queen go now? Tap the square.","squares":["e7"],"why":"Qe7. A third attacker."},
  {"fen":"rnbqkb1r/pppp1ppp/8/4P3/2P3n1/5N2/PP2PPPP/RNBQKB1R b KQkq - 2 4","ask":"4.Nf3: where does your bishop go now? Tap the square.","squares":["c5"],"why":"Bc5. Forces e3, which shuts in the c1 bishop."},
  {"fen":"rnbqkb1r/pppppppp/5n2/8/2PP4/8/PP2PPPP/RNBQKBNR b KQkq - 0 2","ask":"4.Bf4: where does your pawn go now? Tap the square.","squares":["e5"],"why":"e5. Offers a pawn for quick development."}
 ]
},
albinbeat:{
 units:[
  {"title":"Main line with g3: first moves","goal":"play the opening moves of the line \"Main line with g3\"","line":"Main line with g3","plies":[1,8]},
  {"title":"Main line with g3: the setup","goal":"carry on to the end of the line \"Main line with g3\"","line":"Main line with g3","plies":[9,15]},
  {"title":"Avoiding the Lasker trap: first moves","goal":"play the opening moves of the line \"Avoiding the Lasker trap\"","line":"Avoiding the Lasker trap","plies":[1,8]},
  {"title":"Avoiding the Lasker trap: the setup","goal":"carry on to the end of the line \"Avoiding the Lasker trap\"","line":"Avoiding the Lasker trap","plies":[9,16]}
 ],
 quizzes:[
  {"fen":"rnbqkbnr/ppp2ppp/8/4P3/2Pp4/8/PP2PPPP/RNBQKBNR w KQkq - 0 4","ask":"You play Nf3. Why avoid an early e3 here?","options":["...Bb4+ can lead to a dangerous trap","It would lose the c4 pawn at once","It lets ...dxe3 win a piece at once"],"answer":0,"why":"After e3 Bb4+ Bd2 dxe3 the check works for Black."},
  {"fen":"2kr1bnr/pppq1ppp/2n1b3/4P3/2Pp4/5NP1/PP1NPPBP/R1BQK2R w KQ - 5 8","ask":"Black has castled long. What now?","options":["Ne4","Nh4","O-O"],"answer":2,"why":"Castle too: you are a pawn up. Nh4 allows ...Bh3 and helps Black attack."},
  {"fen":"r1bqkb1r/1pp2ppp/2n3n1/p3P3/2Pp4/P4NP1/1P2PPBP/RNBQK2R w KQkq - 3 8","ask":"Black's knight came to g6, going after e5. How do you gain time?","options":["Nfd2","Bg5","Ng5"],"answer":1,"why":"Bg5 hits the queen. Ng5 looks active, but ...Ngxe5 wins the pawn back."},
  {"fen":"r1bqkbnr/ppp2ppp/2n5/4P3/2Pp4/5N2/PP2PPPP/RNBQKB1R w KQkq - 2 5","ask":"Black played ...Nc6, supporting d4. How do you continue?","options":["Nfd2","g3","Na3"],"answer":1,"why":"g3 puts the bishop on g2. Nfd2 goes backwards and lets ...Nxe5 win the pawn back."}
 ],
 punish:[
  {"fen":"r1bqk1nr/1pp2ppp/2n5/p3P3/2Pp4/b4NP1/1P2PP1P/RNBQKB1R w KQkq - 0 7","ask":"Black played ...Bxa3. What is the strongest reply?","best":["b1a3"],"before":"r1bqkbnr/1pp2ppp/2n5/p3P3/2Pp4/P4NP1/1P2PP1P/RNBQKB1R b KQkq - 0 6","hint":"Black gave a bishop for a pawn. Take it back.","why":"Nxa3 wins a bishop for a pawn. Your b1 knight covers a3."},
  {"fen":"r1bqk1nr/ppp2ppp/2n5/4P3/2Pp4/b4N2/1P2PPPP/RNBQKB1R w KQkq - 0 6","ask":"Black played ...Bxa3. What is the strongest reply?","best":["a1a3"],"before":"r1bqkbnr/ppp2ppp/2n5/4P3/2Pp4/P4N2/1P2PPPP/RNBQKB1R b KQkq - 0 5","hint":"Which piece keeps your structure best?","why":"Rxa3 wins a bishop for a pawn. Your a1 rook was watching a3."},
  {"fen":"rn1qkbnr/ppp2ppp/8/3pPb2/2P5/8/PP2PPPP/RNBQKBNR w KQkq - 1 4","ask":"Black played ...Bf5. What is the strongest reply?","best":["c4d5"],"before":"rnbqkbnr/ppp2ppp/8/3pP3/2P5/8/PP2PPPP/RNBQKBNR b KQkq - 0 3","hint":"Is Black's d5 pawn still guarded?","why":"cxd5 wins a second pawn. ...Bf5 did nothing to hold d5."},
  {"fen":"rnbqk1nr/ppp1bppp/8/4P3/2Pp4/5N2/PP2PPPP/RNBQKB1R w KQkq - 2 5","ask":"Black played ...Be7. What is the strongest reply?","best":["d1d4"],"before":"rnbqkbnr/ppp2ppp/8/4P3/2Pp4/5N2/PP2PPPP/RNBQKB1R b KQkq - 1 4","hint":"Black's advanced pawn has been left alone.","why":"Qxd4 wins the d4 pawn, the heart of Black's gambit."},
  {"fen":"r3k1nr/pppq1ppp/2n1b3/2b1P3/2Pp4/5NP1/PP1NPPBP/R1BQK2R w KQkq - 5 8","ask":"Black played ...Bc5. What is the strongest reply?","best":["d2b3"],"before":"r3kbnr/pppq1ppp/2n1b3/4P3/2Pp4/5NP1/PP1NPPBP/R1BQK2R b KQkq - 4 7","hint":"Attack the bishop and Black's d4 pawn together.","why":"Nb3 hits the bishop and the d4 pawn. If ...Bb6, c5 hits the bishop again and you are on top."}
 ],
 targets:[
  {"fen":"rnbqkbnr/ppp2ppp/8/4P3/2Pp4/8/PP2PPPP/RNBQKBNR w KQkq - 0 4","ask":"Main line with g3: where does your knight go now? Tap the square.","squares":["f3"],"why":"Nf3. Develop. Never rush to hit d4 with e3."},
  {"fen":"r1bqkbnr/ppp2ppp/2n5/4P3/2Pp4/5N2/PP2PPPP/RNBQKB1R w KQkq - 2 5","ask":"Main line with g3: where does your pawn go now? Tap the square.","squares":["g3"],"why":"g3. The bishop belongs on g2."},
  {"fen":"r1bqkb1r/1pp2ppp/2n3n1/p3P3/2Pp4/P4NP1/1P2PPBP/RNBQK2R w KQkq - 3 8","ask":"Avoiding the Lasker trap: where does your bishop go now? Tap the square.","squares":["g5"],"why":"Bg5. Develops with a threat to the queen."},
  {"fen":"rnbqkbnr/ppp2ppp/8/3pp3/2PP4/8/PP2PPPP/RNBQKBNR w KQkq - 0 3","ask":"Tap Black's advanced pawn that cramps you.","squares":["d4"],"why":"The d4 pawn is the point of the Albin."}
 ]
},
colle:{
 units:[
  {"title":"Koltanowski setup: first moves","goal":"play the opening moves of the line \"Koltanowski setup\"","line":"Koltanowski setup","plies":[1,8]},
  {"title":"Koltanowski setup: the setup","goal":"carry on to the end of the line \"Koltanowski setup\"","line":"Koltanowski setup","plies":[9,19]},
  {"title":"Zukertort with b3: first moves","goal":"play the opening moves of the line \"Zukertort with b3\"","line":"Zukertort with b3","plies":[1,8]},
  {"title":"Zukertort with b3: the setup","goal":"carry on to the end of the line \"Zukertort with b3\"","line":"Zukertort with b3","plies":[9,19]}
 ],
 quizzes:[
  {"fen":"rnbqkb1r/pp3ppp/4pn2/2pp4/3P4/3BPN2/PPP2PPP/RNBQK2R w KQkq - 0 5","ask":"You play c3. Why c3?","options":["To win the c5 pawn","To prepare long castling","It supports d4 and lets the bishop drop back to c2"],"answer":2,"why":"The bishop keeps its diagonal."},
  {"fen":"r1bq1rk1/pp3ppp/2nbpn2/2pp4/3P4/2PBPN2/PP1N1PPP/R1BQ1RK1 w - - 5 8","ask":"You play dxc5. What is dxc5 preparing?","options":["Long castling","The e4 break","A queen trade"],"answer":1,"why":"With the tension gone you can push e4."},
  {"fen":"rnbqkb1r/pp3ppp/4pn2/2pp4/3P4/3BPN2/PPP2PPP/RNBQK2R w KQkq - 0 5","ask":"You play b3. Where is the second bishop going after b3?","options":["To b2, on the long diagonal","To a3, to trade off Black's bishop","To d2, to support e4"],"answer":0,"why":"b3 makes room on b2."},
  {"fen":"rnbqkb1r/pp3ppp/4pn2/2pp4/3P4/3BPN2/PPP2PPP/RNBQK2R w KQkq - 0 5","ask":"Black played ...e6. How do you support your centre?","options":["Na3","b4","c3"],"answer":2,"why":"c3 holds d4 and lets the bishop drop to c2. b4 just loses a pawn."}
 ],
 punish:[
  {"fen":"r1bqkb1r/pp3ppp/4pn2/2pp4/3n4/1P1BPN2/P1P2PPP/RNBQ1RK1 w kq - 0 7","ask":"Black played ...Nxd4. What is the strongest reply?","best":["e3d4"],"before":"r1bqkb1r/pp3ppp/2n1pn2/2pp4/3P4/1P1BPN2/P1P2PPP/RNBQ1RK1 b kq - 2 6","hint":"Recapture and count the pieces.","why":"exd4 wins a knight for a pawn. Your e3 pawn takes back."},
  {"fen":"r1bqk2r/pp3ppp/2n1pn2/2pp4/3P4/2PBPN2/PP1N1PPb/R1BQ1RK1 w kq - 0 8","ask":"Black played ...Bxh2. What is the strongest reply?","best":["f3h2"],"before":"r1bqk2r/pp3ppp/2nbpn2/2pp4/3P4/2PBPN2/PP1N1PPP/R1BQ1RK1 b kq - 4 7","hint":"Take with the piece that covers h2.","why":"Nxh2 wins the bishop. Your f3 knight guards h2, so the sacrifice is empty."},
  {"fen":"r2q1rk1/pp1b1ppp/2nbpn2/2Pp4/8/2PBPN2/PP1N1PPP/R1BQ1RK1 w - - 1 9","ask":"Black played ...Bd7. What is the strongest reply?","best":["c5d6"],"before":"r1bq1rk1/pp3ppp/2nbpn2/2Pp4/8/2PBPN2/PP1N1PPP/R1BQ1RK1 b - - 0 8","hint":"Your c5 pawn is still there.","why":"cxd6 takes the bishop. Black never recaptured on c5, so your pawn goes on."},
  {"fen":"r1bqk2r/pp3ppp/3bpn2/2pp4/3n4/1P1BPN2/PBP2PPP/RN1Q1RK1 w kq - 0 8","ask":"Black played ...Nxd4. What is the strongest reply?","best":["e3d4"],"before":"r1bqk2r/pp3ppp/2nbpn2/2pp4/3P4/1P1BPN2/PBP2PPP/RN1Q1RK1 b kq - 4 7","hint":"Recapture, then look for a check.","why":"exd4 wins the knight. If ...cxd4, Bb5+ first, then your bishop takes d4."},
  {"fen":"r1bq1rk1/pp3ppp/2nb1n2/2Ppp3/8/2PBPN2/PP1N1PPP/R1BQ1RK1 w - - 0 9","ask":"Black played ...e5. What is the strongest reply?","best":["c5d6"],"before":"r1bq1rk1/pp3ppp/2nbpn2/2Pp4/8/2PBPN2/PP1N1PPP/R1BQ1RK1 b - - 0 8","hint":"Take the bigger piece before worrying about the threat.","why":"cxd6 wins the bishop first. If ...e4 forks, Bc2 keeps you ahead."}
 ],
 targets:[
  {"fen":"r1bqkb1r/pp3ppp/2n1pn2/2pp4/3P4/2PBPN2/PP3PPP/RNBQK2R w KQkq - 1 6","ask":"Koltanowski setup: where does your knight go now? Tap the square.","squares":["d2"],"why":"Nbd2. Supports the e4 break."},
  {"fen":"rnbqkb1r/ppp2ppp/4pn2/3p4/3P4/4PN2/PPP2PPP/RNBQKB1R w KQkq - 0 4","ask":"Koltanowski setup: where does your bishop go now? Tap the square.","squares":["d3"],"why":"Bd3. Points at h7."},
  {"fen":"r1bq1rk1/pp3ppp/2n1pn2/2bp4/8/2PBPN2/PP1N1PPP/R1BQ1RK1 w - - 0 9","ask":"Koltanowski setup: where does your pawn go now? Tap the square.","squares":["e4"],"why":"e4. The whole point of the setup."},
  {"fen":"r1b2rk1/pp2qppp/2nbpn2/2pp4/3P4/1P1BPN2/PBPN1PPP/R2Q1RK1 w - - 7 9","ask":"Zukertort with b3: where does your knight go now? Tap the square.","squares":["e5"],"why":"Ne5. A strong outpost, and f4 can back it up later."}
 ],
 setup:{"fen":"rnbqkbnr/ppp1pppp/8/3p4/3P4/8/PPP1PPPP/RNBQKBNR w KQkq - 0 2","pieces":[{"piece":"N","to":"f3"},{"piece":"P","to":"e3"},{"piece":"B","to":"d3"},{"piece":"P","to":"c3"},{"piece":"N","to":"d2"},{"piece":"K","to":"g1"}],"why":"The Colle setup, ready for e4."}
},
jobava:{
 units:[
  {"title":"Against 3...e6: first moves","goal":"play the opening moves of the line \"Against 3...e6\"","line":"Against 3...e6","plies":[1,8]},
  {"title":"Against 3...e6: the setup","goal":"carry on to the end of the line \"Against 3...e6\"","line":"Against 3...e6","plies":[9,14]},
  {"title":"Against ...g6: first moves","goal":"play the opening moves of the line \"Against ...g6\"","line":"Against ...g6","plies":[1,8]},
  {"title":"Against ...g6: the setup","goal":"carry on to the end of the line \"Against ...g6\"","line":"Against ...g6","plies":[9,15]},
  {"title":"The c7 threat: first moves","goal":"play the opening moves of the line \"The c7 threat\"","line":"The c7 threat","plies":[1,8]},
  {"title":"The c7 threat: the setup","goal":"carry on to the end of the line \"The c7 threat\"","line":"The c7 threat","plies":[9,16]}
 ],
 quizzes:[
  {"fen":"rnbqkbnr/ppp1pppp/8/3p4/3P4/8/PPP1PPPP/RNBQKBNR w KQkq - 0 2","ask":"You play Nc3. Why does the knight go to c3 first?","options":["To stop ...Nf6","To support a quick c4","It creates ideas of Nb5 against c7"],"answer":2,"why":"The knight and the f4 bishop can both reach c7."},
  {"fen":"rnbq1rk1/pp2ppbp/5np1/2pp4/3P1B2/2N1PN2/PPP1BPPP/R2QK2R w KQ - 0 7","ask":"You play Ne5. Why Ne5?","options":["To win the c5 pawn","The knight takes a strong central square","To capture on f7 at once"],"answer":1,"why":"d4 and the f4 bishop both support it."},
  {"fen":"rnbqk2r/ppp1ppbp/5np1/3p4/3P1B2/2N1P3/PPP2PPP/R2QKBNR w KQkq - 1 5","ask":"Black fianchettoed with ...Bg7. What is your developing move?","options":["Be2","e4","g4"],"answer":0,"why":"Be2 develops, and h4 can follow. g4 just drops the pawn to ...Bxg4."},
  {"fen":"rnbq1rk1/pp2ppbp/5np1/2pp4/3P1B2/2N1PN2/PPP1BPPP/R2QK2R w KQ - 0 7","ask":"Black played ...c5. Where does your knight go?","options":["Nh4","b4","Ne5"],"answer":2,"why":"Ne5 takes a strong central square. b4 gives away a pawn."}
 ],
 punish:[
  {"fen":"rn1q1rk1/pp1b1ppp/3bpn2/2pp4/3P4/2N1PNB1/PPP1BPPP/R2QK2R w KQ - 2 8","ask":"Black played ...Bd7. What is the strongest reply?","best":["g3d6"],"before":"rnbq1rk1/pp3ppp/3bpn2/2pp4/3P4/2N1PNB1/PPP1BPPP/R2QK2R b KQ - 1 7","hint":"Black's last move cut off a defender.","why":"Bxd6! ...Bd7 blocked Black's queen, so you win it and also attack f8."},
  {"fen":"rnbqk2r/1p3ppp/p3pn2/3p4/5B2/2NBbN2/PPP2PPP/R2QK2R w KQkq - 0 8","ask":"Black played ...Bxe3. What is the strongest reply?","best":["f2e3"],"before":"rnbqk2r/1p3ppp/p3pn2/2bp4/5B2/2NBPN2/PPP2PPP/R2QK2R b KQkq - 1 7","hint":"Recapture so that a rook gains a file.","why":"fxe3 wins a bishop for a pawn and opens the f-file for your rook."},
  {"fen":"rnb1qrk1/ppp1ppbp/5np1/3p4/3P1B2/2N1PN2/PPP1BPPP/R2QK2R w KQ - 5 7","ask":"Black played ...Qe8. What is the strongest reply?","best":["f4c7"],"before":"rnbq1rk1/ppp1ppbp/5np1/3p4/3P1B2/2N1PN2/PPP1BPPP/R2QK2R b KQ - 4 6","hint":"Your f4 bishop has a target.","why":"Bxc7 wins a pawn. The queen left c7 unguarded."},
  {"fen":"rnb2rk1/pp2ppbp/3q1np1/2ppN3/3P1B2/2N1P3/PPP1BPPP/R2QK2R w KQ - 2 8","ask":"Black played ...Qd6. What is the strongest reply?","best":["e5g6"],"before":"rnbq1rk1/pp2ppbp/5np1/2ppN3/3P1B2/2N1P3/PPP1BPPP/R2QK2R b KQ - 1 7","hint":"Your e5 knight can take something.","why":"Nxg6! It hits two things at once. After ...Qb6, Nxe7+ keeps collecting."}
 ],
 targets:[
  {"fen":"rnbqkbnr/ppp1pppp/8/3p4/3P4/8/PPP1PPPP/RNBQKBNR w KQkq - 0 2","ask":"Against 3...e6: where does your knight go now? Tap the square.","squares":["c3"],"why":"Nc3. The knight comes out before c4 or e3."},
  {"fen":"rnbq1rk1/pp2ppbp/5np1/2pp4/3P1B2/2N1PN2/PPP1BPPP/R2QK2R w KQ - 0 7","ask":"Against ...g6: where does your knight go now? Tap the square.","squares":["e5"],"why":"Ne5. A strong central square."},
  {"fen":"rnbqk2r/ppp2ppp/3bpn2/3p4/3P1B2/2N1P3/PPP2PPP/R2QKBNR w KQkq - 1 5","ask":"Against 3...e6: where does your bishop go now? Tap the square.","squares":["g3"],"why":"Bg3. If Black takes, your h-file opens."},
  {"fen":"rnbqk2r/ppp1ppbp/5np1/3p4/3P1B2/2N1P3/PPP2PPP/R2QKBNR w KQkq - 1 5","ask":"Against ...g6: where does your bishop go now? Tap the square.","squares":["e2"],"why":"Be2. Simple development. h4 can follow."}
 ]
},
kia:{
 units:[
  {"title":"Against ...e6: first moves","goal":"play the opening moves of the line \"Against ...e6\"","line":"Against ...e6","plies":[1,8]},
  {"title":"Against ...e6: the setup","goal":"carry on to the end of the line \"Against ...e6\"","line":"Against ...e6","plies":[9,19]},
  {"title":"Against ...Bg4: first moves","goal":"play the opening moves of the line \"Against ...Bg4\"","line":"Against ...Bg4","plies":[1,8]},
  {"title":"Against ...Bg4: the setup","goal":"carry on to the end of the line \"Against ...Bg4\"","line":"Against ...Bg4","plies":[9,19]}
 ],
 quizzes:[
  {"fen":"rnbqk2r/ppp1bppp/4pn2/3p4/8/5NP1/PPPPPPBP/RNBQ1RK1 w kq - 2 5","ask":"You play d3. What does d3 prepare?","options":["The e4 push","Stopping ...c5","A quick c4"],"answer":0,"why":"d3 supports e4."},
  {"fen":"r1bq1rk1/p3bppp/2n1pn2/1ppp4/4P3/3P1NP1/PPPN1PBP/R1BQR1K1 w - - 0 9","ask":"You play e5. What does e5 do?","options":["Wins a piece","Opens the e-file","Gains space and pushes the f6 knight away"],"answer":2,"why":"The knight has to move."},
  {"fen":"r2qk2r/pp1n1ppp/2pb1n2/3pp3/4P1b1/3P1NP1/PPPN1PBP/R1BQ1RK1 w kq - 1 8","ask":"You play h3. Why h3?","options":["To stop the knight coming to g5","It asks the bishop to trade or retreat","To protect the e4 pawn"],"answer":1,"why":"The bishop must decide."},
  {"fen":"r1bq1rk1/p2nbppp/2n1p3/1pppP3/8/3P1NP1/PPPN1PBP/R1BQR1K1 w - - 1 10","ask":"You play Nf1. Why Nf1?","options":["The knight heads towards the kingside","To defend the e5 pawn","To make room for a queenside attack"],"answer":0,"why":"From f1 it can go to h2 or e3."}
 ],
 punish:[
  {"fen":"rn1qkbnr/pp2pppp/8/2pp4/6b1/5NP1/PPPPPPBP/RNBQ1RK1 w kq - 0 5","ask":"Black played ...c5. What is the strongest reply?","best":["f3e5"],"before":"rn1qkbnr/pp2pppp/2p5/3p4/6b1/5NP1/PPPPPPBP/RNBQ1RK1 b kq - 3 4","hint":"Move a knight and see what opens.","why":"Ne5 attacks the g4 bishop and opens your g2 bishop against d5."},
  {"fen":"rnbq1rk1/pp2bppp/4p3/2pp4/4n3/3P1NP1/PPPN1PBP/R1BQ1RK1 w - - 0 8","ask":"Black played ...Nxe4. What is the strongest reply?","best":["d3e4"],"before":"rnbq1rk1/pp2bppp/4pn2/2pp4/4P3/3P1NP1/PPPN1PBP/R1BQ1RK1 b - - 0 7","hint":"Recapture and count the pieces.","why":"dxe4 wins a knight for a pawn. Your d3 pawn takes back."},
  {"fen":"r2q1rk1/pp1n1ppp/2pb1n2/3pp3/4P1b1/3P1NPP/PPPN1PB1/R1BQ1RK1 w - - 1 9","ask":"Black played ...O-O. What is the strongest reply?","best":["h3g4"],"before":"r2qk2r/pp1n1ppp/2pb1n2/3pp3/4P1b1/3P1NPP/PPPN1PB1/R1BQ1RK1 b kq - 0 8","hint":"Black ignored your h-pawn.","why":"hxg4 wins the bishop. Black castled and left it in front of your h-pawn."},
  {"fen":"r2q1rk1/pb2bppp/2n1pn2/1pppP3/8/3P1NP1/PPPN1PBP/R1BQR1K1 w - - 1 10","ask":"Black played ...Bb7. What is the strongest reply?","best":["e5f6"],"before":"r1bq1rk1/p3bppp/2n1pn2/1pppP3/8/3P1NP1/PPPN1PBP/R1BQR1K1 b - - 0 9","hint":"Your e5 pawn is touching something.","why":"exf6 wins the knight. Black developed while your pawn was attacking it."}
 ],
 targets:[
  {"fen":"r1bq1rk1/p3bppp/2n1pn2/1ppp4/4P3/3P1NP1/PPPN1PBP/R1BQR1K1 w - - 0 9","ask":"Against ...e6: where does your pawn go now? Tap the square.","squares":["e5"],"why":"e5. Gains space and chases the knight."},
  {"fen":"rnbqk2r/ppp1bppp/4pn2/3p4/8/5NP1/PPPPPPBP/RNBQ1RK1 w kq - 2 5","ask":"Against ...e6: where does your pawn go now? Tap the square.","squares":["d3"],"why":"d3. Prepares e4."},
  {"fen":"r1bq1rk1/p2nbppp/2n1p3/1pppP3/8/3P1NP1/PPPN1PBP/R1BQR1K1 w - - 1 10","ask":"Against ...e6: where does your knight go now? Tap the square.","squares":["f1"],"why":"Nf1. The knight heads for h2 or e3, and then on to g4."},
  {"fen":"r2q1rk1/pp1n1ppp/2pb1n2/3pp2b/4P3/3P1NPP/PPPN1PB1/R1B1QRK1 w - - 3 10","ask":"Against ...Bg4: where does your knight go now? Tap the square.","squares":["h4"],"why":"Nh4. Aims at f5."},
  {"fen":"r2qk2r/pp1n1ppp/2pb1n2/3pp3/4P1b1/3P1NP1/PPPN1PBP/R1BQ1RK1 w kq - 1 8","ask":"Against ...Bg4: where does your pawn go now? Tap the square.","squares":["h3"],"why":"h3. Ask the bishop to decide."}
 ],
 setup:{"fen":"rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1","pieces":[{"piece":"N","to":"f3"},{"piece":"P","to":"g3"},{"piece":"B","to":"g2"},{"piece":"K","to":"g1"},{"piece":"P","to":"d3"},{"piece":"N","to":"d2"},{"piece":"P","to":"e4"}],"why":"The same setup you will use against many replies."}
},
evans:{
 units:[
  {"title":"Main line 5...Ba5: first moves","goal":"play the opening moves of the line \"Main line 5...Ba5\"","line":"Main line 5...Ba5","plies":[1,8]},
  {"title":"Main line 5...Ba5: the setup","goal":"carry on to the end of the line \"Main line 5...Ba5\"","line":"Main line 5...Ba5","plies":[9,20]},
  {"title":"5...Be7: first moves","goal":"play the opening moves of the line \"5...Be7\"","line":"5...Be7","plies":[1,8]},
  {"title":"5...Be7: the setup","goal":"carry on to the end of the line \"5...Be7\"","line":"5...Be7","plies":[9,19]},
  {"title":"Declined: first moves","goal":"play the opening moves of the line \"Declined\"","line":"Declined","plies":[1,8]},
  {"title":"Declined: the setup","goal":"carry on to the end of the line \"Declined\"","line":"Declined","plies":[9,16]}
 ],
 quizzes:[
  {"fen":"r1bqk1nr/pppp1ppp/2n5/4p3/1bB1P3/5N2/P1PP1PPP/RNBQK2R w KQkq - 0 5","ask":"Black took your b4 pawn. What now?","options":["c3","Bb3","Nc3"],"answer":0,"why":"c3 gains time on the bishop and prepares d4. Nc3 lets ...Bxc3 end your centre."},
  {"fen":"r1bqk1nr/pppp1ppp/1bn5/4p3/1PB1P3/5N2/P1PP1PPP/RNBQK2R w KQkq - 1 5","ask":"Black declined with ...Bb6. How do you keep the pressure on?","options":["Bxf7+","a4","Na3"],"answer":1,"why":"a4 threatens to trap the bishop. Bxf7+ gives a piece for one pawn."},
  {"fen":"r1bqk1nr/1ppp1ppp/pbn5/4p3/PPB1P3/5N2/2PP1PPP/RNBQK2R w KQkq - 0 6","ask":"Black played ...a6 to save the bishop. What now?","options":["Bd5","Nc3","Ng1"],"answer":1,"why":"Nc3 develops and eyes d5. Bd5 drops the b4 pawn to ...Nxb4."},
  {"fen":"r1bqk2r/ppp2ppp/2n5/b2n4/2BP4/5N2/P4PPP/RNBQ1RK1 w kq - 0 10","ask":"Black's knight has recaptured on d5. How do you use the open lines?","options":["Ba3","Bxd5","Ng5"],"answer":0,"why":"Ba3 stops Black castling. Bxd5 just trades off your attacking bishop."},
  {"fen":"r1bqk1nr/ppppbppp/8/n3p3/2BPP3/2P2N2/P4PPP/RNBQK2R w KQkq - 1 7","ask":"Black attacked your bishop with ...Na5. What now?","options":["Bxf7+","Bd5","Be2"],"answer":2,"why":"Be2 keeps the bishop. Bxf7+ looks sharp, but it only loses a piece for a pawn."}
 ],
 punish:[
  {"fen":"r1bqk2r/pppp1ppp/2n2n2/2b1p3/1PB1P3/5N2/P1PP1PPP/RNBQK2R w KQkq - 1 5","ask":"Black played ...Nf6. What is the strongest reply?","best":["b4c5"],"before":"r1bqk1nr/pppp1ppp/2n5/2b1p3/1PB1P3/5N2/P1PP1PPP/RNBQK2R b KQkq - 0 4","hint":"Your b-pawn is touching something.","why":"bxc5 wins the bishop. Black ignored your b4 pawn."},
  {"fen":"r1bqk2r/pppp1ppp/2n2n2/4p3/1bB1P3/2P2N2/P2P1PPP/RNBQK2R w KQkq - 1 6","ask":"Black played ...Nf6. What is the strongest reply?","best":["c3b4"],"before":"r1bqk1nr/pppp1ppp/2n5/4p3/1bB1P3/2P2N2/P2P1PPP/RNBQK2R b KQkq - 0 5","hint":"Your c-pawn is touching something.","why":"cxb4 wins the bishop. Black forgot that c3 was attacking it."},
  {"fen":"r1bqk2r/ppppnppp/1bn5/4p3/PPB1P3/5N2/2PP1PPP/RNBQK2R w KQkq - 1 6","ask":"Black played ...Nge7. What is the strongest reply?","best":["a4a5"],"before":"r1bqk1nr/pppp1ppp/1bn5/4p3/PPB1P3/5N2/2PP1PPP/RNBQK2R b KQkq - 0 5","hint":"Your a-pawn can trap something.","why":"a5! The b6 bishop has nowhere good to go, and Black must give material."},
  {"fen":"r1bqk2r/pppp1ppp/2n4n/b3p3/2BPP3/2P2N2/P4PPP/RNBQK2R w KQkq - 1 7","ask":"Black played ...Nh6. What is the strongest reply?","best":["c1g5"],"before":"r1bqk1nr/pppp1ppp/2n5/b3p3/2BPP3/2P2N2/P4PPP/RNBQK2R b KQkq - 0 6","hint":"A bishop move can gain time on the queen.","why":"Bg5 hits the queen. After ...Ne7, Nxe5 wins a pawn and Bxh6 can follow."},
  {"fen":"r1bqk1nr/ppppb1pp/2n5/4pp2/2BPP3/2P2N2/P4PPP/RNBQK2R w KQkq - 0 7","ask":"Black played ...f5. What is the strongest reply?","best":["f3e5"],"before":"r1bqk1nr/ppppbppp/2n5/4p3/2BPP3/2P2N2/P4PPP/RNBQK2R b KQkq - 0 6","hint":"Take in the centre while the king is airy.","why":"Nxe5 Nxe5 dxe5 wins a centre pawn, and ...f5 has loosened Black's king."}
 ],
 targets:[
  {"fen":"r1bqk1nr/1ppp1ppp/pbn5/4p3/PPB1P3/5N2/2PP1PPP/RNBQK2R w KQkq - 0 6","ask":"Declined: where does your knight go now? Tap the square.","squares":["c3"],"why":"Nc3. Develops with an eye on d5."},
  {"fen":"r1bqk1nr/pppp1ppp/2n5/2b1p3/2B1P3/5N2/PPPP1PPP/RNBQK2R w KQkq - 4 4","ask":"Main line 5...Ba5: where does your pawn go now? Tap the square.","squares":["b4"],"why":"b4. Offers a pawn to deflect the bishop."},
  {"fen":"r1bqk1nr/ppppbppp/8/n3p3/2BPP3/2P2N2/P4PPP/RNBQK2R w KQkq - 1 7","ask":"5...Be7: where does your bishop go now? Tap the square.","squares":["e2"],"why":"Be2. Keeps the bishop safe."},
  {"fen":"r1bqk1nr/pppp1ppp/2n5/4p3/1bB1P3/5N2/P1PP1PPP/RNBQK2R w KQkq - 0 5","ask":"Main line 5...Ba5: where does your pawn go now? Tap the square.","squares":["c3"],"why":"c3. Gains time and prepares d4."},
  {"fen":"r1bqk2r/ppp2ppp/2n5/b2n4/2BP4/5N2/P4PPP/RNBQ1RK1 w kq - 0 10","ask":"Main line 5...Ba5: where does your bishop go now? Tap the square.","squares":["a3"],"why":"Ba3. Stops Black from castling."}
 ]
},
grandprix:{
 units:[
  {"title":"Grand Prix 5.Bb5: first moves","goal":"play the opening moves of the line \"Grand Prix 5.Bb5\"","line":"Grand Prix 5.Bb5","plies":[1,8]},
  {"title":"Grand Prix 5.Bb5: the setup","goal":"carry on to the end of the line \"Grand Prix 5.Bb5\"","line":"Grand Prix 5.Bb5","plies":[9,18]},
  {"title":"Closed Sicilian: first moves","goal":"play the opening moves of the line \"Closed Sicilian\"","line":"Closed Sicilian","plies":[1,8]},
  {"title":"Closed Sicilian: the setup","goal":"carry on to the end of the line \"Closed Sicilian\"","line":"Closed Sicilian","plies":[9,19]}
 ],
 quizzes:[
  {"fen":"r1bqkbnr/pp1ppppp/2n5/2p5/4P3/2N5/PPPP1PPP/R1BQKBNR w KQkq - 2 3","ask":"You play f4. What is f4 for?","options":["To stop ...g6","To get ready to castle long","It takes space and prepares a kingside attack"],"answer":2,"why":"The f-pawn leads the attack."},
  {"fen":"r1bqk1nr/pp1pppbp/2n3p1/2p5/4PP2/2N2N2/PPPP2PP/R1BQKB1R w KQkq - 2 5","ask":"You play Bb5. What is the idea of Bb5?","options":["To win the c5 pawn at once","To trade it for the knight and damage Black's pawns","To stop Black playing ...g6"],"answer":1,"why":"Taking on c6 can leave Black with doubled pawns."},
  {"fen":"r1bqk1nr/pp2ppbp/2np2p1/2p5/4P3/2NP2P1/PPP2PBP/R1BQK1NR w KQkq - 0 6","ask":"You play f4. Why f4 in the closed setup?","options":["It gains space on the kingside","To win a pawn on d6","To stop ...Nge7"],"answer":0,"why":"With the centre closed you can push on the king's side."},
  {"fen":"r1bqk1nr/pp2ppbp/2np2p1/2p5/4P3/2NP2P1/PPP2PBP/R1BQK1NR w KQkq - 0 6","ask":"Black played ...d6. How do you grab space on the kingside?","options":["d4","f4","e5"],"answer":1,"why":"f4 gains space. e5 is premature and Bxe5 wins the pawn."}
 ],
 punish:[
  {"fen":"rnbqkbnr/pp1pp1pp/5p2/2p5/4P3/2N5/PPPP1PPP/R1BQKBNR w KQkq - 0 3","ask":"Black played ...f6. What is the strongest reply?","best":["d1h5"],"before":"rnbqkbnr/pp1ppppp/8/2p5/4P3/2N5/PPPP1PPP/R1BQKBNR b KQkq - 1 2","hint":"Black's f-pawn move opened a check.","why":"Qh5+ g6 Qxc5: the check draws a pawn forward and then your queen takes c5."},
  {"fen":"r1bqk1nr/pp1p1pbp/4p1p1/1Np5/4PP2/5N2/PPPP2PP/R1BQ1RK1 w kq - 0 8","ask":"Black played ...e6. What is the strongest reply?","best":["b5d6"],"before":"r1bqk1nr/pp1pppbp/6p1/1Np5/4PP2/5N2/PPPP2PP/R1BQ1RK1 b kq - 0 7","hint":"Black left a hole. Your knight can reach it.","why":"Nd6+! The knight jumps into the hole with check and forces the king to move."},
  {"fen":"r1bqk1nr/pp2p1bp/5pp1/1NpP4/5P2/5N2/PPPP2PP/R1BQ1RK1 w kq - 0 9","ask":"Black played ...f6. What is the strongest reply?","best":["c2c4"],"before":"r1bqk1nr/pp2ppbp/6p1/1NpP4/5P2/5N2/PPPP2PP/R1BQ1RK1 b kq - 0 8","hint":"Protect the pawn you have won.","why":"c4 holds d5 and gains space. You are a pawn up and Black's king is loose."},
  {"fen":"r1bqk1nr/pp1pppbp/6p1/1Bp5/4PP2/2N2N2/PPnP2PP/R1BQ1RK1 w kq - 0 7","ask":"Black played ...Nxc2. What is the strongest reply?","best":["d1c2"],"before":"r1bqk1nr/pp1pppbp/6p1/1Bp5/3nPP2/2N2N2/PPPP2PP/R1BQ1RK1 b kq - 5 6","hint":"Which piece of yours covers c2?","why":"Qxc2 wins the knight for a pawn. Your queen was guarding c2."}
 ],
 targets:[
  {"fen":"r1bqk1nr/pp2ppbp/2np2p1/2p5/4P3/2NP2P1/PPP2PBP/R1BQK1NR w KQkq - 0 6","ask":"Closed Sicilian: where does your pawn go now? Tap the square.","squares":["f4"],"why":"f4. Grab kingside space."},
  {"fen":"r1bqk1nr/pp1pppbp/2n3p1/2p5/4PP2/2N2N2/PPPP2PP/R1BQKB1R w KQkq - 2 5","ask":"Grand Prix 5.Bb5: where does your bishop go now? Tap the square.","squares":["b5"],"why":"Bb5. Aims to damage Black's pawns."},
  {"fen":"r1bqkbnr/pp1ppppp/2n5/2p5/4PP2/2N5/PPPP2PP/R1BQKBNR b KQkq - 0 3","ask":"Tap the White pawn that has just grabbed kingside space.","squares":["f4"],"why":"The f-pawn is the spearhead of the attack."},
  {"fen":"r1bqk1nr/pp1pppbp/2n3p1/1Bp5/4PP2/2N2N2/PPPP2PP/R1BQK2R b KQkq - 3 5","ask":"Your bishop went to b5. Tap the Black knight it attacks.","squares":["c6"],"why":"Taking on c6 can damage Black's pawns."},
  {"fen":"r1bqk1nr/pp1pppbp/2n3p1/2p5/4P3/2N3P1/PPPP1PBP/R1BQK1NR w KQkq - 2 5","ask":"Black played ...Bg7. Tap the Black bishop that mirrors yours.","squares":["g7"],"why":"Black's bishop on g7 mirrors yours."}
 ]
},
smithmorra:{
 units:[
  {"title":"Accepted: ...d6: first moves","goal":"play the opening moves of the line \"Accepted: ...d6\"","line":"Accepted: ...d6","plies":[1,8]},
  {"title":"Accepted: ...d6: the setup","goal":"carry on to the end of the line \"Accepted: ...d6\"","line":"Accepted: ...d6","plies":[9,19]},
  {"title":"Declined with ...d5: first moves","goal":"play the opening moves of the line \"Declined with ...d5\"","line":"Declined with ...d5","plies":[1,8]},
  {"title":"Declined with ...d5: the setup","goal":"carry on to the end of the line \"Declined with ...d5\"","line":"Declined with ...d5","plies":[9,21]}
 ],
 quizzes:[
  {"fen":"rnbqkbnr/pp1ppppp/8/8/3pP3/8/PPP2PPP/RNBQKBNR w KQkq - 0 3","ask":"You play c3. What does the gambit give you?","options":["An extra pawn after a few moves","It stops Black from castling","Quick development and open lines"],"answer":2,"why":"You are a pawn down and ahead in development."},
  {"fen":"r1bqk2r/pp2bppp/2nppn2/8/2B1P3/2N2N2/PP2QPPP/R1B2RK1 w kq - 4 9","ask":"You play Rd1. Why Rd1?","options":["It prepares long castling","The rook lines up with Black's queen on d8","It defends e4"],"answer":1,"why":"The d-file is half open for you."},
  {"fen":"r1bqk2r/pp2bppp/2nppn2/8/2B1P3/2N2N2/PP2QPPP/R1B2RK1 w kq - 4 9","ask":"Black put the bishop on e7. Which move uses the open file?","options":["Rd1","Bb5","Na4"],"answer":0,"why":"Rd1 lines up with Black's queen. Na4 wanders to the edge and lets Black castle."},
  {"fen":"r3kbnr/pp2pppp/8/1n6/8/2N2P2/PP3P1P/R1B1K2R w KQkq - 0 11","ask":"Black has taken your b5 bishop with the knight. What now?","options":["Be3","f4","Nxb5"],"answer":2,"why":"Nxb5 takes back and threatens Nc7+."}
 ],
 punish:[
  {"fen":"rn1qkbnr/pp1bpppp/8/3P4/3p4/2P5/PP3PPP/RNBQKBNR w KQkq - 1 5","ask":"Black played ...Bd7. What is the strongest reply?","best":["g1f3"],"before":"rnbqkbnr/pp2pppp/8/3P4/3p4/2P5/PP3PPP/RNBQKBNR b KQkq - 0 4","hint":"You do not need a trick. Develop and aim at d4.","why":"Nf3 develops and hits the d4 pawn. Your d5 pawn takes space."},
  {"fen":"r2qkbnr/pp2pppp/2np4/8/2B1P1b1/2N2N2/PP3PPP/R1BQK2R w KQkq - 2 7","ask":"Black played ...Bg4. What is the strongest reply?","best":["c4f7"],"before":"r1bqkbnr/pp2pppp/2np4/8/2B1P3/2N2N2/PP3PPP/R1BQK2R b KQkq - 1 6","hint":"f7 and the loose bishop are linked.","why":"Bxf7+! If ...Kxf7, Ng5+ then Qxg4 regains the piece. You get your pawn back and Black's king is stuck."},
  {"fen":"r3kbnr/pp2pppp/2n5/3q1b2/3P4/5N2/PP3PPP/RNBQKB1R w KQkq - 3 7","ask":"Black played ...Bf5. What is the strongest reply?","best":["b1c3"],"before":"r1b1kbnr/pp2pppp/2n5/3q4/3P4/5N2/PP3PPP/RNBQKB1R b KQkq - 2 6","hint":"Develop with an attack on the queen.","why":"Nc3 hits the queen and develops. After ...Qd6, d5 kicks the knight too."},
  {"fen":"r3kbnr/pp2pppp/2n5/8/3q2b1/2N2N2/PP3PPP/R1BQKB1R w KQkq - 0 8","ask":"Black played ...Qxd4. What is the strongest reply?","best":["f3d4"],"before":"r3kbnr/pp2pppp/2n5/3q4/3P2b1/2N2N2/PP3PPP/R1BQKB1R b KQkq - 4 7","hint":"Your knight can take the queen. Do not worry about yours.","why":"Nxd4 wins the queen. If ...Bxd1, Nxc6 and Nxd1 leave you a piece ahead."},
  {"fen":"rnbqkbnr/pp1pp1pp/5p2/2p5/3PP3/8/PPP2PPP/RNBQKBNR w KQkq - 0 3","ask":"Black played ...f6. What is the strongest reply?","best":["d4c5"],"before":"rnbqkbnr/pp1ppppp/8/2p5/3PP3/8/PPP2PPP/RNBQKBNR b KQkq - 0 2","hint":"Your d-pawn has something to take.","why":"dxc5 wins a pawn. If ...Qa5+ Nc3 Qxc5, Be3 chases the queen and you race ahead."}
 ],
 targets:[
  {"fen":"r3kbnr/pp2pppp/8/1n6/8/2N2P2/PP3P1P/R1B1K2R w KQkq - 0 11","ask":"Declined with ...d5: where does your knight go now? Tap the square.","squares":["b5"],"why":"Nxb5. The knight threatens Nc7+, so your activity makes up for the pawn."},
  {"fen":"r1bqk2r/pp2bppp/2nppn2/8/2B1P3/2N2N2/PP2QPPP/R1B2RK1 w kq - 4 9","ask":"Accepted: ...d6: where does your rook go now? Tap the square.","squares":["d1"],"why":"Rd1. The rook eyes the queen's file."},
  {"fen":"r3kbnr/pp2pppp/8/8/3n4/2N2P2/PP3P1P/R1B1KB1R w KQkq - 0 10","ask":"Declined with ...d5: where does your bishop go now? Tap the square.","squares":["b5"],"why":"Bb5+. Develops with check."},
  {"fen":"rnbqkbnr/pp1ppppp/8/8/3pP3/8/PPP2PPP/RNBQKBNR w KQkq - 0 3","ask":"Accepted: ...d6: where does your pawn go now? Tap the square.","squares":["c3"],"why":"c3. Offers a pawn for open lines."}
 ]
},
bishops:{
 units:[
  {"title":"2...Nf6 3.d3: first moves","goal":"play the opening moves of the line \"2...Nf6 3.d3\"","line":"2...Nf6 3.d3","plies":[1,8]},
  {"title":"2...Nf6 3.d3: the setup","goal":"carry on to the end of the line \"2...Nf6 3.d3\"","line":"2...Nf6 3.d3","plies":[9,17]},
  {"title":"2...Bc5: first moves","goal":"play the opening moves of the line \"2...Bc5\"","line":"2...Bc5","plies":[1,8]},
  {"title":"2...Bc5: the setup","goal":"carry on to the end of the line \"2...Bc5\"","line":"2...Bc5","plies":[9,15]},
  {"title":"2...Nc6: first moves","goal":"play the opening moves of the line \"2...Nc6\"","line":"2...Nc6","plies":[1,8]},
  {"title":"2...Nc6: the setup","goal":"carry on to the end of the line \"2...Nc6\"","line":"2...Nc6","plies":[9,15]}
 ],
 quizzes:[
  {"fen":"rnbqk2r/ppp2ppp/3p1n2/2b1p3/2B1P3/2NP4/PPP2PPP/R1BQK1NR w KQkq - 0 5","ask":"Black played ...d6, holding the bishop on c5. What now?","options":["Bb5+","Na4","Nb5"],"answer":1,"why":"Na4 goes after the strong bishop. Bb5+ just invites ...c6 and gains Black time."},
  {"fen":"r1bqk2r/ppp2ppp/2np1n2/2b1p3/2B1P3/2PP1N2/PP3PPP/RNBQK2R w KQkq - 0 6","ask":"Black played ...d6 in this quiet position. What now?","options":["Bd5","Nh4","O-O"],"answer":2,"why":"Castle first. Nh4 looks aggressive, but ...Ng4 and ...Nxf2 hit back."},
  {"fen":"rnbqkb1r/pppp1ppp/5n2/4p3/2B1P3/8/PPPP1PPP/RNBQK1NR w KQkq - 2 3","ask":"Black played ...Nf6, attacking e4. What now?","options":["d3","Bxf7+","Bd5"],"answer":0,"why":"d3 protects e4. Bxf7+ gives a whole bishop for one pawn."},
  {"fen":"rnbqk2r/pp3ppp/2pb1n2/4p3/4p3/1BNP1N2/PPP2PPP/R1BQK2R w KQkq - 0 7","ask":"Black took your d-pawn with ...dxe4. What now?","options":["Ng5","Nh4","Nd2"],"answer":0,"why":"Ng5 hits f7 and wins the pawn back. Nd2 lets ...exd3 keep the initiative."},
  {"fen":"rnbqk2r/1pp2ppp/1p1p1n2/4p3/2B1P3/3P4/PPP2PPP/R1BQK1NR w KQkq - 0 7","ask":"Black has recaptured on b6. What is the centre break?","options":["Bd5","f4","g4"],"answer":1,"why":"f4 hits e5 now. g4 gives away a pawn to ...Bxg4."}
 ],
 punish:[
  {"fen":"rnbqk2r/pp3ppp/2pb1n2/4p1N1/8/1BNp4/PPP2PPP/R1BQK2R w KQkq - 0 8","ask":"Black played ...exd3. What is the strongest reply?","best":["g5f7"],"before":"rnbqk2r/pp3ppp/2pb1n2/4p1N1/4p3/1BNP4/PPP2PPP/R1BQK2R b KQkq - 1 7","hint":"Your g5 knight has a fork.","why":"Nxf7! It forks queen and rook. After ...Qe7, Qxd3 takes the pawn and Nxh8 follows."},
  {"fen":"r1bqk2r/pppp1ppp/2n4n/2b1p3/2B1P3/2P2N2/PP1P1PPP/RNBQK2R w KQkq - 1 5","ask":"Black played ...Nh6. What is the strongest reply?","best":["d2d4"],"before":"r1bqk1nr/pppp1ppp/2n5/2b1p3/2B1P3/2P2N2/PP1P1PPP/RNBQK2R b KQkq - 0 4","hint":"One pawn move opens two attacks.","why":"d4 attacks the c5 bishop and opens your c1 bishop at h6 to wreck Black's pawns."},
  {"fen":"rn1qkb1r/pp1b1ppp/2p2n2/3pp3/4P3/1B1P1N2/PPP2PPP/RNBQK2R w KQkq - 2 6","ask":"Black played ...Bd7. What is the strongest reply?","best":["f3e5"],"before":"rnbqkb1r/pp3ppp/2p2n2/3pp3/4P3/1B1P1N2/PPP2PPP/RNBQK2R b KQkq - 1 5","hint":"Is Black's e5 pawn guarded?","why":"Nxe5 wins a pawn. ...Bd7 did nothing to defend it."},
  {"fen":"r1bq1rk1/pp1n1ppp/2pb1n2/4p1N1/4N3/1B1P4/PPP2PPP/R1BQK2R w KQ - 1 9","ask":"Black played ...Nbd7. What is the strongest reply?","best":["e4d6"],"before":"rnbq1rk1/pp3ppp/2pb1n2/4p1N1/4N3/1B1P4/PPP2PPP/R1BQK2R b KQ - 0 8","hint":"What did Black's knight move block?","why":"Nxd6 takes the bishop, as ...Nbd7 cut off the queen. Bxf7+ is ready next."},
  {"fen":"rnbqk1nr/pppp2pp/8/2b1pp2/2B1P3/2N5/PPPP1PPP/R1BQK1NR w KQkq - 0 4","ask":"Black played ...f5. What is the strongest reply?","best":["c4g8"],"before":"rnbqk1nr/pppp1ppp/8/2b1p3/2B1P3/2N5/PPPP1PPP/R1BQK1NR b KQkq - 3 3","hint":"Black's king has lost its cover. Trade, then check.","why":"Bxg8 Rxg8 Qh5+: swap on g8 first, then the check wins material."}
 ],
 targets:[
  {"fen":"rnbqkbnr/pppp1ppp/8/4p3/4P3/8/PPPP1PPP/RNBQKBNR w KQkq - 0 2","ask":"2...Nf6 3.d3: where does your bishop go now? Tap the square.","squares":["c4"],"why":"Bc4. Points at f7 straight away."},
  {"fen":"rnbqk2r/pp3ppp/2pb1n2/4p3/4p3/1BNP1N2/PPP2PPP/R1BQK2R w KQkq - 0 7","ask":"2...Nf6 3.d3: where does your knight go now? Tap the square.","squares":["g5"],"why":"Ng5. Hits f7 and wins the pawn back."},
  {"fen":"rnbqk2r/1pp2ppp/1p1p1n2/4p3/2B1P3/3P4/PPP2PPP/R1BQK1NR w KQkq - 0 7","ask":"2...Bc5: where does your pawn go now? Tap the square.","squares":["f4"],"why":"f4. Now the centre break comes."},
  {"fen":"rnbqk2r/ppp2ppp/3p1n2/2b1p3/2B1P3/2NP4/PPP2PPP/R1BQK1NR w KQkq - 0 5","ask":"2...Bc5: where does your knight go now? Tap the square.","squares":["a4"],"why":"Na4. Go after the strong bishop."},
  {"fen":"rnbqkb1r/pppp1ppp/5n2/4p3/2B1P3/8/PPPP1PPP/RNBQK1NR w KQkq - 2 3","ask":"2...Nf6 3.d3: where does your pawn go now? Tap the square.","squares":["d3"],"why":"d3. Protects e4."}
 ]
},
reti:{
 units:[
  {"title":"Against ...d4: first moves","goal":"play the opening moves of the line \"Against ...d4\"","line":"Against ...d4","plies":[1,8]},
  {"title":"Against ...d4: the setup","goal":"carry on to the end of the line \"Against ...d4\"","line":"Against ...d4","plies":[9,17]},
  {"title":"Against ...c6: first moves","goal":"play the opening moves of the line \"Against ...c6\"","line":"Against ...c6","plies":[1,8]},
  {"title":"Against ...c6: the setup","goal":"carry on to the end of the line \"Against ...c6\"","line":"Against ...c6","plies":[9,18]},
  {"title":"Against ...e6: first moves","goal":"play the opening moves of the line \"Against ...e6\"","line":"Against ...e6","plies":[1,8]},
  {"title":"Against ...e6: the setup","goal":"carry on to the end of the line \"Against ...e6\"","line":"Against ...e6","plies":[9,20]}
 ],
 quizzes:[
  {"fen":"rnbqkbnr/ppp1pppp/8/3p4/8/5N2/PPPPPPPP/RNBQKB1R w KQkq - 0 2","ask":"You play c4. What does c4 do?","options":["Challenges the d5 pawn from the side","Stops ...Nf6","Defends the e4 square"],"answer":0,"why":"White chooses the centre later."},
  {"fen":"rn1qkb1r/pp3ppp/2p1pn2/3p1b2/2P5/5NP1/PP1PPPBP/RNBQ1RK1 w kq - 0 6","ask":"You play b3. What is b3 for?","options":["To win the c6 pawn","To stop ...a5","To put the bishop on b2"],"answer":2,"why":"A second long diagonal."},
  {"fen":"rnbqkbnr/ppp1pppp/8/8/2Pp4/5N2/PP1PPPPP/RNBQKB1R w KQkq - 0 3","ask":"You play e3. Why e3?","options":["To stop ...e5 for good","To break up the advanced d4 pawn","To make room to castle long"],"answer":1,"why":"The d4 pawn is challenged at once."},
  {"fen":"rnbqkbnr/ppp1pppp/8/8/2Pp4/5N2/PP1PPPPP/RNBQKB1R w KQkq - 0 3","ask":"Black pushed ...d4. How do you challenge that pawn?","options":["Ng5","Qb3","e3"],"answer":2,"why":"e3 breaks it up. Ng5 moves a developed piece again and ...e5 takes over."}
 ],
 punish:[
  {"fen":"r1bqkbnr/pppnpppp/8/3p4/2P5/5N2/PP1PPPPP/RNBQKB1R w KQkq - 1 3","ask":"Black played ...Nd7. What is the strongest reply?","best":["c4d5"],"before":"rnbqkbnr/ppp1pppp/8/3p4/2P5/5N2/PP1PPPPP/RNBQKB1R b KQkq - 0 2","hint":"Which Black pawn lost its guard?","why":"cxd5 wins a pawn: ...Nd7 blocks Black's queen, so it cannot take back."},
  {"fen":"r1bqkbnr/ppp1pppp/n7/8/2Pp4/4PN2/PP1P1PPP/RNBQKB1R w KQkq - 1 4","ask":"Black played ...Na6. What is the strongest reply?","best":["e3d4"],"before":"rnbqkbnr/ppp1pppp/8/8/2Pp4/4PN2/PP1P1PPP/RNBQKB1R b KQkq - 0 3","hint":"Black's knight went to the edge. Look at d4.","why":"exd4 wins a pawn. The a6 knight does nothing to help."},
  {"fen":"r1bqkb1r/ppp1pppp/2n2n2/8/2PP4/5N2/PP1P1PPP/RNBQKB1R w KQkq - 1 5","ask":"Black played ...Nf6. What is the strongest reply?","best":["d4d5"],"before":"r1bqkbnr/ppp1pppp/2n5/8/2PP4/5N2/PP1P1PPP/RNBQKB1R b KQkq - 0 4","hint":"Your d-pawn can chase a knight.","why":"d5 drives the c6 knight back to b8 and leaves you a pawn up with a big centre."},
  {"fen":"r1bqkb1r/ppp1pppp/5n2/8/2PN4/8/PP1P1PPP/RNBQKB1R w KQkq - 1 6","ask":"Black played ...Nf6. What is the strongest reply?","best":["d4c2"],"before":"r1bqkbnr/ppp1pppp/8/8/2PN4/8/PP1P1PPP/RNBQKB1R b KQkq - 0 5","hint":"How do you keep what you have won?","why":"Nc2! Black did not take back, so step your knight away and stay a piece up."},
  {"fen":"r1b1kb1r/pp2pppp/2p2n2/8/2P5/2NPq3/PP3PPP/R2QKB1R w KQkq - 0 9","ask":"Black played ...Qxe3. What is the strongest reply?","best":["f2e3"],"before":"r1b1kb1r/pp2pppp/2p2n2/8/2Pq4/2NPB3/PP3PPP/R2QKB1R b KQkq - 1 8","hint":"Recapture and count.","why":"fxe3 wins the queen for a bishop. Your f2 pawn takes back."}
 ],
 targets:[
  {"fen":"rnbqkbnr/ppp1pppp/8/3p4/8/5N2/PPPPPPPP/RNBQKB1R w KQkq - 0 2","ask":"Against ...d4: where does your pawn go now? Tap the square.","squares":["c4"],"why":"c4. Challenge d5 from the side."},
  {"fen":"rnbqkbnr/ppp1pppp/8/8/2Pp4/5N2/PP1PPPPP/RNBQKB1R w KQkq - 0 3","ask":"Against ...d4: where does your pawn go now? Tap the square.","squares":["e3"],"why":"e3. Break up the advanced pawn."},
  {"fen":"rnbqkbnr/ppp1pppp/8/3p4/2P5/5N2/PP1PPPPP/RNBQKB1R b KQkq - 0 2","ask":"Tap the Black pawn that c4 challenges.","squares":["d5"],"why":"c4 hits d5 from the side."},
  {"fen":"rnbqkbnr/ppp2ppp/4p3/3p4/2P5/5NP1/PP1PPP1P/RNBQKB1R b KQkq - 0 3","ask":"You played g3. Tap the square your bishop goes to next.","squares":["g2"],"why":"From g2 it looks down the long diagonal."}
 ]
}
};
