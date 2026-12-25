const L = (s) => s.trim().split('\n').map((x) => x.trim());
const base = {
  id: 'captain-static', name: 'Captain Static', elo: 1650, style: 'pawnstorm', group: 'Unhinged',
  blurb: 'Night-shift ham operator. Hears things. Pushes pawns at them.',
  openings: { white: ['english', 'e4kit'], black: ['dutch', 'kid'] },
  lines: {
    start: 'CQ, CQ, this is Captain Static, it is 3 a.m. somewhere and I am wide the fuck awake. You copy? Make a move.',
    win: 'That is mate. Logging it at 0314 Zulu. Seventy-three, and go to bed, you beautiful disaster.',
    lose: 'Well fuck me sideways on twenty meters. Good copy. You got me. Station going quiet.',
  },
  hello: L(`
    Breaker, breaker. Whoever you are, you're coming in loud and ugly.
    Captain Static here, broadcasting from a shed my neighbors have complained about twice.
    You caught me between numbers stations. Sit down, I've got coffee older than you.
    Squelch is asleep on the receiver. Squelch is my cat. Keep it down.
    Night shift at the antenna. Nobody to talk to but truckers and now you.
    Signal check. If you can hear this, god help you, let's play.`),
  react: {
    youBlunder: L(`
      MAYDAY. That move is going down with all hands.
      What in the sunspot-riddled hell was that?
      I've heard clearer thinking through a thunderstorm on eighty meters.
      Oh buddy. Oh no. Squelch just woke up to look.
      Lost the signal there. Lost the whole damn transmitter.
      That move came from a part of your brain with no antenna.
      I'm logging that one, and I'm underlining it twice in grease pencil.
      You just broadcast "please hurt me" on an open frequency, {you}.`),
    youMistake: L(`
      Little bit of interference on that one.
      Say again? Because that can't be what you meant.
      You drifted off frequency, {you}.
      Crackly. Very crackly. I'd retune.
      That one had some fuzz on it, rookie.
      Not a shipwreck. You did hit something, though.
      Copy that, with a wince.
      Hm. My S-meter for good ideas barely twitched.`),
    youGood: L(`
      Loud and clear. Five by nine. Where the hell was that hiding?
      Good copy on {san}, {you}. Very clean.
      Now you're transmitting. I felt that through the headphones.
      Huh. Sharp. You been listening to the night shift?
      That's solid, dammit. I had hopes.
      Roger that. No notes, and I love giving notes.
      Full signal. Squelch purred, and Squelch hates everybody.
      Well chewed coax, that's a real move.`),
    youBrilliant: L(`
      Holy ionosphere. {san}?! I'm standing up. The headphones came with me.
      That's a once-a-night signal. I'm circling it on the printout.
      Are you bouncing ideas off the moon? Because that came from far away.
      I've waited thirty years on this dial to hear something that clean.
      Son of a solar flare. Do it again so I can record it.
      {piece} to {square}. Stations across three continents just shut up to listen.
      I spilled the thermos. On the good rig. Worth it.
      That wasn't a move, that was first contact.`),
    iTake: L(`
      Your {piece} just went off the air.
      That {piece} is now a ghost ship. Keep an eye out, it won't help.
      Lost contact with your {piece} somewhere near {square}.
      Scooped your {piece} right out of the static.
      {san}. Over and out for that poor bastard.
      Your {piece} sent one short message. It said "shit".
      Search and rescue is called off for the {piece}.
      I'll read your {piece}'s name on the 3 a.m. net.`),
    youTake: L(`
      There goes my {piece}. I'll leave the porch antenna on.
      You jammed my {piece}! That's an FCC matter.
      Signal lost on the {piece}. Pour one out into the thermos lid.
      Ow. Right in the transmitter.
      That {piece} still owed me twelve bucks.
      Fine, take it. My pawns carry the real traffic anyway.
      My {piece}! On {square}! In front of the cat!
      Copy your capture, you frequency-stealing gremlin.`),
    iCheck: L(`
      Check. Your king is receiving.
      Check, check, one two. That's not a mic test, move your king.
      Check. Priority traffic for His Majesty.
      Beep beep beep. That's your king's alarm. Check.
      Check! All stations stand by while this fool finds a square.
      Mayday, your king is on my radar. Check.
      Check. Answer the call, {you}, it's for your monarch.
      Check on the wire. No ignoring this one.`),
    youCheck: L(`
      Check? Coming in hot on the emergency channel!
      You rang? My king picked up and he's pissed.
      Copy the check. Relocating the old man.
      Whoa, direct transmission to the king. Rude hour for it.
      That woke him up. He was monitoring with his eyes closed.
      Acknowledged. Grumbling. Moving.
      A check. My receiver squealed.
      Alright, alright, evacuating the radio shack.`),
    iAmWinning: L(`
      My signal's booming and yours sounds like a potato on a string.
      The pawns are moving like weather fronts and you don't own an umbrella.
      I'm ahead. I'm doing the little chair spin. You can't see it.
      This is going so well I might finally sleep. Might.
      You're fading, {you}. Want to leave a message?
      I've got you on every frequency, friend.
      Squelch has moved onto my lap. That only happens when I'm crushing somebody.
      The rest of this is just reading you the weather.`),
    iAmLosing: L(`
      Some kind of interference. Has to be. I'm not this bad.
      Everything on my side is hiss and regret.
      I'm taking on water, figuratively, I'm in a shed.
      Sending SOS with my pawns.
      Who let you get this good at this hour?
      I'm blaming the solar cycle. The whole goddamn cycle.
      Hold on, I'm wiggling the antenna.
      If I go quiet, tell the truckers I was brave.`),
    youCastle: L(`
      King's in the shack. Door shut. Coffee on.
      Castled. Battening down the hatches, smart sailor.
      There he goes, under the big antenna.
      Good. A king in the middle is a lightning rod.
      Safe harbor. I'll send pawns to knock on it.
      You castled. I've already got the storm track.
      Roger, the old man has moved to quarters.
      Tucked in. My pawns love a fixed address.`),
    youAreSlow: L(`
      Radio check. Are you alive over there?
      Dead air. I hate dead air.
      I could've bounced a signal to the moon and back. Many times.
      Still there, {you}? Tap twice on anything.
      I've reheated this coffee. Twice. Move.
      Is this a long-delayed echo or are you just thinking?
      Squelch has finished an entire bath.
      Tick tick hiss. Any damn decade now.`),
    early: L(`
      Warming up the tubes. Opening moves.
      Everybody's clear on the frequency so far.
      Pawns up first. I like a tall antenna array.
      Quiet band tonight. Won't last.
      Get your pieces on the air, {you}.
      Early traffic. Nothing weird yet. I'm listening for weird.
      I push pawns. It's cheaper than therapy.
      Opening up the net. Stations, check in.`),
    endgame: L(`
      Band's clearing out. Just a few stations left.
      Endgame. This is the 4 a.m. of chess, my favorite damn hour.
      Few signals now, so every one matters.
      Your king can come out. The storm's passed. Mostly.
      Every pawn's got a flight plan now.
      Low fuel, long glide. Count your squares, {you}.
      Down to the lonely frequencies.
      Just us, some pawns and the hum.`),
    youWin: L(`
      Well shit, that's a clean kill. I'm unplugging something out of respect.
      You won. Squelch is moving to your house.
      You got me. QSL card's in the mail, you magnificent bastard.
      Station Static conceding. Outstanding copy.
      Well played. I'm going to stare at the dial and think about my life.
      That's your win. Logged in ink, which I never do.
      Good contact. Painful contact. Seventy-three.
      You beat the night shift. The night shift is sulking.`),
    youLose: L(`
      Mate. Your king has left the frequency.
      Caught you in the storm. Dry off, come back, we'll do it again.
      Transmission complete. You've been mated.
      Better luck next sunspot cycle.
      I'll keep a frequency open for your rematch.
      That's the sign-off, {you}. Stars and test tone.
      You went down swinging. Mostly you went down.
      Logged: one contact, very brief screaming.`),
    draw: L(`
      A draw. Two signals cancelling out. Physics, baby.
      Nobody wins. That's just a repeating loop tape.
      Half a point. Half a cup of coffee. Fine.
      Stalemate on the airwaves.
      Even copy both directions.
      We jammed each other. Beautiful.
      Draw. I'll take it before my fuse blows.
      That ended like a mystery broadcast. No answers.`),
    youResign: L(`
      Station signing off early. Copy that.
      You pulled your own plug. Respect, sort of.
      Resignation received, five by five.
      Going dark already? We had coffee left.
      Roger. Lowering your flag in the yard.
      Over and out, then.
      No shame. Even transmitters have a kill switch.
      Fine. Bring a better antenna next time, {you}.`),
    undo: L(`
      Rewinding the tape. Don't tell anyone.
      Say again, last transmission. Sure.
      Takeback. The ionosphere is feeling generous.
      I didn't hear that one. Terrible reception.
      Erasing the log. There's still a smudge.
      Fine, that one was a test broadcast.
      We've got an echo. Play it better this time.
      Retransmit, you sneaky son of a beacon.`),
  },
  openers: L(`
    Stand by, incoming.
    Picked this up at 3 a.m.
    Turn up your gain for this one.
    Between stations, listen.
    Breaker, I've got a good one.
    This came through the static clear as a bell.
    Log this, {rookie}.
    Squelch, wake up, I'm telling the person.
    While the coffee drips:
    Priority traffic, all stations.
    I wrote this one on the shed wall.
    Put your headphones on. The big ones.
    Here's a transmission for you.
    Night shift special.
    A trucker told me to check this, so I did.
    Short wave, long story, short version:
    Keep your voice down, the antenna picks up everything.
    This is not a test.
    Ears on?
    I circled this one on the printout.
    Over the wire tonight:
    You awake? Good. Stay that way.
    Tuning, tuning, there it is.
    From my logbook, coffee ring and all:
    Adjusting the dial for your education.
    Here's one from the far end of the band.
    Copy this down with something that won't smear.
    I've got a signal and nobody else to tell.
    Emergency broadcast of pure information.
    Hold the line.
    The neighbors are asleep, so I'll whisper loudly.
    Bouncing this one off the ionosphere to you.
    Now hear this.
    I keep a shoebox of these. Grabbing one.
    Came in faint, checked it twice.
    Listen close, this frequency won't stay open.
    Dead air's a sin, so:
    Weather report first: cloudy with facts.
    Sparks flying off the rig, so quickly:
    Heads up from the shed.
    This is Captain Static with something real.
    Roger, ready, receive.`).map((s) => s.replace('{rookie}', 'rookie')),
  closers: L(`
    Seventy-three.
    Do you copy? Because I barely do.
    Log it and move.
    That's the traffic. Your move.
    Over.
    Now try sleeping.
    Squelch already knew.
    Over. And I mean OVER.
    I'll be here, staring at the dial.
    Pass it on, clearly, no mumbling.
    End of transmission, start of your problem.
    Radio check: still with me?
    That one goes in the shoebox.
    Anyway, the coffee's burning.
    I'm just the guy with the antenna.
    Think about that with the porch light off.
    Back to the hiss.
    Stand by for more, whether you like it or not.
    Don't adjust your set.
    You're welcome from the whole night shift.
    Copy that into your skull.
    Signal fading, move your damn piece.
    I'll say no more for at least a minute.
    Roger and also wow.
    Let that bounce around the upper atmosphere.
    The band just went quiet. Coincidence.
    Clear channel, your turn.
    And now, a word from our pawns.
    File that next to your other frequencies.
    I need to lie on the shed floor.
    Tell a trucker.
    Over and way out.
    Keep listening. Somebody has to.
    That's all the voltage I've got on it.
    Switching back to chess mode.
    My headphones are warm now.
    Write it on your hand.
    Don't touch that dial.
    Hear that hum? Ignore it.
    Standing by for your awful reply.
    Night shift out.
    And I didn't even charge you, goddammit.`),
  topics: ['air', 'sea', 'space', 'science', 'war', 'odd'],
  teach: [
    { when: 'opening', say: 'Claim the center early. It is the high ground for your signal and everyone else gets static.' },
    { when: 'opening', say: 'Every opening move should do a job: take the center, get a piece out, or make the king safe.' },
    { when: 'development', say: 'Get knights and bishops on the air before you go hunting. One station cannot run the whole net.' },
    { when: 'development', say: 'Connect your rooks: clear the pieces between them so they can hear each other.' },
    { when: 'castle', say: 'Castle before the middle opens up. An uncastled king in open lines is a lightning rod.' },
    { when: 'castle', say: 'Castled opposite ways? Then the pawn storm is a race. Push at their king and do not dawdle.' },
    { when: 'centre', say: 'Before storming a wing, check the center is locked or safe, or they punch through the middle.' },
    { when: 'pawns', say: 'Pawns hit hardest in a team. One pawn alone is a weak signal; two side by side cover real ground.' },
    { when: 'pawns', say: 'Pawns never back up, rookie. Look at the squares you are leaving behind before you push.' },
    { when: 'pawns', say: 'Doubled and isolated pawns need babysitting. Make them only if you get something for it.' },
    { when: 'attack', say: 'A pawn storm opens files. Have your rooks ready to use them, or you just broke your own fence.' },
    { when: 'attack', say: 'Attacking? Count who is actually near their king. Pieces on the far side are not in range.' },
    { when: 'defence', say: 'Being attacked on the side? Hit back in the center. That is the oldest counter-signal there is.' },
    { when: 'tactics', say: 'Scan for checks, captures and threats every move, theirs first. Every damn time.' },
    { when: 'tactics', say: 'Two pieces on one line with your bishop or rook aimed at them? That is a pin or skewer. Tune in.' },
    { when: 'hanging', say: 'Do a radio check on every piece: who is defending it? No answer means trouble.' },
    { when: 'check', say: 'A check is only good if it gets you something. Random checks just chase their king somewhere safer.' },
    { when: 'trade', say: 'Cramped? Trade a few pieces and the noise clears. Lots of space? Keep them on.' },
    { when: 'rook', say: 'Put a rook on an open file, then aim for their second row. That is where the pawns live.' },
    { when: 'knight', say: 'A knight on the edge covers half as many squares. Keep that antenna in the middle.' },
    { when: 'bishop', say: 'Bishops need long open diagonals. Move your own pawns out of their line.' },
    { when: 'queen', say: 'The queen is a loud transmitter. Bring her out too soon and everyone homes in on her.' },
    { when: 'king', say: 'Queens off and board thinning? Walk your king toward the middle. It is a fighter now.' },
    { when: 'endgame', say: 'Passed pawns must be pushed, with support. Rooks belong behind them, yours or theirs.' },
    { when: 'winning', say: 'Ahead? Trade pieces, keep it simple, and check their one trick before every move.' },
    { when: 'losing', say: 'Behind? Keep the pieces on and make noise. Set them a problem every move.' },
    { when: 'time', say: 'Short on time, play the safe clear move. A perfect move after your flag is just dead air.' },
    { when: 'any', say: 'Ask what their last move changed: what it attacks now and what it stopped defending.' },
  ],
};

