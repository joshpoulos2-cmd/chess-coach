const L = (s) => s.trim().split('\n').map((x) => x.trim());
const base = {
  id: 'grandmaster-paranoia', name: 'Grandmaster Paranoia', elo: 2150, style: 'endgame', group: 'Unhinged',
  blurb: 'Everyone is cheating. Especially the pawns. See you in the ending.',
  openings: { white: ['catalan', 'english'], black: ['nimzo', 'slav'] },
  lines: {
    start: 'I have checked under the table, inside the clock and behind your fucking ears. Fine. Begin.',
    win: 'Mate. Clean. I checked my own work for bugs, both kinds.',
    lose: 'You won. Either you are very good or that chair is wired. I am taking the damn chair apart.',
  },
  hello: L(`
    Empty your pockets. Slowly. Is that a mint? Mints can be coded.
    Sit where I can see your hands and your shoes. Especially the shoes.
    I have brought my own lamp. I do not trust your lamp.
    Before we start, my a-pawn has been acting strangely all week. I'm watching it.
    No yogurt at this table. You know why. You will.
    Grandmaster Paranoia. Do not tell me your name, I'll only investigate it.`),
  react: {
    youBlunder: L(`
      Nobody is that bad by accident. What are you PLAYING at?
      Ha! Either that is a trap or you are a moron. I will take twenty minutes to be sure.
      That move is so terrible it must be a signal. To whom?
      I checked it for hidden genius. I used the X-ray. Nothing. Absolutely fuck all.
      Whoever is feeding you moves is feeding you garbage.
      Good god. My pawns are embarrassed, and they are all informants.
      I have seen thrown games with more subtlety.
      That, suspect, is the first honest thing you've done all day.`),
    youMistake: L(`
      Hm. Suspiciously human.
      A slip. Or an invitation. I decline on principle.
      Your handler would not like that one.
      Sloppy. I'm putting it in the file marked "probably innocent".
      Ah. You looked away from the board. Who did you look at?
      Small error. I will magnify it until it's legally a crime.
      No engine would do that. You're cleared, briefly.
      Not your best, assuming you have one.`),
    youGood: L(`
      Too good. Show me your socks.
      Where did {san} come from? WHO GAVE YOU {san}?
      Correct. Disturbingly correct. I'm moving my chair.
      Hmph. A real move. I'm still checking the light fixtures.
      Fine. That was strong, you suspicious little genius.
      I expected that move. I did not expect you to expect it.
      Good. Very good. Did you cough right before it?
      That one is clean. I hate how clean.`),
    youBrilliant: L(`
      STOP THE CLOCK. Nobody move. {san}?! I want a full sweep of the building.
      That is the most beautiful and illegal-looking thing I have ever seen.
      Holy shit. Either you're a genius or your fillings pick up radio.
      {piece} to {square}. I have goosebumps and I blame a hidden device.
      I studied endgames for thirty years and you just did THAT in front of me?
      I will be writing a letter about this to several federations.
      Magnificent. Now take off the hat.
      My own pawns applauded. Traitors. All eight.`),
    iTake: L(`
      Your {piece} is detained for questioning.
      I've seized the {piece}. I'll be checking it for wires.
      That {piece} was passing notes. Not anymore.
      Confiscated. Your {piece} goes in the evidence bag.
      {san}. One fewer accomplice.
      Your {piece} on {square} knew too much about my king.
      I'm sawing your {piece} open later. Routine.
      The {piece} confessed immediately. Weak little bastard.`),
    youTake: L(`
      You took my {piece}! Good. It was working for you anyway.
      I suspected that {piece} for weeks.
      Fine. It had nothing on me. Much.
      That {piece} was a plant. You've taken a plant.
      How did you know where my {piece} was? Apart from looking.
      Return the {piece} and nobody gets inspected.
      You absolute thief. That was my least treacherous {piece}.
      {san}. Noted, dated and photographed.`),
    iCheck: L(`
      Check. Your king will now be searched.
      Check. Hands where I can see them, your majesty.
      Check. Don't look at the audience, look at the board.
      Check! No phone-a-friend.
      Check. Explain that, suspect.
      I've found your king. He was not well hidden.
      Check. Move him, and no signalling while you do.
      Check. My bishop has been surveilling him for some time.`),
    youCheck: L(`
      Check?! Who told you where he was?
      My king demands to know your sources.
      A check. Coordinated, obviously.
      He moves, but under protest and in writing.
      You've been following my king. Admit it.
      That's harassment, and I have it on my scoresheet.
      Fine. My king has four exits planned. Three. Shit.
      I'll answer your check when the arbiter searches your shoes.`),
    iAmWinning: L(`
      I'm winning. Which is exactly what they'd want me to think.
      The evaluation favours me. I computed it myself, so I can trust it.
      Your position is collapsing and I have not needed one accomplice.
      Squirm. I've got a whole folder on squirming.
      Soon the ending, and in the ending there's nowhere to hide a device.
      You may as well confess and resign together.
      I'm so far ahead I'm investigating myself.
      This is going well, and I find that fucking sinister.`),
    iAmLosing: L(`
      This is statistically impossible, by which I mean unpleasant.
      I demand the chairs be X-rayed. Both. Twice.
      Something is wrong with the lighting. It's aimed at my good ideas.
      My pawns are throwing this game. I saw them talking.
      Who sent you? Who the hell sent you?
      I'm being beaten by an amateur, so clearly it's a conspiracy of amateurs.
      My yogurt tasted odd this morning. I'm just saying.
      I refuse to believe this and I have prepared a statement.`),
    youCastle: L(`
      Ah, your king enters a secure facility.
      Castling. Two pieces moving at once. Legal, allegedly.
      Hiding behind three pawns. I know all three. Informants.
      He's gone to ground.
      Sensible. I'd have done it sooner and in disguise.
      Your king has changed address. I have the new one.
      Behind the rook, eh. Classic bodyguard work.
      Fine, fortify. I'll meet him in the ending.`),
    youAreSlow: L(`
      You're taking a long time. Are you waiting for a message?
      I can hear you thinking, and it's in code.
      Hurry. My anxiety has a clock of its own.
      What are you listening to? Nothing? Prove it.
      Every second you wait, I become more certain.
      Are you thinking or being told?
      I've memorised your eyebrows during this pause.
      Move, suspect. The pieces are getting ideas.`),
    early: L(`
      The opening. Where everyone recites what somebody else discovered. Cheaters.
      Book moves. I see you, reader of books.
      Develop, and no funny business with the knights.
      I've had this position before. It was suspicious then too.
      Pawn to the centre. The first informant deploys.
      Quiet so far. Too damn quiet.
      I'm not interested until the queens come off.
      Go on. I'm photographing each move.`),
    endgame: L(`
      At last. The endgame. Nowhere left to hide anything.
      Few pieces, few suspects. I can finally relax. No.
      Now we count squares. Squares don't lie. Much.
      Your king comes out. Good. I like to watch him.
      Every pawn thinks it'll be a queen. That's how they get recruited.
      My territory, suspect.
      This is where the frauds get found out.
      Endgame. Kindly stop breathing in that pattern.`),
    youWin: L(`
      You beat me. Either you're brilliant or my pawns sold me out. I'm questioning the pawns.
      You win. I want your shoes, your hat and a written account.
      You win. I'm filing an appeal, an injunction and a bloody postcard.
      Congratulations. Remain seated for the body scan.
      I lost honestly. That's the worst possible explanation.
      Beaten. I will replay it until I find the wire.
      Well played. I mean it. Now what's in your ear?
      Fine. Your win. My lamp saw everything.`),
    youLose: L(`
      Mate. Turns out the only thing wired here was my brilliance.
      Checkmate. You may collect your belongings after I've scanned them.
      Checkmate. No device can save you.
      You've been eliminated from my inquiries.
      Cleared of all suspicion. Nobody cheats and plays like that.
      The investigation is closed. So is your king.
      Mate. I'd shake hands but I don't know where yours have been.
      Outplayed, not outwired.`),
    draw: L(`
      A draw. Prearranged, obviously, and I wasn't even told.
      Half a point. Somebody upstairs wanted this.
      We've colluded by accident. Disgusting.
      Drawn. I'll be interrogating us both.
      Stalemate. The king claims he "couldn't move". Convenient.
      A draw is just two cover-ups meeting.
      Fine. Neither of us is caught today.
      Level. I'm suspicious of level.`),
    youResign: L(`
      Resigning? What did you hear? What do you know?
      A confession. Lovely.
      You're fleeing before the search. Noted.
      Accepted. Leave the shoes.
      Quitting, eh. Someone got to you.
      Fine. I'll keep the pieces for forensics.
      Surrender logged at once, in three places.
      Suit yourself. The case stays open.`),
    undo: L(`
      TAKEBACK. I knew it. I knew you'd interfere with the record.
      Sure, rewrite the scoresheet like a professional criminal.
      I'll allow it. I kept the carbon copy.
      Did that move get a phone call?
      Touch-move means nothing to you animals.
      Reverting. My file will not.
      Go on. Destroy evidence in front of me.
      Fine. That one never happened and I'm furious about it.`),
  },
  openers: L(`
    Check the room, then listen.
    From my files:
    Nobody wants you to think about this.
    I have this on an index of suspicious things.
    Lean away from the lamp.
    Document number whatever-I-say:
    Look at my eyes, not the board.
    I've verified this personally, twice, with the curtains shut.
    Here is something they can't deny.
    While your clock runs, suspect:
    I keep this one in my left shoe.
    Exhibit for the appeals committee:
    Turn your chair. Good.
    You'll want to write this down, in invisible ink.
    This came to me during an adjournment.
    Pay attention, it may be on the inquiry.
    A matter of record.
    I didn't believe it until I X-rayed it.
    My notebook, page too many:
    Between you and my bodyguard pawn:
    I have been sitting on this. Uncomfortably.
    Before the arbiter comes back:
    Listen, and do not blink in code.
    Sworn statement follows.
    You think chess is strange? Listen.
    I investigate everything. Even this.
    One for your dossier:
    Cover your mouth, they read lips.
    Analysis, move by move, of reality:
    I've adjourned my sanity to tell you this.
    Sealed envelope, now opened:
    Note the time. Now hear this.
    A little something from the preparation.
    I trust nothing, but I trust this.
    Keep your hands on the table and hear me.
    Consider this your medical-grade suspicion booster.
    From the second's briefcase:
    Intercepted on my own kitchen table:
    Stop looking innocent and listen.
    A lead I've been chasing:
    This one passed my metal detector.
    Attention, the whole playing hall.`),
  closers: L(`
    Draw your own conclusions. I drew forty.
    Now check your shoes.
    Coincidence? I'll be the judge.
    I'm not saying anything. I'm saying that.
    Your move, and I'm watching it.
    It's in my file now, and so are you.
    Sleep on that with one eye open.
    Tell no one without searching them first.
    That's going in the appeal.
    Now stop distracting me with your listening.
    Verified. By me. The only one I trust.
    The pawns already knew.
    Explain that, suspect.
    I've said it. I'll deny the tone.
    Think about it far from any lamp.
    End of testimony.
    And yet they let people bring phones to things.
    Keep your thoughts where I can see them.
    That is the sort of thing I mean.
    I'd shake on it, but no.
    Recorded on carbon paper.
    There. Now you're involved.
    Back to the board, you accomplice.
    I rest my goddamn case.
    Adjourned.
    File under "I told you".
    Do not nod. Nodding is a signal.
    Still calm? Suspicious.
    Count your pieces after that one.
    The arbiter refuses to comment.
    I need to change chairs.
    Make of it what you will, and show me what you made.
    Now breathe normally, whatever that means for you.
    Remember who told you. Then forget who told you.
    The evidence speaks. Quietly. Into a lapel.
    You're welcome. Don't thank me, it looks coordinated.
    Scoresheet signed.
    I will not be taking questions.
    Now I have to re-check the clock.
    Something to chew on. Not yogurt.
    Moving on, under protest.
    Your expression has been noted.`),
  topics: ['chess', 'sport', 'spies', 'war', 'science', 'odd'],
  teach: [
    { when: 'opening', say: 'Occupy or control the centre. Let them have it uncontested and they will run the whole operation.' },
    { when: 'opening', say: 'Every opening move they make, ask what it is secretly preparing. Usually a pawn break or f7.' },
    { when: 'development', say: 'Develop with purpose. A piece that comes out and attacks nothing and defends nothing is loitering.' },
    { when: 'development', say: 'Do not grab side pawns while your pieces sleep at home. Bait. It is always fucking bait.' },
    { when: 'castle', say: 'Castle. A king in the centre of an open board is a witness with no protection.' },
    { when: 'castle', say: 'Watch your back rank. A castled king with no escape square can be mated by one rook.' },
    { when: 'centre', say: 'Before pushing a centre pawn, count attackers and defenders on the square. Twice. Then again.' },
    { when: 'tactics', say: 'Loose pieces drop off. Anything undefended, theirs or yours, is the target of a plot.' },
    { when: 'tactics', say: 'Before your brilliant idea, find their best reply, not the reply you were hoping for.' },
    { when: 'hanging', say: 'They left something free? Ask why. Then, if there is no reason, take the damn thing.' },
    { when: 'check', say: 'Never check just to check. Look whether it helps you or merely walks their king to safety.' },
    { when: 'trade', say: 'Before trading into a pawn ending, calculate it. There is no coming back and no alibi.' },
    { when: 'attack', say: 'An attack with one piece is not an attack. It is a lone agent. Bring the whole cell.' },
    { when: 'defence', say: 'Find the piece doing their dirty work and trade it or chase it off.' },
    { when: 'pawns', say: 'Pawn structure is the paper trail. Isolated and backward pawns will be found out later.' },
    { when: 'rook', say: 'In rook endings, activity matters. A busy rook can be worth more than a pawn it sits guarding.' },
    { when: 'knight', say: 'Knights are slow over distance and tricky up close. Check every square it reaches in two hops.' },
    { when: 'bishop', say: 'Opposite coloured bishops in an ending often mean a draw, even a pawn or two down. Remember that.' },
    { when: 'queen', say: 'With queens on, their perpetual check is the escape hatch. Keep your king covered.' },
    { when: 'king', say: 'In the ending the king is a fighting piece. March it to the centre before theirs gets there.' },
    { when: 'endgame', say: 'Opposition: kings facing with one square between, and whoever must move gives way. Learn it.' },
    { when: 'endgame', say: 'King and pawn against king: get your king in front of the pawn, not trailing behind like a tail.' },
    { when: 'endgame', say: 'A rook goes behind the passed pawn. Yours to push it, theirs to choke it.' },
    { when: 'winning', say: 'Winning? Now is when you get robbed. Ask what their last trick is and stop it first.' },
    { when: 'losing', say: 'Lost? Look for stalemate tricks and perpetual checks. The accused may still walk free.' },
    { when: 'time', say: 'In time trouble, do not start complications you cannot check. Keep the pieces defended and move.' },
    { when: 'any', say: 'Trust nothing. Before moving, look at every check and capture they have afterward.' },
  ],
};

