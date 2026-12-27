// What each opening is for, in words. Keyed by opening id; `lines` is keyed by the line's index.
// See content/intros/tactics.mjs for the voice and scripts/validate-intros.mjs for the rules.
export default {
 "italian": {
  "idea": "Put your bishop on c4, where it aims at f7, the pawn only the black king guards. Then castle, support the centre with c3 and d3 or d4, and bring the rooks in.",
  "why": "It gives open, natural games where each developing move has an obvious job. It suits anyone learning, because the habits carry into other openings.",
  "spot": [
   "Your bishop on c4 and knight on f3 face a pawn on e5.",
   "Black's f7 pawn is guarded only by the king.",
   "With c3 played, look for the right moment to play d4."
  ],
  "slip": "Attacking f7 with two pieces and forgetting to develop the rest or make your king safe.",
  "keep": "Develop, castle, then open the centre with c3 and d4.",
  "lines": {
   "0": "The slow, safe main line: you support e4, castle and stop Black's pins, leaving a full board with no weaknesses on your side.",
   "1": "You push d4 early and trade a few pieces. You end with an isolated d pawn (one with no friendly pawns beside it) and very active pieces.",
   "2": "Black hits e4 with the knight instead of copying your bishop. You protect it quietly, castle and take some space on the queenside.",
   "3": "Black offers e5 as bait with a knight jump. You trade knights instead of grabbing, and come out ahead in development with a target on d4.",
   "4": "Black wastes a move on h6. You use the free time to open the centre and drive a knight to the edge with e5.",
   "5": "Black defends e5 with f6, which weakens the king. You give up a knight, chase the king with checks and keep the attack going.",
   "6": "Both sides develop, then your knight jumps to g5 and aims at f7. When Black takes on d5 with the knight, you sacrifice on f7 and hunt the exposed king.",
   "7": "Black's queen comes out early. You open the centre with d4, then hit the queen with e5 and again with Bd3.",
   "8": "A trap to know: Black pins your knight and thinks it cannot move. It can: if Black takes your queen, your bishop and two knights give mate.",
   "9": "Black ignores your threat on f7 and attacks f2. You take with the bishop, retreat calmly and finish a pawn ahead.",
   "10": "Black gives a pawn to chase your bishop. You retreat without panic, castle and keep the extra pawn.",
   "11": "Black offers the e5 pawn and hopes for tricks. You trade, guard your king with the bishop and use d4 to shut the attack out.",
   "12": "Black copies you in the Petroff. Your queen attacks the knight on e4, and you finish a pawn ahead with easy development.",
   "13": "Black plays the quiet bishop to e7. You push to d5, gain space and reach a roomy position without any trades."
  }
 },
 "london": {
  "idea": "Build the same shape almost every game: pawn to d4, bishop out to f4, then e3, c3 and knights to d2 and f3. Your centre is hard to shake and attacks can follow.",
  "why": "You reach a position you know whatever Black does, with a safe king. It suits players who prefer plans to memorising long lines.",
  "spot": [
   "Your dark bishop stands on f4 before e3 is played.",
   "Pawns on c3, d4 and e3 form a small pyramid.",
   "Once castled, look for Ne5 and an attack on h7."
  ],
  "slip": "Playing the usual moves without looking, and missing that Black is attacking b2 or your bishop.",
  "keep": "Bishop out first, then build the pyramid and look for Ne5.",
  "lines": {
   "0": "The full set-up against d5 and c5: the pyramid is built, the bishop steps back to g3 and your other bishop aims at h7.",
   "1": "Black's queen hits b2, the pawn your bishop left. You offer a queen trade, then retreat and prepare to push e4.",
   "2": "Black fianchettoes, putting the bishop on the long diagonal from g7. You keep your bishop safe with h3 and close that diagonal with c3.",
   "3": "Black brings the light bishop out as you did. You strike at d5 and b7 and get more space on the queenside.",
   "4": "Black swaps pawns early, which opens the e-file for you. You trade dark bishops and reach a safe, easy position.",
   "5": "Black gives a pawn with e5 and tries tricks on b2. You block with the bishop, develop and chase the queen with your rook.",
   "6": "A trap to know: if the queen grabs b2, you hit d5, then check with bishop and knight and win the rook in the corner.",
   "7": "Black hunts your bishop with a knight and a pawn. You take on d6 and then trap the knight, ending a knight for a pawn ahead.",
   "8": "Black plays f5 to hold e4. You develop normally, contest that square with your bishop and offer a trade that opens your h-file.",
   "9": "Black's knight gets in the way of the c-pawn. You push c4 and pile up on d5 before Black can support it well.",
   "10": "Black strikes with c5 and you push past to d5. You give the b2 pawn for a big centre and an open file for your rook.",
   "11": "Black's bishop attacks your queen. You move it to b3, where it attacks b7, and finish developing with d4 well held."
  }
 },
 "qg": {
  "idea": "Play d4 and then c4, offering a side pawn to pull Black's d-pawn away from the centre. If Black takes it, you win it back and keep more central space.",
  "why": "It gives a long, strategic game with few early tricks. It suits players who like steady pressure more than wild attacks.",
  "spot": [
   "Your pawns stand on d4 and c4 facing a black pawn on d5.",
   "Black must choose to support d5 or take on c4.",
   "Watch for a good moment to push e4."
  ],
  "slip": "Treating the offered pawn as lost and rushing to get it back with the queen.",
  "keep": "Attack d5 from the side, develop, and win any c4 pawn back calmly.",
  "lines": {
   "0": "Black supports d5 with e6. You swap on d5 to fix the pawns, pin the knight and set up pressure with your bishop on d3.",
   "1": "Black takes on c4. You win the pawn back with your bishop and trade queens, keeping a small edge in a calm ending.",
   "2": "The Slav: Black supports d5 with the c-pawn. You stop b5, recover the c4 pawn and keep more space in the centre.",
   "3": "Black tries to hold the c4 pawn with b5. You break the pawn chain and your queen wins a piece on the long diagonal.",
   "4": "Black copies your c-pawn move. You swap on d5, gain time on the black queen and win the pawn back with a knight.",
   "5": "Black develops a knight instead of supporting d5 with a pawn. You take the full centre and recover c4 with your bishop.",
   "6": "Black gives a pawn to plant one on d4. You avoid the e3 trap, stop the bishop check and prepare to develop on g2.",
   "7": "Black lays a trap around your pin. You stay calm with e3, trade on d5 at the right time and finish developing safely.",
   "8": "Black develops the bishop and leaves d5 loose. You take it, give a useful check and come out a pawn ahead.",
   "9": "Black uses a knight to guard d5. You swap, chase that knight and attack b7 while your bishop heads for the long diagonal.",
   "10": "Black accepts a lone d-pawn for free pieces. You put your bishop on g2 and attack that pawn and its defenders.",
   "11": "Black holds the c4 pawn with a bishop. You chase the bishop with your knight and pawn, then win the pawn back ahead in development."
  }
 },
 "ruy": {
  "idea": "Bring the bishop to b5 to press the knight that guards e5. Keep that pressure, castle, support e4 with a rook and prepare the big centre with c3 and d4.",
  "why": "It gives rich games where small gains add up slowly. It suits patient players who already know the Italian and want a deeper test.",
  "spot": [
   "Your bishop stands on b5 or a4, facing the knight on c6.",
   "Taking on c6 matters once e4 is protected.",
   "With c3 and h3 in, look to play d4."
  ],
  "slip": "Taking on c6 too early and expecting to win e5, when Black can get the pawn back.",
  "keep": "Keep the pressure, protect e4, then build the centre with c3 and d4.",
  "lines": {
   "0": "The main road: you retreat the bishop twice, protect e4 with the rook and prepare d4 with a sound, roomy position.",
   "1": "Black counters on e4 and the queens come off. Black loses the right to castle, and you hold a healthy pawn majority on the kingside.",
   "2": "You give the bishop for the knight to double Black's pawns, then trade in the centre, aiming at a good ending.",
   "3": "Black strikes early with f5. Calm development and a few precise knight moves and checks leave the black king stuck in the centre.",
   "4": "Black props e5 up with d6. You open the centre, take on c6 at the right time and keep more space."
  }
 },
 "e5": {
  "idea": "Answer e4 with e5 to claim an equal share of the centre. Then develop knights and bishops, castle, and strike with d5 when your pieces can support it.",
  "why": "It leads to open, instructive games where good development is rewarded. It suits any learner who wants to understand the centre rather than avoid it.",
  "spot": [
   "Your pawn on e5 faces the white pawn on e4.",
   "Check first whether f7 is attacked twice.",
   "When White's pieces are behind, look for d5."
  ],
  "slip": "Forgetting about f7, especially when a white queen or knight joins the bishop on c4.",
  "keep": "Guard e5 and f7, develop, castle, then hit back in the centre.",
  "lines": {
   "0": "A quiet Italian from your side: you copy the good development, castle and keep your bishop safe on a7, where it still points at f2.",
   "1": "White brings the queen out early for a quick mate. You defend e5, block with g6 and develop while the queen keeps moving.",
   "2": "White's knight jumps to g5 and aims at f7. You block with d5, chase the bishop with your knight and give a pawn for a strong initiative.",
   "3": "White opens the centre early. You take, attack e4, pin and then free yourself with d5 into a level game.",
   "4": "You push White's bishop back with a6 and b5, then gain queenside space with your knight and c-pawn.",
   "5": "White plays a quiet knight move. You take on e4, stop the mate on f7, then give up a rook to trap a knight in the corner.",
   "6": "White offers the f-pawn. You decline, keep your bishop on the diagonal that stops castling and finish developing comfortably.",
   "7": "White gives a pawn for a fast attack. You counter in the centre with d5, unpin calmly and get active bishops.",
   "8": "White prepares d4 slowly. You hit e4 at once and trade down to a level, simple position.",
   "9": "A trap to know: if White grabs on d4 with the queen, your queenside pawns roll forward and catch the light bishop.",
   "10": "White's bishop eyes f7. You pin the knight, trade it off and develop safely without falling for the queen sacrifice.",
   "11": "White offers pawns for speed. You hand one back with d5 and then develop with threats against d4.",
   "12": "White's queen comes out early. You gain time against it, pin a knight and aim your rook at e4.",
   "13": "Both sides bring out four knights. You copy sensibly, then give up the bishop to stop a knight landing on d5.",
   "14": "White develops the bishop first. You prepare d5 with c6, push it and reach an even, comfortable middlegame."
  }
 },
 "caro": {
  "idea": "Play c6 and then d5, so that a pawn takes back if White captures. Bring your light bishop outside the pawn chain, then play e6 and break later with c5.",
  "why": "It gives a solid game with few early dangers and a safe king. It suits players who like a firm position and counterattacking later.",
  "spot": [
   "Your pawns on c6 and d5 face White's centre.",
   "Your light bishop needs to get out before e6.",
   "Look for c5 once White's d4 can be attacked."
  ],
  "slip": "Playing e6 before the light bishop is out, which shuts it in behind your pawns.",
  "keep": "c6, d5, bishop out, then e6 and a later c5.",
  "lines": {
   "0": "The classical line: your bishop comes out to f5, survives the chase with h4 and h5, and you finish with no weaknesses.",
   "1": "White pushes to e5. You get the bishop out first, then regroup the knight and keep the bishop safe on h7.",
   "2": "White swaps pawns on d5 and stops your bishop using f5. You bring it to g4 instead and offer to trade White's f4 bishop.",
   "3": "White brings out both knights first. You pin one, trade it and build a solid shell with e6 and Nd7.",
   "4": "White supports e4 with f3. You keep the lines closed with e6, pin a knight and prepare to swap bishops.",
   "5": "White attacks d5 with c4. You develop, leave White with a lone d pawn and play against it.",
   "6": "You prepare the other knight with Nd7, sidestep a mate trap on d6 and trade knights with healthy pawns.",
   "7": "White gives up d4 with a careless bishop move. Your queen takes it, returns home and you stay a pawn ahead.",
   "8": "White plays quietly with d3. You take the centre with d5 and e5 and develop with a full share of space.",
   "9": "White strikes with c4. You trade in the centre, recover the pawn with your knight and leave White's pawns split.",
   "10": "White threatens to chase your bishop with g4. You stop that with h5 and bring the knight to e7.",
   "11": "White plays a sharp g4. You keep the bishop, hit d4 with c5 and meet the h-pawn head on."
  }
 },
 "sicilian": {
  "idea": "Answer e4 with c5, fighting for d4 from the side. Trade that pawn for White's d-pawn, develop, play a6, and then attack on the queenside along the c-file.",
  "why": "It gives unbalanced games where both sides can win. It suits confident players who do not mind defending while they attack.",
  "spot": [
   "White has a pawn on e4 and no pawn on d4.",
   "Your c-file is open for a rook or queen.",
   "Your a6 move makes b5 and e5 possible."
  ],
  "slip": "Pushing pawns on the queenside while the king is still in the centre.",
  "keep": "Trade on d4, develop, castle, and use the c-file and b5.",
  "lines": {
   "0": "White attacks with Be3, f3 and long castling. You take space with e5 and race forward on the queenside with b5.",
   "1": "White plays quietly with Be2. You kick the knight with e5, castle and fight for the d5 square.",
   "2": "White plays c3 to build a centre. You hit e4 with your knight, chip at d4 and e5, and reach an equal game.",
   "3": "White's bishop comes out early. You shut it out with e6, develop and prepare b5.",
   "4": "White's queen attacks c5 early. You develop against it, win the pawn back and finish with an easy game.",
   "5": "White gives a pawn in the Smith-Morra. You take it, set the queen and knights against h2 and spring a mating trap.",
   "6": "White checks with the bishop. You block and trade it, then develop without any trouble.",
   "7": "White prepares f4 and a kingside attack. You fianchetto, blunt the bishop with e6 and take the pawn when it is offered.",
   "8": "White pins your knight with Bg5. You back it up with e6 and Nbd7 and put your queen on the c-file.",
   "9": "White aims a bishop at f7. You block it with e6, gain space with b5 and train your own bishop on e4.",
   "10": "White offers the b-pawn for speed. You take it, strike back with d5 and keep developing with an extra pawn."
  }
 },
 "qgd": {
  "idea": "Meet d4 and c4 by holding d5 with e6. Develop the knight and bishop, castle early, then free your position with c5 or a capture on c4.",
  "why": "It gives a sturdy, sensible game with few tricks against you. It suits players who want safety first and counterplay later.",
  "spot": [
   "Your pawn on d5 is backed by the pawn on e6.",
   "White presses d5 with a knight, a pawn or a bishop.",
   "Look for c5 or dxc4 to free your pieces."
  ],
  "slip": "Never finding a job for the light bishop, which stays stuck behind e6.",
  "keep": "Hold d5, castle, then break free with c5 or dxc4.",
  "lines": {
   "0": "The classical defence: you break the pin, ask the bishop to choose and trade pieces to ease your lack of space.",
   "1": "White plays the London. You challenge the centre with c5 and offer to trade dark bishops.",
   "2": "White's bishop goes to g2. You castle, take on c4 at the right time and place your bishop on the long diagonal.",
   "3": "White swaps on d5. You support d5 with c6, bring a knight to f8 and keep your king very safe.",
   "4": "White plays the quiet Colle. You challenge with c5, develop freely and stop e4 to e5 with your queen.",
   "5": "A trap to know: the pinned knight can still move. You let the queen go, check with the bishop and win a piece.",
   "6": "White gives a pawn for quick development. You take it, guard d5 with c6 and e6, and build a solid wall with an extra pawn.",
   "7": "White develops the knight before the c-pawn. You guard with Nbd7, question the bishop and stay solid.",
   "8": "White builds a wall with f4. You get the light bishop out before e6 and develop comfortably.",
   "9": "White pins early with Bg5. You hit the bishop with your knight, attack b2 and make White double pawns.",
   "10": "White plays Bg5 at once. You question the bishop, attack b2 with your queen and bring your light bishop out.",
   "11": "White swaps early and puts the bishop on f4. You support d5 and get your once shut in bishop out to f5."
  }
 },
 "kid": {
  "idea": "Let White take the centre while you put your bishop on g7 and castle quickly. Then strike with e5, and if the centre locks, push f5 and attack the king.",
  "why": "It gives sharp, double-edged games where you play for a win. It suits brave players who can stay calm with less space.",
  "spot": [
   "Your bishop sits on g7 behind a knight on f6.",
   "White has pawns on c4, d4 and often e4.",
   "Once castled, look for e5, then f5."
  ],
  "slip": "Waiting too long to strike, so White keeps all the space and you have no plan.",
  "keep": "Fianchetto, castle, hit with e5, then push f5.",
  "lines": {
   "0": "The main battle: you strike with e5, White closes the centre, and you reroute your knights to play the f5 break.",
   "1": "White fianchettoes too. You prepare e5 calmly, then use your queen on b6 to press d4 and b2."
  }
 },
 "french": {
  "idea": "Play e6 and then d5, meeting e4 with a firm pawn chain. White often pushes past with e5, so you attack the base at d4 with c5, knights and the queen.",
  "why": "It gives closed positions with clear targets to attack. It suits players who can accept less space at first and strike back patiently.",
  "spot": [
   "Your pawns on e6 and d5 face White's centre.",
   "When White plays e5, the d4 pawn is the base.",
   "Count the attackers and defenders of d4."
  ],
  "slip": "Leaving the light bishop with nothing to do and forgetting to hit d4 while White develops.",
  "keep": "e6, d5, then attack d4 with c5, Nc6 and Qb6.",
  "lines": {
   "0": "White pushes to e5. You aim the c-pawn, knight and queen at d4, then bring the other knight to f5.",
   "1": "White swaps on d5. Your light bishop is free at once and you reach a level, easy game.",
   "2": "The Winawer: you pin the knight, give up your bishop to damage White's pawns and castle with a target on c3.",
   "3": "White plays quietly with d3 and a fianchetto. You take space and start on the queenside with b5.",
   "4": "White develops the knight to d2. You hit d4 at once and get active pieces around an isolated d pawn.",
   "5": "A trap to know: taking on d4 too soon drops your queen. You wait, then take safely and win a pawn.",
   "6": "White forgets to guard b2. Your queen takes it and then more, leaving you a bishop and pawn ahead.",
   "7": "White gives up the centre by trading on d5. You develop freely, damage White's queenside pawns and enjoy a free bishop.",
   "8": "White prepares a3 with the knight on e2. You take on e4, step the bishop back to e7 and then challenge the knight on e4.",
   "9": "White starts with knights. You take the centre, keep your knight safe and attack the pawn chain from its base.",
   "10": "White puts the queen in front of e4. You switch to queenside space, fianchetto and develop behind it."
  }
 },
 "e4kit": {
  "idea": "Start with e4 and have one simple answer ready for each reply: take the centre with d4 where you can, develop your pieces, castle, and use your extra space.",
  "why": "It lets you open the same way every game and still know what to do. It suits players starting out with e4.",
  "spot": [
   "Black's first reply tells you which of your plans to use.",
   "Look for a chance to put a pawn on d4.",
   "A pawn on e5 gives you room on the kingside."
  ],
  "slip": "Playing the Italian moves against every defence without checking what Black is attacking.",
  "keep": "Take the centre, develop, castle, then attack where you have space.",
  "lines": {
   "0": "Against the Sicilian you play c3 and d4. After the trades you hold an isolated d pawn with very active pieces.",
   "1": "Against the French you push e5 and support d4. You keep more space and a safe king.",
   "2": "Against the Caro-Kann you push e5, develop quietly and open the position while Black's king is still central.",
   "3": "Against the Scandinavian you take the pawn, chase the queen and prepare to castle long with pressure on d5.",
   "4": "Against the Pirc you set up Be3, Qd2 and f3, then trade the g7 bishop so Black struggles to castle short.",
   "5": "Black's queen grabs at e4 early. You give the pawn, chase with your knight and gain a big lead in development.",
   "6": "Against the Caro-Kann you bring out both knights, win the bishop pair and castle with a comfortable game.",
   "7": "Black breaks with d5 too early. You take, pin the pawn on e4 and attack it with simple developing moves."
  }
 },
 "scotch": {
  "idea": "Play d4 on move three and take back with the knight. The centre opens at once, your pieces come out freely and your e4 pawn gives you extra space.",
  "why": "It gives open, active games with clear plans and fewer lines to learn than the Ruy Lopez. It suits direct players.",
  "spot": [
   "Your knight lands on d4 after the pawns are swapped.",
   "Count the attackers on your d4 knight each move.",
   "A push to e5 often hits a knight on f6."
  ],
  "slip": "Leaving the knight on d4 short of defenders while Black adds bishop and queen against it.",
  "keep": "Open the centre, guard d4, and push e5 when it gains time.",
  "lines": {
   "0": "Black attacks your knight with bishop and queen. You defend with Be3 and c3 and keep the better centre.",
   "1": "Black hits e4 with a knight. You trade first, push e5 and then drive the knight around with c4.",
   "2": "You bring out the other knight before d4. After trades you pin Black's knight and press the d5 pawn.",
   "3": "Black's queen comes out to grab e4. You give the pawn and get a strong attack on a king stuck in the centre.",
   "4": "Black swaps knights, which puts your queen in the middle. You castle long with more space.",
   "5": "Black props up e5 with d6. You push past to d5, chase the knight and develop with extra room.",
   "6": "Black takes on d4 with the knight first. Your queen reaches the centre and you finish ahead in development.",
   "7": "Black's queen attacks your knight. You swap on c6, protect e4 and castle safely.",
   "8": "Black checks on b4. You block with c3, then trade on b6 and leave Black with doubled pawns.",
   "9": "Black retreats the bishop to b6. You castle long and prepare to roll the kingside pawns.",
   "10": "A deeper version of the knight chase: Black's knight goes to b6 and you guard both pawns with one queen move."
  }
 },
 "vienna": {
  "idea": "Bring the queen's knight to c3 first, then push f4. You aim to open the f-file, punish a capture on f4 with e5, and attack f7.",
  "why": "It gives attacking games that many opponents have not studied. It suits players who like pressure on the king but want a sound start.",
  "spot": [
   "Your knight on c3 guards e4 before f4 is played.",
   "If Black takes on f4, look at e5.",
   "An open f-file points your rook towards f7."
  ],
  "slip": "Pushing f4 without checking for a queen check on h4 against your king.",
  "keep": "Knight to c3, then f4, and keep an eye on Qh4.",
  "lines": {
   "0": "Black answers f4 with d5, the best reply. You trade in the centre and castle into open lines with active pieces.",
   "1": "Black takes on f4. You push e5 and send the knight home. You are far ahead in development, and the f4 pawn is about to fall.",
   "2": "Black develops the queen's knight. You switch to a calm Italian set-up and win the bishop pair.",
   "3": "Black develops the bishop to c5. You play quietly, swap that bishop with your knight and castle.",
   "4": "Black takes your e4 pawn. Your queen threatens mate, wins the pawn back and trades into a level game.",
   "5": "Black goes all in with a queen check. You block, hit the queen repeatedly and catch a bishop that strays.",
   "6": "You bring the queen to g4 and then f3, lining it up with the bishop against f7.",
   "7": "Black only holds e5 with d6. You take the centre with d4 and castle long with a rook on the open file.",
   "8": "You push f4 against d6, pin the knight that guards e5 and protect e4.",
   "9": "Black takes on e4 and develops a knight. You pin it, chase the other knight and open lines for your pieces.",
   "10": "Black pins your knight with a bishop. You support it, take back with the d-pawn to open lines and prepare to castle long."
  }
 },
 "kingsgambit": {
  "idea": "Push f4 on move two, offering the pawn to pull Black's e-pawn away. Then develop fast, take the centre with d4 and attack along the open f-file.",
  "why": "It gives wild, tactical games and teaches the value of time. It suits adventurous players who do not mind being a pawn down.",
  "spot": [
   "Black's pawn has captured on f4.",
   "Your f3 knight stops the queen check on h4.",
   "After castling, your rook points down the f-file."
  ],
  "slip": "Grabbing the pawn back slowly and forgetting that your own king is now more open.",
  "keep": "Stop Qh4, take the centre and develop fast.",
  "lines": {
   "0": "Black keeps the pawn with g5. You break the pawn chain with h4, jump to e5 and aim the bishop at f7.",
   "1": "Black gives the pawn back with d5. You castle, build a broad centre and get ready to collect the f4 pawn.",
   "2": "Black declines with a bishop to c5. You leave e5 alone at first, then build the centre with c3 and d4."
  }
 },
 "english": {
  "idea": "Open with c4 to control d5 from the side, put your bishop on g2 and choose where your centre pawns go only after seeing what Black does.",
  "why": "It gives a slower game where plans matter more than early tactics. It suits players who like to steer and squeeze.",
  "spot": [
   "Your pawn on c4 and knight on c3 both watch d5.",
   "The g2 bishop looks along the long diagonal.",
   "Look for b4 to gain queenside space."
  ],
  "slip": "Making natural moves without watching the centre, so Black takes all of it for free.",
  "keep": "Control d5, fianchetto, castle, then expand on the queenside.",
  "lines": {
   "0": "Black plays e5, giving a Sicilian with colours swapped. You have the extra move and prepare b4.",
   "1": "Both sides use the c-pawn. You trade on d5, bring the bishop to g2 and route a knight towards c4.",
   "2": "Black sets up with e6 and d5. You fianchetto both bishops and stay flexible about the centre."
  }
 },
 "catalan": {
  "idea": "Play d4 and c4 as in the Queen's Gambit, but put your light bishop on g2. It presses d5 and the queenside from afar for the whole game.",
  "why": "It gives lasting, quiet pressure with a safe king. It suits patient players who are happy to lend a pawn for a while.",
  "spot": [
   "Your bishop on g2 faces Black's pawn on d5.",
   "If c4 is taken, plan to win it back with Qc2.",
   "Later, look for the e4 push."
  ],
  "slip": "Trading off the g2 bishop for nothing, which removes the point of the opening.",
  "keep": "Bishop to g2, castle, recover c4, then press.",
  "lines": {
   "0": "Black takes on c4. You castle, win the pawn back with your queen and get ready to pressure the c-file.",
   "1": "Black keeps d5 solid. You protect c4, push e4 and then e5 to gain space and drive the knight back."
  }
 },
 "scandi": {
  "idea": "Hit e4 at once with d5 and take back with the queen. Move the queen to safety on a5, get the light bishop out, then build a wall with c6 and e6.",
  "why": "It gives the same set-up in most games, so there is little to remember. It suits players who want a simple answer to e4.",
  "spot": [
   "Your queen usually steps to a5 when a knight attacks it.",
   "Your light bishop goes to f5 or g4 before e6.",
   "A c6 pawn gives your queen a way back."
  ],
  "slip": "Leaving the queen where White can attack it again and again while developing.",
  "keep": "Queen safe, bishop out, then c6 and e6.",
  "lines": {
   "0": "The main line: queen to a5, bishop to f5, then c6, e6 and Nbd7 for a solid, healthy position.",
   "1": "White delays Nc3. You pin the knight, castle long and strike with e5 while the white king is still central.",
   "2": "White pushes past to e5. Your bishop gets out freely and you attack the pawn chain with c5 and Qb6.",
   "3": "White develops the knight instead of taking. You trade on e4, then develop quietly with a safe king.",
   "4": "White aims the bishop at f7. You tuck the queen back, pin, trade and finish developing solidly.",
   "5": "White gives a pawn for speed. You take it, retreat the queen and stop a knight jump to b5, staying a pawn up."
  }
 },
 "dragon": {
  "idea": "In the Sicilian, put your bishop on g7 so it looks across the whole board. Castle, develop a knight to c6 and attack on the queenside with a rook on c8.",
  "why": "It gives very sharp games with attacks on both wings. It suits players who enjoy a race and are willing to learn its dangers.",
  "spot": [
   "Your bishop on g7 points along the long diagonal.",
   "The half-open c-file is waiting for your rook.",
   "If White castles long, speed matters most."
  ],
  "slip": "Defending slowly when White castles long, instead of getting your own attack going first.",
  "keep": "Bishop to g7, castle, then attack down the c-file.",
  "lines": {
   "0": "White castles long to attack you. You develop, put a rook on c8 and send a knight towards c4.",
   "1": "White plays quietly and castles short. You press d4, use your light bishop on e6 and enjoy a safe position."
  }
 },
 "slav": {
  "idea": "Meet d4 and c4 by supporting d5 with the c-pawn. Your light bishop stays free, so you can take on c4 at a good moment and bring it to f5.",
  "why": "It gives a very solid game where all your pieces find squares. It suits players who like a firm structure without weaknesses.",
  "spot": [
   "Your pawns on c6 and d5 hold the centre.",
   "Look for dxc4 once White has developed the knight.",
   "Get the bishop to f5 or g4 before e6."
  ],
  "slip": "Trying to keep the c4 pawn for ever and falling behind in development.",
  "keep": "c6 holds d5, bishop out, then e6.",
  "lines": {
   "0": "The main line: you take on c4, bring the bishop to f5, then add e6 and Bb4 and develop everything.",
   "1": "White swaps on d5 and the pawns match. You develop actively and trade off White's best bishops."
  }
 },
 "nimzo": {
  "idea": "After d4 and c4, pin the knight on c3 with your bishop. A pinned piece cannot move without exposing what is behind it, so White struggles to play e4.",
  "why": "It fights for the centre with pieces and often damages White's pawns. It suits flexible players who enjoy positional targets.",
  "spot": [
   "Your bishop on b4 pins the knight to the king or queen.",
   "White wants e4, so keep count of that square.",
   "Doubled c-pawns make a lasting target."
  ],
  "slip": "Trading the bishop for the knight without getting damaged pawns or time in return.",
  "keep": "Pin on b4, control e4, then hit with d5 or c5.",
  "lines": {
   "0": "White plays e3. You castle, strike with d5 and c5 and develop flexibly behind them.",
   "1": "White uses the queen to avoid doubled pawns. You trade on c3, then use your lead in development to open the game.",
   "2": "White plays Nf3 first, so there is no pin. You switch to d5 and Be7, then break with c5."
  }
 },
 "dutch": {
  "idea": "Answer d4 with f5 to control e4 from the first move. Develop the knight, castle, and later use the queen and an e5 break to press the kingside.",
  "why": "It gives unbalanced games with attacking chances from the start. It suits bold players who look after their own king.",
  "spot": [
   "Your pawn on f5 and knight on f6 watch e4.",
   "Your queen can travel by e8 to h5.",
   "Check the diagonal towards your king after moving the f-pawn."
  ],
  "slip": "Forgetting that f5 loosens your own king, and allowing checks or an open diagonal against it.",
  "keep": "Control e4, castle quickly, and mind your king.",
  "lines": {
   "0": "The Leningrad: you fianchetto on g7, castle and bring the queen to e8 to support e5.",
   "1": "The Stonewall: pawns on light squares give you a firm grip on e4, with your bishop active on d6."
  }
 },
 "flank": {
  "idea": "When White starts with c4, Nf3, b3, f4 or g3, take space with a centre pawn or two, develop naturally and castle. You need no special tricks.",
  "why": "It gives you a healthy centre against unusual starts. It suits players who want familiar ideas instead of memorising another system.",
  "spot": [
   "White has not put a pawn on e4 or d4 yet.",
   "An open square in the centre is yours to take.",
   "A white bishop on a long diagonal can be blunted by a pawn."
  ],
  "slip": "Relaxing because the opening looks harmless, and letting White take the centre later for free.",
  "keep": "Take the centre, develop, castle, and keep your pawns supported.",
  "lines": {
   "0": "Against c4 you play e5 and d5, then retreat the knight safely. It is a Sicilian with colours reversed.",
   "1": "Against Nf3 and g3 you blunt the bishop with c6 and reach a full centre with d5 and e5.",
   "2": "Against Nf3 and c4 you hold d5 as in the Queen's Gambit Declined and contest the long diagonal.",
   "3": "Against b3 you take the centre with e5 and d5 and keep it strong with f6.",
   "4": "Against f4 you play d5 and put your bishop on g7 to fight for e5.",
   "5": "Against g3 you take two centre pawns and develop behind them with no trouble."
  }
 },
 "pirc": {
  "idea": "Let White build a centre while you play d6, Nf6 and g6, putting the bishop on g7. After castling, hit back with e5 or c5.",
  "why": "It gives a flexible, counterattacking game. It suits players who are comfortable with less space and know when to strike.",
  "spot": [
   "Your pawns on d6 and g6 with a knight on f6.",
   "White has two or three pawns in the centre.",
   "Look for e5 or c5 before White expands."
  ],
  "slip": "Developing quietly without ever striking at the centre, so White just rolls forward.",
  "keep": "Fianchetto, stay flexible, then hit with e5 or c5.",
  "lines": {
   "0": "The classical line: you castle, prepare with c6 and Nbd7, and break with e5 to get a full share of the centre.",
   "1": "White pushes hard with f4 and e6. Careful trades win the piece back and leave you pressing the white queen.",
   "2": "White plans Bh6 to trade your bishop. You start on the queenside, strike with e5 and keep your king flexible."
  }
 },
 "modern": {
  "idea": "Play g6 and Bg7 first and decide about the centre later. Your bishop presses d4 from a distance while you choose between c5, e5 or a queenside push.",
  "why": "It gives slow, flexible games that avoid much theory. It suits patient players who do not mind White having more space.",
  "spot": [
   "Your bishop on g7 aims at d4.",
   "Your king's knight has not moved yet.",
   "Look for c5 once White supports the centre."
  ],
  "slip": "Making too many pawn moves on the side and falling badly behind in development.",
  "keep": "Bishop to g7 first, then challenge the centre.",
  "lines": {
   "0": "White sets up Be3 and Qd2. You expand with a6 and b5 and put both bishops on long diagonals.",
   "1": "White supports d4 with c3. You develop, castle and then strike at d4 with c5."
  }
 },
 "alekhine": {
  "idea": "Attack e4 with Nf6 and invite White to chase the knight with pawns. Those pawns go far forward, and you then attack them with d6 and your pieces.",
  "why": "It gives lively games where White has space and you have targets. It suits counterattackers who keep an eye on their knight.",
  "spot": [
   "White's pawn has pushed to e5.",
   "Your knight stands on d5 or b6.",
   "Hit the front pawn with d6 at once."
  ],
  "slip": "Letting the chased knight run out of safe squares, or forgetting to hit the pawns.",
  "keep": "Let them advance, then break the front pawn with d6.",
  "lines": {
   "0": "You swap on e5, support your knight on d5, bring the bishop out and offer to trade White's strong knight.",
   "1": "White plays c4 and swaps on d6. You fianchetto, strike with e5 and reach a level ending with a strong bishop."
  }
 },
 "philidor": {
  "idea": "Hold e5 with the pawn on d6, develop the knights and bishop behind it and castle. Later take queenside space with c6 and b6 or b5.",
  "why": "It gives a tough, compact position that is hard to break. It suits players who prefer defence and slow counterplay.",
  "spot": [
   "Your pawns stand on d6 and e5.",
   "Start with Nf6 to steer past early tricks.",
   "Watch f7 when a white bishop sits on c4."
  ],
  "slip": "Playing loose pawn moves near your king while White's bishop is aimed at f7.",
  "keep": "Hold e5, develop quietly and castle early.",
  "lines": {
   "0": "The solid set-up: knight to d7, bishop to e7, castle, then c6 to keep White's pieces off b5 and d5.",
   "1": "White swaps into an early queen trade. Your king is safe in the centre and your pawns cover the important squares.",
   "2": "You give up the centre to free your pieces, pressure e4 with your rook and kick the knight with c5."
  }
 },
 "petroff": {
  "idea": "Answer the attack on e5 by attacking e4. When White takes first, play d6 to chase the knight away before you take on e4.",
  "why": "It gives steady, symmetrical games that are hard to lose. It suits players who want safety against e4 e5.",
  "spot": [
   "Both king's knights are attacking a centre pawn.",
   "After Nxe5, look for d6 before anything else.",
   "Check the e-file for a queen or rook."
  ],
  "slip": "Taking on e4 at once after Nxe5, which lets the queen pin your knight and win material.",
  "keep": "d6 first, then take on e4.",
  "lines": {
   "0": "The classical line: you win the pawn back, support the knight with d5 and develop actively with a safe king.",
   "1": "White trades your knight on c3. You block the e-file with your bishop and get ready to castle long.",
   "2": "White plays d4 instead of taking. You keep your knight on e4, trade off White's and hold d5 with c6."
  }
 },
 "accdragon": {
  "idea": "Play c5, Nc6 and g6 without moving the d-pawn first. Your bishop goes to g7 early, and you can sometimes push d5 in a single move.",
  "why": "It gives active piece play with a sound structure. It suits players who like the Dragon but want to avoid its sharpest attacks.",
  "spot": [
   "Your bishop on g7 bears down on d4.",
   "Your d-pawn is still waiting on d7.",
   "Watch c4, where White likes a bishop or a pawn."
  ],
  "slip": "Moving the d-pawn on autopilot and losing the chance to play d5 in one go.",
  "keep": "Fianchetto early, press d4 and watch for d5.",
  "lines": {
   "0": "White puts a bishop on c4. You castle, settle with d6, trade on d4 and push b5 on the queenside.",
   "1": "White clamps d5 with c4. You ease your cramped position by trading pieces and placing your bishop on c6."
  }
 },
 "sveshnikov": {
  "idea": "In the Sicilian, push e5 to chase the knight and take space. You leave a weak square on d5, and in return get active pieces and often two bishops.",
  "why": "It gives sharp, theory-heavy games full of fighting chances. It suits ambitious players who are willing to memorise and calculate.",
  "spot": [
   "Your e5 pawn has kicked the knight from d4.",
   "The square d5 has no pawn of yours to guard it.",
   "Look for a6, b5 and f5."
  ],
  "slip": "Worrying about doubled pawns and playing passively instead of using your bishops and f5.",
  "keep": "Chase the knights, then strike with f5.",
  "lines": {
   "0": "White takes on f6 and doubles your pawns. You use the spare f-pawn to challenge e4 straight away.",
   "1": "White plants a knight on d5. You offer to trade it, keep the dark bishop active and play on the queenside."
  }
 },
 "winawer": {
  "idea": "In the French, pin the c3 knight with Bb4. Give up that bishop to double White's pawns, then attack d4 and the weakened queenside.",
  "why": "It gives unbalanced games where both sides have real chances. It suits players who like clear structural targets and some risk.",
  "spot": [
   "White has pushed e5 and you have hit back with c5.",
   "White has doubled pawns on the c-file.",
   "Check your kingside when the white queen heads to g4."
  ],
  "slip": "Giving up the dark bishop and then forgetting that the squares around your king are weaker.",
  "keep": "Damage the pawns, hit d4, and look after your king.",
  "lines": {
   "0": "White develops quietly with Nf3. You swap off your bad light bishop with Ba6 and regroup the knight.",
   "1": "White's queen attacks your king's side. You castle, block with a knight and counter on the queenside with c4."
  }
 },
 "qga": {
  "idea": "Take the c4 pawn to open lines for your pieces. Do not try to keep it. Develop, hit the centre with c5 or e5 and expand with a6 and b5.",
  "why": "It gives free, open piece play. It suits players who want activity and dislike being cramped against d4.",
  "spot": [
   "White's c-pawn has gone and d4 can be attacked.",
   "Look for c5 or e5 as soon as it works.",
   "Your a6 move prepares b5 against the bishop."
  ],
  "slip": "Holding on to the c4 pawn with b5 too early and losing material or time.",
  "keep": "Take, give it back, and strike at d4.",
  "lines": {
   "0": "The classical line: you strike with c5, expand with a6 and b5 and put the bishop on b7.",
   "1": "White grabs the whole centre. You hit it with e5 at once, trade bishops and prepare to castle long.",
   "2": "White plays a small e3 move. You answer with e5 and reach a simple, level position."
  }
 },
 "semislav": {
  "idea": "Support d5 with both c6 and e6, forming a small triangle. Later take on c4, push b5 with gain of time and free yourself with c5 or e5.",
  "why": "It gives a very firm position that can turn sharp. It suits players who like to defend first and then explode.",
  "spot": [
   "Your pawns on c6, d5 and e6 form a triangle.",
   "Wait for White's bishop to move before taking c4.",
   "Your light bishop belongs on b7."
  ],
  "slip": "Staying passive inside the triangle and never playing the c5 or e5 break.",
  "keep": "Hold the triangle, take on c4, then b5 and c5.",
  "lines": {
   "0": "The Meran: you take on c4, gain time with b5, bring the bishop to b7 and break with c5.",
   "1": "White uses the queen to support e4. You castle first, then take on c4 and follow the same queenside plan."
  }
 },
 "grunfeld": {
  "idea": "Fianchetto on g7 and strike with d5, letting White build a large centre. Then attack it with c5, your bishop, knights and queen.",
  "why": "It gives energetic games where you play against the centre. It suits active players who are happy to calculate.",
  "spot": [
   "White has pawns on d4 and often e4.",
   "Your g7 bishop looks through to d4.",
   "Play c5 to hit the centre from the side."
  ],
  "slip": "Giving White the big centre and then never attacking it.",
  "keep": "Let them build it, then hit it with c5.",
  "lines": {
   "0": "The exchange line: you trade knights, strike with c5 and win the a2 pawn, though White gets active pieces for it.",
   "1": "White's queen comes to b3. You chase it with a6 and b5 and offer a pawn for lively play."
  }
 },
 "qid": {
  "idea": "When White plays Nf3 before Nc3, play b6 and put your bishop on b7 or a6. It watches e4 and c4 from the side.",
  "why": "It gives calm, sound games with little early risk. It suits players who like piece control more than pawn fights.",
  "spot": [
   "Your light bishop has a home on b7 or a6.",
   "Keep count of the e4 square.",
   "A d5 or c5 break frees you when ready."
  ],
  "slip": "Letting White play e4 for free after all your effort to control it.",
  "keep": "Bishop to b7 or a6, watch e4, castle, then break.",
  "lines": {
   "0": "White fianchettoes. You attack c4 with Ba6, draw a bishop to a worse square and support d5.",
   "1": "White plays a3 to stop your check. You hold e4 with d5, trade knights and strike back with c5."
  }
 },
 "benoni": {
  "idea": "Answer d4 and c4 with c5, then break up the pawn on d5 with e6. White gets more centre pawns, while you get the queenside majority and active pieces.",
  "why": "It gives tense, lopsided games with winning chances for both. It suits risk takers who enjoy an open e-file.",
  "spot": [
   "White's pawn has reached d5.",
   "You have an open e-file for your rook.",
   "Your queenside pawns want to push with b5."
  ],
  "slip": "Sitting still, so that White's central pawns advance before your b5 push arrives.",
  "keep": "Rook to e8, bishop on g7, then push b5.",
  "lines": {
   "0": "The classical line: you fianchetto, pressure e4 with the rook and send a knight by a6 to c7 to support b5.",
   "1": "White fianchettoes too. You use a6 and Re8, then a knight to d7, preparing b5."
  }
 },
 "budapest": {
  "idea": "Play e5 against d4 and c4, then chase the pawn with Ng4. You usually win it back while developing quickly with Nc6 and a bishop check.",
  "why": "It gives a tactical game that can surprise d4 players early. It suits players who like activity, though best defence keeps White slightly better.",
  "spot": [
   "White has taken on e5.",
   "Your knight on g4 attacks that pawn.",
   "Look for a bishop check on b4."
  ],
  "slip": "Attacking before the pawn is regained, with too few pieces developed.",
  "keep": "Win the e5 pawn back with pieces, then keep developing.",
  "lines": {
   "0": "White defends with Bf4. You pile up on e5, win the pawn back and finish developing with a sound position.",
   "1": "White defends with Nf3. Your bishop on c5 shuts in White's dark bishop and you regain the pawn easily."
  }
 },
 "albinbeat": {
  "idea": "When Black meets the Queen's Gambit with e5, take it and develop with Nf3 and g3. Black's pawn on d4 can then be pressured while you stay a pawn up.",
  "why": "It takes the sting out of a tricky gambit. It suits Queen's Gambit players who want a calm, clear answer.",
  "spot": [
   "Black's pawn has advanced to d4.",
   "Keep e3 back, as it walks into a trap.",
   "Your bishop goes to g2 on the long diagonal."
  ],
  "slip": "Playing e3 early to remove the d4 pawn and running into a bishop check with nasty tactics.",
  "keep": "No early e3. Develop with Nf3, g3 and Bg2.",
  "lines": {
   "0": "The main line: you fianchetto, support c4 with the knight and castle a pawn ahead with a safe king.",
   "1": "You first stop the bishop check with a3, then fianchetto and develop a bishop with a threat to the queen."
  }
 },
 "colle": {
  "idea": "Set up with d4, Nf3, e3, Bd3 and Nbd2, then castle and push e4. That break opens your bishops towards Black's king.",
  "why": "It gives a safe, easy set-up with one clear plan. It suits players who want to know what they are doing without much study.",
  "spot": [
   "Your bishop on d3 points at h7.",
   "Your knight on d2 supports the e4 push.",
   "Play e4 only when your king is castled."
  ],
  "slip": "Making the set-up and then never pushing e4, so the game drifts.",
  "keep": "Set up, castle, break with e4, then look at h7.",
  "lines": {
   "0": "The main set-up with c3: you swap on c5 to clear the way, push e4 and support it with the queen.",
   "1": "The version with b3: your second bishop goes to b2 and your knight lands on e5."
  }
 },
 "jobava": {
  "idea": "Play d4, Nc3 and Bf4. The bishop eyes c7, and the knight can jump to b5 to attack it too, while e3, Nf3 and sometimes Ne5 complete the set-up.",
  "why": "It keeps the easy London shape but creates earlier threats. It suits players who want something sharper with little theory.",
  "spot": [
   "Your knight stands on c3 in front of the c-pawn.",
   "Check whether Nb5 can hit c7.",
   "Against g6, think about pushing the h-pawn."
  ],
  "slip": "Jumping to b5 when Black can chase the knight away and gain time.",
  "keep": "Nc3 and Bf4, then look for chances against c7.",
  "lines": {
   "0": "Black plays e6 and offers a bishop trade. You step back to g3 and develop with a level, easy game.",
   "1": "Black fianchettoes. You develop quietly, plant a knight on e5 and keep long castling possible.",
   "2": "Black stops the knight jump to b5 with a6. You trade on c5 to open lines, castle and plan e4."
  }
 },
 "kia": {
  "idea": "Use one set-up: Nf3, g3, Bg2, castle, d3, Nbd2 and then e4. A later e5 gains space and your pieces swing towards Black's king.",
  "why": "It lets you play the same plan against many replies. It suits players who like to learn ideas rather than move orders.",
  "spot": [
   "Your bishop sits on g2 behind the knight.",
   "A knight on d2 supports the e4 push.",
   "After e5, look for Nf1 and a kingside attack."
  ],
  "slip": "Pushing forward on autopilot while Black's queenside attack is already landing.",
  "keep": "Set up, castle, play e4, then attack the kingside.",
  "lines": {
   "0": "Against e6 you push e4 and e5, then reroute a knight by f1 towards the black king.",
   "1": "Against an early Bg4 you play e4, step out of the pin and aim a knight at f5."
  }
 },
 "evans": {
  "idea": "From the Italian, push b4 and offer the pawn to pull the bishop away. Then play c3 and d4 with gain of time and attack before Black settles.",
  "why": "It gives fierce attacking games and teaches what initiative means, which is making threats the other side must answer. It suits fearless players.",
  "spot": [
   "Black's bishop has taken on b4.",
   "Play c3 to hit it and prepare d4.",
   "Look for a queen or bishop on the f7 diagonal."
  ],
  "slip": "Giving the pawn and then playing slow moves, so the compensation disappears.",
  "keep": "Give b4, then c3 and d4 at once.",
  "lines": {
   "0": "The bishop drops to a5. You build the centre, open lines and use Ba3 to stop Black castling.",
   "1": "The bishop goes back to e7. You strike in the centre and win the pawn back with your queen.",
   "2": "Black refuses the pawn. You gain queenside space, jump to d5 and reach a level position with room."
  }
 },
 "grandprix": {
  "idea": "Against the Sicilian, keep d4 at home. Play Nc3, then f4 or g3, develop the bishop and castle, and aim your pieces at the black king.",
  "why": "It avoids the main Sicilian lines and gives clear attacking plans. It suits players who prefer ideas to heavy theory.",
  "spot": [
   "Black has answered e4 with c5.",
   "Your knight is on c3 and no pawn goes to d4.",
   "Look for f4 and pressure on the kingside."
  ],
  "slip": "Attacking with f5 or the queen before the other pieces are developed.",
  "keep": "Nc3, develop, castle, then advance on the kingside.",
  "lines": {
   "0": "With f4 and Bb5 you let Black swap a knight for your bishop, then settle into a sharp but roughly level middlegame.",
   "1": "With g3 you develop slowly and safely, adding f4 for kingside space before meeting the knight on d4."
  }
 },
 "smithmorra": {
  "idea": "Against the Sicilian, play d4 and c3, giving a pawn. In return you get fast development, a bishop on c4 and open c and d files for your rooks.",
  "why": "It gives attacking chances where one careless move can cost Black. It suits players who like initiative more than material.",
  "spot": [
   "Black has taken on d4 and you offer c3.",
   "Your rooks belong on the c and d files.",
   "Your bishop on c4 watches f7."
  ],
  "slip": "Attacking with two pieces only, before both rooks have joined.",
  "keep": "Develop everything fast, then use the open files.",
  "lines": {
   "0": "Black accepts and plays d6. You set up with Bc4, Qe2 and a rook on d1 for long-lasting pressure.",
   "1": "Black declines with d5. After trades you check with the bishop and your active knight makes up for the pawn."
  }
 },
 "bishops": {
  "idea": "Put your bishop on c4 on move two. Protect e4 with d3, develop the knights next and keep the option of pushing f4 later.",
  "why": "It reaches sensible positions while avoiding the Petroff Defence. It suits players who like the Italian and want more choice.",
  "spot": [
   "Your bishop on c4 aims at f7 early.",
   "No knight on f3 yet, so f4 is possible.",
   "Keep b3 free as a retreat for the bishop."
  ],
  "slip": "Forgetting e4 while looking at f7, and dropping that pawn to a knight.",
  "keep": "Guard e4 with d3, then develop the knights.",
  "lines": {
   "0": "Black prepares d5. You retreat the bishop, then jump to g5 with the knight, aiming at f7, and win the pawn back.",
   "1": "Black develops the bishop to c5. You swap it off with your knight and then break with f4.",
   "2": "Black develops the queen's knight. You arrive at a quiet Italian with a safe king."
  }
 },
 "reti": {
  "idea": "Start with Nf3 and c4, attacking d5 from the side. Put one or both bishops on long diagonals and only then decide where your centre pawns go.",
  "why": "It gives flexible, strategic games that avoid heavy theory. It suits patient players who like to react to what Black does.",
  "spot": [
   "Black has a pawn on d5 that c4 can hit.",
   "Your bishops can go to g2 and b2.",
   "An open c-file is a home for a rook."
  ],
  "slip": "Waiting so long to challenge the centre that Black takes it all and keeps it.",
  "keep": "Hit d5 with c4, fianchetto, then choose your centre.",
  "lines": {
   "0": "Black pushes d4. You break it with e3, chase the queen and finish with your own pawn in the centre.",
   "1": "Black supports with c6. You fianchetto both bishops and prepare e4 in a quiet position.",
   "2": "Black supports with e6. You develop fully, trade on d5 and reach a level game with plenty of play."
  }
 }
};