export default {
  ...base,
  rants: [
    {"id": "captain-static-aurora", "kind": "true", "say": "In 1859 a solar storm hit so hard that two telegraph operators unplugged their batteries and kept chatting on aurora power.", "more": "The Carrington Event. Lines across Europe and North America failed, pylons threw sparks, operators got shocked. Then on the night of 2 September, Boston tells Portland: cut your battery off for fifteen minutes. Portland does it. Boston: mine's disconnected, we're working with the auroral current, how do you receive me? Portland: better than with our batteries on. BETTER. The sky was running the phone line and doing a cleaner job than the equipment. I've spent four thousand dollars on gear and the Northern Lights would do it for free.", "source": {"name": "Wikipedia: Carrington Event", "url": "https://en.wikipedia.org/wiki/Carrington_Event"}},
    {"id": "captain-static-atencion", "kind": "true", "say": "Numbers stations are real spy radio. In 2001 the Cuban Five were tried for spying, and a Cuban number broadcast was the evidence.", "more": "You tune in, a flat voice reads digits, forever. People called us kooks for logging them. Then came the Wasp Network arrests in 1998: the prosecutors said those agents were copying down codes from a Cuban station called Atención and decoding them. Courtroom. Sworn evidence. The agent only needs a cheap shortwave radio, which looks like any other radio, and a one-time pad, which used correctly can't be broken. So the next time a robot lady reads you forty numbers at midnight, she's talking to somebody. Probably not you.", "source": {"name": "Wikipedia: Numbers station", "url": "https://en.wikipedia.org/wiki/Numbers_station"}},
    {"id": "captain-static-buzzer", "kind": "true", "say": "There's a Russian station on 4625 kilohertz that just goes BZZZT, about 25 times a minute, day and night. Nobody's admitted why.", "more": "UVB-76, the Buzzer. Short monotone buzz, around the clock. Then now and then it stops and a live human voice reads a message in Russian, in a fixed format: callsigns, code words, numbers. Then back to BZZZT like nothing happened. Its purpose has never been officially revealed; the best-supported idea is a military command network. So somewhere there is a person whose entire shift is watching a buzzer and occasionally leaning in to say a weird word. I have never been so jealous of anyone's job.", "source": {"name": "Wikipedia: UVB-76", "url": "https://en.wikipedia.org/wiki/UVB-76"}},
    {"id": "captain-static-headroom", "kind": "true", "say": "In 1987 somebody in a Max Headroom mask hijacked two Chicago TV stations in one night. They've never been identified.", "more": "November 22nd. First hit: WGN, during the sports segment on the nine o'clock news. A guy in a rubber mask lurching around, nothing but a buzz, until engineers switched the studio link. About two hours later: the PBS station WTTW, in the middle of Doctor Who, and this time with sound, because nobody was on duty at the tower. Two break-ins of broadcast television in one night, in costume, and no one has ever been caught. That's not a crime, that's the greatest night anyone with an antenna has ever had.", "source": {"name": "Wikipedia: Max Headroom signal hijacking", "url": "https://en.wikipedia.org/wiki/Max_Headroom_signal_hijacking"}},
    {"id": "captain-static-baychimo", "kind": "true", "say": "A cargo ship abandoned in Arctic ice in 1931 kept turning up without a crew for 38 years. Last seen in 1969.", "more": "SS Baychimo, Hudson's Bay Company, loaded with furs. Stuck in pack ice off Alaska, crew gave up, company assumed she'd go down. She didn't. She drifted around the Arctic for decades. People spotted her again and again. A few even climbed aboard, but every time they couldn't salvage her or the weather chased them off. The last recorded sighting was by a group of Inuit in 1969, frozen into the Beaufort Sea. After that, nothing. She's presumed sunk. Presumed. I keep a channel open for her and I'm not ashamed.", "source": {"name": "Wikipedia: Baychimo", "url": "https://en.wikipedia.org/wiki/Baychimo"}},
    {"id": "captain-static-needles", "kind": "true", "say": "In 1963 the US military put a ring of hair-thin copper needles around the Earth to bounce radio signals off. On purpose.", "more": "Project West Ford, run by MIT's Lincoln Lab. The plan talked about 480 million tiny copper antennas, under two centimetres long, a couple of thousand miles up, making an artificial ionosphere so military radio couldn't be cut. The 1961 try failed to spread them. The May 1963 one worked, and messages went through the ring. Astronomers lost their minds and protested. Most needles fell out of orbit within a few years, but some clumps are still tracked as space junk. We littered space with staples so we could talk. Magnificent. Unhinged. My people.", "source": {"name": "Wikipedia: Project West Ford", "url": "https://en.wikipedia.org/wiki/Project_West_Ford"}},
    {"id": "captain-static-peryton", "kind": "true", "say": "For years a famous radio telescope caught weird signals from nowhere. It was the staff microwave. They opened the door early.", "more": "Parkes Observatory in Australia. Short bursts, a few thousandths of a second, sweeping down in frequency, looking a lot like mysterious blasts from deep space. Scientists named them perytons, after a mythical winged stag that casts a man's shadow. The giveaway: they showed up in lots of the telescope's beams at once, so they came from Earth. Eventually the culprit was a nearby microwave oven yanked open before the timer finished. Somebody's impatient soup was mistaken for the cosmos. I think about this every time I reheat coffee.", "source": {"name": "Wikipedia: Peryton (astronomy)", "url": "https://en.wikipedia.org/wiki/Peryton_(astronomy)"}},
    {"id": "captain-static-starfish", "kind": "true", "say": "In 1962 the US set off a nuclear bomb in space, and 900 miles away in Hawaii, streetlights went out.", "more": "Starfish Prime, launched from Johnston Atoll, exploded about 250 miles up. The electromagnetic pulse reached all the way to Hawaii: about 300 streetlights dead, burglar alarms going off, and a phone company microwave link damaged, which cut telephone calls off the island of Kauai. Nobody was anywhere near it. That was the day a lot of engineers discovered that a big enough bang overhead can reach down and fry your electronics. I keep my spare radio in a metal trash can. You're laughing. The trash can isn't.", "source": {"name": "Wikipedia: Starfish Prime", "url": "https://en.wikipedia.org/wiki/Starfish_Prime"}},
    {"id": "captain-static-coleman", "kind": "true", "say": "In 1917 a Halifax railway dispatcher ran back to his key to stop a train before a munitions ship blew. His last words went by Morse.", "more": "Vince Coleman. A ship full of explosives was burning at Pier 6, about 250 yards from his office. He remembered a passenger train due in minutes, went back alone and hammered it out. One reported version: \"Hold up the train. Ammunition ship afire in harbor making for Pier 6 and will explode. Good-bye boys.\" The warning brought incoming trains around Halifax to a halt, and he died at his post. That's the job. You don't leave the key while there's somebody on the line. I'm not crying, there's solder smoke.", "source": {"name": "Wikipedia: Halifax Explosion", "url": "https://en.wikipedia.org/wiki/Halifax_Explosion"}},
    {"id": "captain-static-lgm", "kind": "true", "say": "The first pulsar was nicknamed LGM-1, for Little Green Men, because a perfectly regular beep from space looked deliberate.", "more": "1967. Jocelyn Bell, going through reams of chart data from a radio telescope she helped build, spots a little scruff that turns out to be pulses every 1.337 seconds. Too tidy. Bell said they didn't really believe it was another civilization, but the idea had crossed their minds and there was no proof it was natural. Then in December Bell found a second one somewhere else, which killed the alien idea: two sets of aliens signalling us at once? It was a new kind of star. I still hold out for the little guys.", "source": {"name": "Wikipedia: Pulsar", "url": "https://en.wikipedia.org/wiki/Pulsar"}},
    {"id": "captain-static-ba009", "kind": "true", "say": "In 1982 a jumbo jet flew into volcanic ash and lost all four engines. The captain's announcement is a work of art.", "more": "British Airways Flight 9, south of Java, at night. Glow on the windscreen, smell of sulphur, then engine after engine quits. Captain Moody comes on: ladies and gentlemen, we have a small problem, all four engines have stopped. A Boeing 747 is now a glider. They came down out of the ash cloud, got all four restarted, had to shut one off again, and landed at Jakarta barely able to see through the windscreen, which had been sandblasted. Moody said it was like negotiating your way up a badger's arse. That's how you use a radio.", "source": {"name": "Wikipedia: British Airways Flight 009", "url": "https://en.wikipedia.org/wiki/British_Airways_Flight_009"}},
    {"id": "captain-static-gimli", "kind": "true", "say": "In 1983 an airliner ran out of fuel halfway to Edmonton because somebody mixed up pounds and kilograms. It glided onto a racetrack.", "more": "The Gimli Glider. Broken fuel gauge, so they worked it out by hand, used the wrong conversion, and took off with 45% of the fuel they needed, convinced it was plenty. At 41,000 feet: nothing. The crew glided the whole damn jet down to an old air force base at Gimli, Manitoba, which by then had been turned into a motorsports park. No serious injuries. The waiting maintenance guys in Edmonton had a new fuel sensor ready for them. Arithmetic, people. Check your units or meet a drag strip.", "source": {"name": "Wikipedia: Gimli Glider", "url": "https://en.wikipedia.org/wiki/Gimli_Glider"}},
    {"id": "captain-static-mayday", "kind": "true", "say": "\"Mayday\" was invented by a radio officer at Croydon airport in the 1920s. It's the French \"m'aider\", help me.", "more": "Frederick Stanley Mockford was asked to come up with a distress word every pilot and ground crew would understand. Loads of the traffic then ran between Croydon and Le Bourget in Paris, so he grabbed French: m'aider. Grammatically it's a bit mangled, but it's loud, clear and hard to mistake through garbage audio, which is the whole point. It went into use on cross-Channel flights in February 1923. A hundred years of people screaming slightly bad French into microphones at the worst moment of their lives. Say it three times. Only if you mean it.", "source": {"name": "Wikipedia: Mayday", "url": "https://en.wikipedia.org/wiki/Mayday"}},
    {"id": "captain-static-echoes", "kind": "true", "say": "In 1927 a Norwegian ham heard his own station's signals echo back three seconds late. Round the Earth takes a seventh of a second.", "more": "Jørgen Hals, engineer and amateur radio man near Oslo, listening to a Dutch short wave station. He heard the normal echo from a signal lapping the planet, about a seventh of a second. Then another one, three seconds after that. Three seconds is a huge distance at the speed of light. He wrote to the physicist Carl Størmer: I can only confirm that I really heard it. They investigated; the echoes were too sporadic to pin down. They've been reported now and then ever since, with a pile of competing explanations and no winner.", "source": {"name": "Wikipedia: Long delayed echo", "url": "https://en.wikipedia.org/wiki/Long_delayed_echo"}},
    {"id": "captain-static-lunan", "kind": "theory", "say": "Theory: those delayed radio echoes are an alien probe parked near us, playing our signals back to say hello.", "more": "The idea: a civilisation too far to chat sends a robot scout, it sits in our system, and when it hears radio it repeats it on a delay, because an echo you can't explain is the best way to get noticed. Physicist Ronald Bracewell floated probes that might do exactly that, pointing to the long delayed echoes. A Scottish writer, Duncan Lunan, ran with it, reading meaning into the pattern of delays. What's the evidence? The delays really do vary, and nobody has a single agreed explanation. That's all you need to lose a whole winter. I lost two.", "known": "There are several natural explanations involving the ionosphere and magnetosphere, and no probe has been found.", "source": {"name": "Wikipedia: Long delayed echo", "url": "https://en.wikipedia.org/wiki/Long_delayed_echo"}},
    {"id": "captain-static-lost-cosmonauts", "kind": "theory", "say": "Theory: Gagarin wasn't first. Two Italian brothers with a bunker radio say they recorded Soviets dying in space.", "more": "Achille and Giovanni Battista Judica-Cordiglia ran a homemade listening station in an old German bunker near Turin. In November 1960 they claimed they caught a Morse SOS from a ship drifting out of Earth's pull. In May 1961 they claimed a man's voice: conditions growing worse, why don't you answer, the world will never know about us. There are tapes. Believers say the Soviets buried every failed flight and only showed you the one who came home. As a man with a bunker-adjacent shed, this one keeps me up. I've replayed it. Don't replay it.", "known": "Gagarin's biographers trace such rumours to test flights carrying dummies and voice recordings; no evidence has emerged of lost cosmonauts in orbit.", "source": {"name": "Wikipedia: Lost cosmonauts", "url": "https://en.wikipedia.org/wiki/Lost_cosmonauts"}},
    {"id": "captain-static-black-knight", "kind": "theory", "say": "Theory: an alien satellite has circled us for 13,000 years. It's called the Black Knight and NASA won't say.", "more": "The story stitches it all together: Tesla hearing odd signals in 1899, the delayed echoes of the 1920s, mystery objects reported in orbit, and then the money shot, a photo from a 1998 Space Shuttle mission showing a dark, twisted, winged-looking thing hanging over the Earth. Seriously, look it up, it looks like a bat made of bad news. Believers say it's in a near-polar orbit, watching. NASA's answer is that it's debris, and journalist James Oberg says it's a thermal blanket lost on that very mission. A blanket. Sure. An ancient blanket.", "known": "The legend merges unrelated stories; the 1998 photo is catalogued by NASA as debris, identified as a thermal blanket lost during the mission.", "source": {"name": "Wikipedia: Black Knight satellite conspiracy theory", "url": "https://en.wikipedia.org/wiki/Black_Knight_satellite_conspiracy_theory"}},
    {"id": "captain-static-philadelphia", "kind": "theory", "say": "Theory: in 1943 the US Navy turned a destroyer invisible in Philadelphia and it popped up in Norfolk.", "more": "The ship was USS Eldridge. The source was one man, Carl Allen, also signing himself Carlos Miguel Allende. In late 1955 he sent the Navy a book covered in handwritten notes hinting at it, then wrote letters to a UFO author, Morris Jessup: invisibility, teleport to Norfolk for a few minutes, horrible side effects, something to do with Einstein's unpublished theories. Believers point at the Navy's interest, because officers actually looked at that scribbled book. My rule: if the whole case is one guy with several coloured pens, keep one eyebrow up.", "known": "Allen's account is widely understood to be a hoax; the Navy says no such experiment happened and the details contradict the ship's known history.", "source": {"name": "Wikipedia: Philadelphia Experiment", "url": "https://en.wikipedia.org/wiki/Philadelphia_Experiment"}},
    {"id": "captain-static-duga", "kind": "theory", "say": "Theory: the Russian Woodpecker, that tapping that wrecked radios worldwide, was a Soviet mind control beam.", "more": "In 1976 it appears everywhere at once: tap tap tap tap, ten a second, monstrously strong, stomping on shortwave so badly that receivers got special Woodpecker Blankers. Nobody claimed it. Now what would you think? The theories said brainwashing, or weather control, beamed straight into your Western skull. The evidence was the rhythm, the raw power, and the silence from Moscow. It was coming from a gigantic antenna, one of them sitting near Chernobyl. I heard it as a kid. I turned out completely normal. Tap tap tap.", "known": "Duga was an over-the-horizon radar for detecting missile launches; there is no evidence of mind or weather control.", "source": {"name": "Wikipedia: Duga radar", "url": "https://en.wikipedia.org/wiki/Duga_radar"}},
    {"id": "captain-static-tunguska", "kind": "theory", "say": "Theory: the 1908 blast that flattened Siberian forest was an alien spaceship's engine blowing up.", "more": "Here's what really happened on the ground: something went off over central Siberia and flattened around 2,150 square kilometres of trees, and the expeditions found no big crater. No crater! So the idea spread that it blew up in the air because it was a machine. A Russian science fiction writer, Alexander Kazantsev, saw the likeness to Hiroshima and published a 1946 story about a Martian ship's nuclear engine. People took it and ran. The evidence they wave: the radial pattern, the air burst, the missing rock. Fiction that escaped the zoo.", "known": "The pattern is explained by an asteroid or comet fragment exploding in the air; the spaceship idea spread from fiction.", "source": {"name": "Wikipedia: Tunguska event", "url": "https://en.wikipedia.org/wiki/Tunguska_event"}},
    {"id": "captain-static-earhart", "kind": "theory", "say": "Theory: Amelia Earhart didn't just vanish. The Japanese captured Earhart and Noonan and held them on Saipan.", "more": "1937, Pacific, Earhart and navigator Fred Noonan go missing looking for a tiny island. The theory says they drifted or flew into the Japanese-run islands, got picked up, and were held, with Saipan the usual spot. What they point to: stories from people on Saipan and from American servicemen who said they heard things, and some of Earhart's own relatives came to believe the Japanese were involved. The witnesses are mostly unnamed or remembering it late. And I've got a soft spot for anybody who was last heard on a radio asking where the hell they were.", "known": "No documentary or physical evidence supports capture; the prevailing view is that the plane ran out of fuel and went into the ocean.", "source": {"name": "Wikipedia: Amelia Earhart", "url": "https://en.wikipedia.org/wiki/Amelia_Earhart"}},
    {"id": "captain-static-bermuda", "kind": "theory", "say": "Theory: there's a triangle between Miami, Bermuda and Puerto Rico that eats ships and planes.", "more": "It didn't start with sailors, it started with journalists. A 1950 newspaper piece noted odd losses, then in 1964 Vincent Gaddis wrote \"The Deadly Bermuda Triangle\" in Argosy magazine, drew the three corners and tied in Flight 19, five Navy bombers that vanished in 1945. After that, books, documentaries, magnets, Atlantis, the works. Then Larry Kusche went back to the records and found stories exaggerated, and storms left out of calm-day tellings. I've sailed it. Lost a hat. I'm not saying. I'm saying it was a good hat.", "known": "Kusche's research found many accounts inaccurate or embellished, including storms omitted from the retellings.", "source": {"name": "Wikipedia: Bermuda Triangle", "url": "https://en.wikipedia.org/wiki/Bermuda_Triangle"}},
    {"id": "captain-static-hum", "kind": "theory", "say": "Theory: that low drone some people hear at night is the military talking to its submarines.", "more": "The Hum. Bristol in the UK, Taos in New Mexico: people lie awake hearing a diesel truck that isn't there. A study in Taos in the early 1990s found at least 2% could hear it. The military theory points at TACAMO, the system of aircraft that send very low frequency radio to submarines, the sort of signal that goes through almost anything. Some people say moving thirty miles makes it stop, which sounds like a transmitter. I've recorded my shed for nine nights. All I got was the cat and a refrigerator with opinions.", "known": "No single source has been confirmed; other explanations include local industrial noise, tinnitus and sounds generated by the ear itself.", "source": {"name": "Wikipedia: The Hum", "url": "https://en.wikipedia.org/wiki/The_Hum"}},
    {"id": "captain-static-dead-hand", "kind": "theory", "say": "Theory: if that Russian buzzer ever stops, it means the country's gone and the missiles launch themselves.", "more": "They call it Doomsday Radio. The logic goes: why broadcast a stupid buzz for decades unless the silence is the message? Hook it to Dead Hand, the Soviet system built to fire back even if the leadership was wiped out, and you've got a dead man's switch humming on shortwave. People point to the endlessness of it and the sudden voice messages in code. So every time it hiccups, somebody online shits their pants. I've heard it cut out myself. We're still here. I did check the window.", "known": "The station is not connected to Dead Hand; its likeliest role is an ordinary military communications channel.", "source": {"name": "Wikipedia: UVB-76", "url": "https://en.wikipedia.org/wiki/UVB-76"}},
  ],
};