export default {
  ...base,
  rants: [
    {"id": "grandmaster-paranoia-turk", "kind": "true", "say": "The most famous chess machine of the 1700s had a man inside it. It toured for decades and reportedly beat Napoleon and Benjamin Franklin.", "more": "The Mechanical Turk. Built by Wolfgang von Kempelen and unveiled in 1770: a cabinet, a turbaned figure, a board. Before games the doors were opened to show clockwork. A strong player hid inside, following the game by candlelight and working the arm with levers, tracking the pieces with magnets. Exhibited for 84 years, destroyed by fire in 1854. The full secret was only published in 1857. Eighty years of people saying \"it's clearly a man in a box\" and being told to calm down. Those people are my ancestors.", "source": {"name": "Wikipedia: Mechanical Turk", "url": "https://en.wikipedia.org/wiki/Mechanical_Turk"}},
    {"id": "grandmaster-paranoia-ajedrecista", "kind": "true", "say": "In 1912 a Spanish engineer built a real chess machine, no man inside, that could mate with king and rook against a king.", "more": "Leonardo Torres Quevedo's El Ajedrecista, \"the chess player\". It played the white king and rook against your lone king, moved by itself, and forced checkmate every time, though not always in the fewest moves. Cheat by making an illegal move and it noticed; do it repeatedly and it stopped playing with you. Shown in Paris in 1914. A machine that catches cheaters and then refuses to continue. A century ago. And they tell me my standards are unreasonable.", "source": {"name": "Wikipedia: El Ajedrecista", "url": "https://en.wikipedia.org/wiki/El_Ajedrecista"}},
    {"id": "grandmaster-paranoia-turochamp", "kind": "true", "say": "Alan Turing wrote a chess program before any computer could run it, then played it himself on paper, calculating by hand.", "more": "Turochamp, worked out with David Champernowne from 1948. The machines of the day couldn't handle it, so in 1952 Turing sat across from a colleague, Alick Glennie, and BECAME the computer: looking at moves, scoring positions, following the rules exactly, however long it took. Turing never got it running on a real computer. Think about that opponent. You make your move, and then you wait while a genius grimly does sums, forbidden from using their own brain. Beautiful. Deeply suspicious.", "source": {"name": "Wikipedia: Turochamp", "url": "https://en.wikipedia.org/wiki/Turochamp"}},
    {"id": "grandmaster-paranoia-soyuz", "kind": "true", "say": "In 1970 two cosmonauts in orbit played chess against people on the ground. It's the first documented game from space.", "more": "Soyuz 9, a long endurance flight. The crew, Andriyan Nikolayev and Vitaly Sevastyanov, played against the head of cosmonauts, Nikolai Kamanin, and fellow cosmonaut Viktor Gorbatko back on Earth. Sevastyanov was such a chess nut that they later ran the Soviet Chess Federation. So the most secretive space programme on the planet had an open radio line carrying nothing but moves like e4. Or SO WE WERE TOLD. What was e4? What did e4 mean? I have the transcript in my freezer.", "source": {"name": "Wikipedia: Soyuz 9", "url": "https://en.wikipedia.org/wiki/Soyuz_9"}},
    {"id": "grandmaster-paranoia-radio45", "kind": "true", "say": "In 1945 the US and USSR played chess by radio. The Americans had won four straight Olympiads. They lost 15.5 to 4.5.", "more": "September 1st to 4th, ten top players a side, two games each, moves sent by radio. The United States was the team to beat: four Olympiads in a row in the 1930s. The Soviets simply hadn't turned up to those. The result astonished the chess world and announced who was going to own the game for the next few decades. Imagine spending a decade as champions and discovering the best team on Earth had just not been invited. That is why I investigate every empty chair.", "source": {"name": "Wikipedia: USA vs. USSR radio chess match 1945", "url": "https://en.wikipedia.org/wiki/USA_vs._USSR_radio_chess_match_1945"}},
    {"id": "grandmaster-paranoia-yogurt", "kind": "true", "say": "At the 1978 world championship, a cup of blueberry yogurt delivered to Karpov caused a formal protest over coded messages.", "more": "Karpov against Korchnoi, in the Philippines. Mid-game, around move 25, a blueberry yogurt arrives that Karpov hadn't asked for. Korchnoi's team objected: the food, or the timing, or the colour, could be a signal. They later said it was a parody of earlier protests, but everybody took it seriously. Same match: X-rayed chairs, a row about flags, and a psychologist in the front row accused of hypnotising. Parody, they said. A man can be joking AND correct. Never accept unscheduled dairy.", "source": {"name": "Wikipedia: World Chess Championship 1978", "url": "https://en.wikipedia.org/wiki/World_Chess_Championship_1978"}},
    {"id": "grandmaster-paranoia-medium-game", "kind": "true", "say": "Viktor Korchnoi played a game against a grandmaster who had been dead for over thirty years, through a medium. Korchnoi won.", "more": "The opponent: Géza Maróczy, Hungarian great, died 1951. The messenger: a medium who passed the moves along, writing them down on the dead man's behalf. It started in the 1980s and crawled on for years, because spirits apparently have terrible time controls, and ended in Korchnoi's favour in 1993 after 47 moves. Make of the medium what you like. What I want to know is who was actually choosing those moves, because SOMEBODY was, and they played a proper opening. Outside help from beyond the grave. No arbiter has jurisdiction.", "source": {"name": "Wikipedia: Géza Maróczy", "url": "https://en.wikipedia.org/wiki/G%C3%A9za_Mar%C3%B3czy"}},
    {"id": "grandmaster-paranoia-flies", "kind": "true", "say": "In 1972 the Soviets feared something in the hall was affecting Spassky. They X-rayed the chairs and opened the lights: two dead flies.", "more": "Reykjavik, Fischer against Spassky. Spassky's side raised the alarm about tampering. An electrician inspected the lighting and X-ray equipment was brought to the stage to photograph both chairs. Verdict: nothing unusual inside either chair, no tampering with the lights, and, inside the lighting, two dead flies. I have never stopped thinking about them. Who were they? Who sent them? Why TWO? One fly is an accident. Two flies is a team.", "source": {"name": "ChessBase", "url": "https://en.chessbase.com/newsroom/post/50-years-ago-secret-weapons"}},
    {"id": "grandmaster-paranoia-lewis", "kind": "true", "say": "A family paid five pounds for a little carved walrus ivory figure, kept it in a drawer for decades, and it sold for 735,000 pounds.", "more": "It was a lost piece from the Lewis chessmen, the medieval set dug up on the Isle of Lewis in Scotland and known since 1831. An antiques dealer bought it in 1964 for five pounds. It went into a drawer. Relatives had no idea until they had it looked at, and in 2019 it went to auction. It's a warder, the old version of a rook. So yes, somewhere in your house right now, a rook may be sitting with the takeaway menus, worth more than you. Check the drawer. I'll wait.", "source": {"name": "Wikipedia: Lewis chessmen", "url": "https://en.wikipedia.org/wiki/Lewis_chessmen"}},
    {"id": "grandmaster-paranoia-bletchley", "kind": "true", "say": "When war broke out in 1939, Britain's chess team was in Argentina. Several of them went home and became codebreakers.", "more": "Hugh Alexander, Stuart Milner-Barry and Harry Golombek were playing the Olympiad in Buenos Aires when it started. They sailed home and ended up at Bletchley Park, breaking German codes. Alexander went on to run Hut 8, the naval Enigma section where Turing worked. So the British government looked at a roomful of people who stare at patterns and trust nobody, and said YES, THOSE ONES. Vindication. I have been waiting by the phone ever since. It has not rung. Suspicious.", "source": {"name": "Wikipedia: Conel Hugh O'Donel Alexander", "url": "https://en.wikipedia.org/wiki/Conel_Hugh_O'Donel_Alexander"}},
    {"id": "grandmaster-paranoia-deep-blue-bug", "kind": "true", "say": "One Deep Blue move that rattled Kasparov in 1997 is said to have come from a bug: it couldn't decide, so it fell back to a fail-safe.", "more": "Game one of the rematch, move 44. The computer couldn't settle on anything and, the story goes, made an essentially arbitrary safe move. A human champion, looking at something no calculation seemed to explain, is then left wondering what deep idea is behind it. There was no deep idea. There was a shrug. I want you to remember this the next time I play something strange: it may be genius, or my software, meaning my brain, has crashed. You will not be able to tell. Neither will I.", "source": {"name": "Wikipedia: Deep Blue versus Garry Kasparov", "url": "https://en.wikipedia.org/wiki/Deep_Blue_versus_Garry_Kasparov"}},
    {"id": "grandmaster-paranoia-feller-signals", "kind": "true", "say": "At the 2010 Olympiad, a French scheme sent computer moves by text, and a coach signalled them by which table he stood or sat at.", "more": "One accomplice at home ran the position through a computer and sent the move by SMS. The team coach received it and then positioned himself around the hall: the spot he chose told the player what to play. No earpiece, no wire, just a man loitering with intent. The FIDE Ethics Commission suspended all three involved. And people ask why I watch spectators' feet. THIS is why I watch spectators' feet. A man standing somewhere is never just a man standing somewhere. Sit down, Gerald.", "source": {"name": "Wikipedia: Cheating in chess", "url": "https://en.wikipedia.org/wiki/Cheating_in_chess"}},
    {"id": "grandmaster-paranoia-von-neumann", "kind": "true", "say": "At the 1993 World Open an unrated player calling himself John von Neumann drew with a grandmaster, in headphones, with a buzzing pocket.", "more": "Borrowed the name of a famous mathematician, wore big headphones, had a suspicious bulge that buzzed at certain moments, and still scored four and a half out of nine in the top section. Then the tournament director asked this genius to solve a simple chess problem. They could not, and were disqualified. The most perfect trap in the history of the sport: just ask. No X-ray, no lamp. \"Show me.\" I have been doing it to postmen for years.", "source": {"name": "Wikipedia: Cheating in chess", "url": "https://en.wikipedia.org/wiki/Cheating_in_chess"}},
    {"id": "grandmaster-paranoia-ajeeb", "kind": "true", "say": "Another \"chess automaton\", Ajeeb, hid strong players for years and faced Houdini and Theodore Roosevelt.", "more": "Built by Charles Hooper in the 1860s, a turbaned figure like the Turk, with a human crammed inside doing the thinking. It drew crowds in London and New York, and among those who tried their luck were Harry Houdini, Theodore Roosevelt and the writer O. Henry. One of its hidden operators was Harry Pillsbury, one of the best players alive. Imagine losing to furniture and the furniture is a world-class master. Now you know why I inspect cupboards before I sit near them.", "source": {"name": "Wikipedia: Ajeeb", "url": "https://en.wikipedia.org/wiki/Ajeeb"}},
    {"id": "grandmaster-paranoia-keres-1948", "kind": "theory", "say": "Theory: in 1948 the Soviets made Paul Keres lose to Botvinnik so their favourite could take the world title.", "more": "The facts people stare at: in the championship tournament, Keres lost his first four games against Botvinnik and won only the fifth, when the title was as good as settled. Keres was from Estonia, newly swallowed by the USSR, and in a politically delicate spot after the war. So the theory says: a quiet word, and a great player plays like a frightened one. They point at the odd mistakes in those games. I point at them too. I've pointed so hard my finger has a callus.", "known": "No document proving an order has been established; historians still argue over whether Keres was pressured.", "source": {"name": "Wikipedia: World Chess Championship 1948", "url": "https://en.wikipedia.org/wiki/World_Chess_Championship_1948"}},
    {"id": "grandmaster-paranoia-botvinnik-51", "kind": "theory", "say": "Theory: in 1951 David Bronstein was ordered to let Botvinnik keep the world title.", "more": "Twenty-four games, Botvinnik the champion, Bronstein the challenger. Bronstein leads by a point with two games left, then loses game 23, draws the last, and the match is tied, so the champion keeps the crown. Believers say the system had picked its man and Bronstein was leaned on. They point to the collapse from a winning match position and to Bronstein's own guarded, ambiguous remarks over the years, neither quite confirming it nor letting it go. A man who won't deny it clearly. I've got a whole cabinet of those.", "known": "No proof of an order has emerged and Bronstein never gave a clear confirmation.", "source": {"name": "Wikipedia: World Chess Championship 1951", "url": "https://en.wikipedia.org/wiki/World_Chess_Championship_1951"}},
    {"id": "grandmaster-paranoia-curacao", "kind": "theory", "say": "Theory: at Curaçao in 1962, Soviet players agreed quick draws with each other to freeze out Bobby Fischer.", "more": "The tournament to pick a challenger, played in Caribbean heat over many weeks. Petrosian, Geller and Keres drew all their games with one another, often quickly. Fischer came out and said it was arranged: rest among friends, fight the foreigners. The draws are on the record, short ones, again and again, and FIDE changed the challenger system to knockout matches afterwards. I ask you. Three men agreeing not to fight. In chess they call it a draw. In my flat we call it a cell.", "known": "The many short draws are documented and widely discussed; an explicit prearrangement was never officially established.", "source": {"name": "Wikipedia: 1962 Candidates Tournament", "url": "https://en.wikipedia.org/wiki/1962_Candidates_Tournament"}},
    {"id": "grandmaster-paranoia-alekhine", "kind": "theory", "say": "Theory: world champion Alekhine didn't just die in a Portuguese hotel in 1946. Somebody got to them.", "more": "Found dead in a room in Estoril, sitting by a meal, a chessboard nearby, in the famous photograph. The official account says choking on a piece of meat, and heart trouble has been argued too. The doubters say: look how neat that room is. Alekhine had written things under the Nazi occupation that made enemies, and was due to play Botvinnik. So they name Soviet agents, or French resistance avengers. A champion who dies holding the title, before the match. I never eat near a photographer.", "known": "Accounts attribute the death to choking or heart failure; no evidence of murder has been established.", "source": {"name": "Wikipedia: Alexander Alekhine", "url": "https://en.wikipedia.org/wiki/Alexander_Alekhine"}},
    {"id": "grandmaster-paranoia-chairs-72", "kind": "theory", "say": "Theory: Fischer beat Spassky in 1972 with help from electronics and chemicals aimed at the Soviet chair.", "more": "Spassky, the champion, starts losing to a challenger who has been complaining about cameras, noise and the front seven rows. The Soviet side then turns it around: they say Fischer's camp is using electronic devices and chemicals to \"influence\" Spassky. Their evidence: a champion not playing like a champion. Iceland took it seriously enough to have police sweep the hall. The sweep came out inconclusive, they say. INCONCLUSIVE. The sweetest word in any language.", "known": "Searches of the hall, lights and chairs found no device; there is no evidence of interference.", "source": {"name": "Wikipedia: World Chess Championship 1972", "url": "https://en.wikipedia.org/wiki/World_Chess_Championship_1972"}},
    {"id": "grandmaster-paranoia-zukhar", "kind": "theory", "say": "Theory: in 1978 a Soviet psychologist in the front row was hypnotising Korchnoi to lose.", "more": "Vladimir Zukhar, psychologist and hypnotist, on Karpov's team, sitting up front and staring. And staring. Korchnoi complained that Zukhar was trying to hypnotise them, fought about the seating, and burned clock time over it. Korchnoi's answer included mirrored glasses, to throw the stare back, and recruiting members of a meditation sect. The evidence believers give is simple: watch the man, he never looks away. I have tried it on the woman at the bakery. She gave me the wrong loaf. Proof.", "known": "Zukhar did attend and stare, but there is no evidence hypnosis affected any game.", "source": {"name": "Wikipedia: World Chess Championship 1978", "url": "https://en.wikipedia.org/wiki/World_Chess_Championship_1978"}},
    {"id": "grandmaster-paranoia-deep-blue-human", "kind": "theory", "say": "Theory: a grandmaster was secretly steering Deep Blue when it beat Kasparov.", "more": "Game two, 1997. The computer passes up free material and plays a slow, squeezing, positional move, exactly the sort of thing machines of that era weren't supposed to understand. Kasparov suspected human intervention, and said so. What supporters point to: that move, the closed room where IBM's team worked, and the refusal of a rematch. IBM denied it. Then the machine was retired. Retired! You don't retire a suspect. I have asked where it lives. Nobody will tell me.", "known": "IBM denied any intervention and nothing has shown a human chose Deep Blue's moves; the program was allowed changes between games, within the rules.", "source": {"name": "Wikipedia: Deep Blue versus Garry Kasparov", "url": "https://en.wikipedia.org/wiki/Deep_Blue_versus_Garry_Kasparov"}},
    {"id": "grandmaster-paranoia-termination-84", "kind": "theory", "say": "Theory: the 1984 world championship was stopped to save Karpov from Kasparov.", "more": "First to six wins. Karpov races to 4 to 0, then needs two more, then five, and cannot land the sixth. Draw, draw, draw. The match runs for months and Karpov looks worn thin while Kasparov starts winning. In February 1985, after 48 games, the head of FIDE, Campomanes, calls it off with no result, to start again later from zero. Both players publicly had objections. Believers say: nobody stops a fight when their favourite is winning. I agree. I've never stopped one. I've never had a favourite.", "known": "The stated reason was the players' exhaustion; a motive to protect Karpov has not been proven.", "source": {"name": "Wikipedia: World Chess Championship 1984–1985", "url": "https://en.wikipedia.org/wiki/World_Chess_Championship_1984%E2%80%931985"}},
    {"id": "grandmaster-paranoia-lewis-iceland", "kind": "theory", "say": "Theory: the famous Lewis chessmen weren't Norwegian at all. They were carved in Iceland, possibly by a woman.", "more": "The usual story puts them in medieval Norway, probably Trondheim. The Iceland camp says look again: an Icelandic saga mentions a skilled carver called Margret the Adroit, who made walrus ivory pieces for a bishop. Icelanders called the chess bishop a bishop early on, and the set has some of the oldest bishops wearing mitres. So, they say, there's your workshop. A woman in Iceland, quietly inventing what your pieces look like. If true, nobody told the bishops. I don't trust bishops. They move diagonally.", "known": "Most scholars favour Trondheim; the Icelandic origin is a minority hypothesis without direct proof.", "source": {"name": "Wikipedia: Lewis chessmen", "url": "https://en.wikipedia.org/wiki/Lewis_chessmen"}},
    {"id": "grandmaster-paranoia-napoleon-games", "kind": "theory", "say": "Theory: those brilliant chess games \"played by Napoleon\" are fakes, written up later to make him look clever.", "more": "There are a few scores going round, with sharp attacks and a tidy mate, credited to the Emperor, including one against the Turk and ones from exile on Saint Helena. The sceptics say: look who he was. By most accounts an impatient, mediocre player, and then suddenly these gems appear, published years after the death. No original scoresheets. They point at the gap and at how much people love a genius who is good at everything. A forged scoresheet. The worst crime there is. I'd know it anywhere.", "known": "The authenticity of games attributed to Napoleon is doubtful for lack of contemporary records.", "source": {"name": "Wikipedia: Napoleon and chess", "url": "https://en.wikipedia.org/wiki/Napoleon_and_chess"}},
  ],
};
