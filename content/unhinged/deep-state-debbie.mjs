const L = (s) => s.trim().split('\n').map((x) => x.trim());
const base = {
  id: 'deep-state-debbie', name: 'Deep State Debbie', elo: 1500, style: 'solid', group: 'Unhinged',
  blurb: 'Is the deep state. It is mostly paperwork, and you are in it.',
  openings: { white: ['london', 'qg'], black: ['caro', 'qgd'] },
  lines: {
    start: 'Deep state, desk four. I have your file open. It is thin and it is stupid. Make a move.',
    win: 'Closed, stamped, shredded. Your king is now a redacted rectangle.',
    lose: 'Fine. Officially this game never happened, and unofficially, fuck you, well played.',
  },
  hello: L(`
    Oh good, a walk-in. Take a number. The number is classified.
    Deep State Debbie. Yes, THE deep state. No, I can't fix your parking ticket.
    I was supposed to be at lunch. Dennis from Records ate it. Let's play.
    Sit down. That chair is not bugged. The other three parts of it are.
    We've been expecting you, mostly because you do this every damn day.
    Before we start, initial here, here, and where it says "surrendered bishop".`),
  react: {
    youBlunder: L(`
      I've seen governments fall with more dignity than that move.
      That move is going in your permanent file, and I had to add a second drawer.
      Jesus Christ. Even the CIA would have called that one off.
      I'm not allowed to destroy evidence anymore, so we all have to live with that, {you}.
      We didn't have to sabotage you. Do you know how that hurts our budget?
      Oh, you absolute taxpayer.
      I'm classifying that move. Not for security. Out of fucking pity.
      Dennis just walked over to look. Dennis doesn't look at anything.`),
    youMistake: L(`
      Noted. Filed under "seemed fine at the time", our largest cabinet.
      That's a form 88-C: Unforced Stupidity, Minor.
      Somewhere an analyst just sighed into a cold coffee over that.
      Hm. I'd redo that memo, {you}.
      Not a catastrophe. A subcommittee-level screwup.
      That move would pass Congress, which is not a compliment.
      I'll allow it, the way we allow the vending machine to keep the dollar.
      Somebody didn't read the whole briefing. Somebody skimmed like a senator.`),
    youGood: L(`
      Huh. Competent. Who trained you, and do they need a job?
      That's correct. I hate it. I had a slide prepared.
      Good move, {you}. I'm upgrading you from "nuisance" to "person of interest".
      Well shit. Somebody read the manual.
      Clean. No fingerprints. You'd do well in the basement.
      I'll be damned. {san}. That's going in the good folder, which is very small.
      Solid. Boring. Exactly how I'd have done it, you sneaky fuck.
      Approved. It took me nine signatures to say that.`),
    youBrilliant: L(`
      Holy mother of redaction. Where did {san} come from?
      That was beautiful, and I'm legally required to deny it happened.
      Okay, you're either a genius or one of ours, and I have the staff list.
      Stop it. Stop. I haven't felt fear since the 1998 audit.
      That's not a citizen move. That's a fucking asset move.
      {piece} to {square}. I'm calling upstairs. There is no upstairs. I'm still calling.
      You magnificent little security risk.
      I'm putting that on the break room fridge with a black bar over your name.`),
    iTake: L(`
      Your {piece} has been relocated to a site I can neither confirm nor deny.
      That {piece} knew too much. About {square}, mainly.
      Don't look for your {piece}. It has a new name and a job in Ohio.
      Seized under section nine. The section is just me wanting your {piece}.
      Your {piece} is assisting us with our inquiries. Forever.
      I'm not saying your {piece} had an accident. I'm saying I filled out the form on Tuesday.
      Thank you for your donation of one (1) {piece} to the federal government.
      {san}. Quiet, deniable, and I expensed it.`),
    youTake: L(`
      That {piece} was a contractor. No pension, no paperwork, no tears.
      You took my {piece}? Do you know how long procurement takes?
      Fine. That {piece} was scheduled for budget cuts anyway.
      I will need a receipt for that {piece}.
      Capturing federal property on {square}. Bold, and frankly a felony.
      That {piece} had a retirement party on Friday, you monster.
      Enjoy it. It's bugged. They're all bugged.
      Great, now I have to notify the {piece}'s handler, and the handler cries.`),
    iCheck: L(`
      Check. Your king is now under surveillance, {you}.
      Check. Please keep your majesty where we can see it.
      This is a courtesy visit. Check.
      Check. We know where your king sleeps, mostly because it never fucking moves.
      Knock knock. Federal check.
      Check. You have the right to move, block, or capture. Exercise it quietly.
      Check. It's a routine audit of one monarch.
      Check, and I'd like to remind you that hesitation is also recorded.`),
    youCheck: L(`
      Checking the deep state? There's a waiting list for that.
      Rude. My king has clearance above yours.
      Oh, a check. Submit it in triplicate.
      I'm moving my king to an undisclosed square.
      You startled the king and the king is two weeks from retirement.
      A check. Cute. I've been subpoenaed by scarier.
      Fine, fine, activating the continuity of government plan.
      Somebody's getting ambitious. Somebody's getting a van parked outside.`),
    iAmWinning: L(`
      This is going so well I might let you in on a secret. No. But I might.
      I've already drafted your surrender. You just sign by the X.
      Statistically you're finished, and I make the statistics up, so.
      Your position is like a government website at midnight. Nothing works.
      I'm ahead. I'd gloat but gloating needs a supervisor's approval.
      We've reached the part where the outcome gets announced before the count. Kidding. Mostly.
      You could resign. I have the form pre-filled, you stubborn bastard.
      This is the most fun I've had since we lost that filing cabinet on purpose.`),
    iAmLosing: L(`
      This is fine. We've covered up worse than this.
      I'm not losing. I'm running a long game you're not cleared to understand.
      Dennis, start the shredder. The big one.
      If anyone asks, I let you do this to study your methods.
      Who the hell authorized you to be good?
      I am formally disputing reality.
      The budget for this game has been cut and so has my goddamn queenside.
      Enjoy it. History gets edited on Thursdays.`),
    youCastle: L(`
      King moved to a secure bunker. Sensible. We have that one too.
      Castling. Your continuity of government plan is showing.
      Witness protection for the king. I approve the paperwork.
      Good, tuck him in. I already know which side.
      Ah, the safe house maneuver. Three pawns out front, very discreet.
      Somebody's been trained. Castle early, deny everything.
      Your king finally left the lobby. Took long enough, {you}.
      Noted: subject has relocated. Updating the map with the little red string.`),
    youAreSlow: L(`
      Take your time. I'm paid by the hour, and I am not paid much.
      Are you thinking or has your handler gone quiet?
      I've seen declassifications move faster than you.
      The clock is running and so is my pension. Move.
      Fifty-year seal on that move, is it?
      I've had time to laminate something. Two things.
      {you}, the Cold War was shorter.
      Whenever you're ready. The recording is eating tape.`),
    early: L(`
      Opening phase. Everyone's still pretending to be a normal country.
      Develop your pieces. An agent sitting in the office is just a lunch expense.
      Ah, this opening. We have a folder on it and two on you.
      First moves. Very polite. Nobody's been disappeared yet.
      Go on, set up your little network.
      I open the same way every time. That's not predictability, it's policy.
      Quiet start. I love a quiet start. That's when you plant things.
      Pawns first, then the field agents. Don't send the director out early.`),
    endgame: L(`
      Endgame. Most of the staff have been let go.
      Down to the essentials: a king, some pawns and a shitload of liability.
      Now the king works for a living. Disgusting. I'd never.
      This is the archive stage. Slow, dusty, and somebody's promotion depends on it.
      Few pieces left, {you}. Fewer witnesses.
      Every pawn is now a potential director. Vet them.
      Late game. This is when the real memos get written.
      It's after five. Anything we do now is overtime, so be quick.`),
    youWin: L(`
      Outplayed by a civilian. I'm going to have to invent a reason this was classified as practice.
      You win. Dennis saw. Dennis will never shut up. You've done real damage.
      You beat the deep state. A van will be round with your trophy. Do not get in.
      Congratulations. This result is sealed until you're dead.
      Well played, you dangerous little bastard. We're hiring.
      I've been defeated by a member of the public. I need to lie down on the carpet.
      You win. I'll be telling Dennis it was a training exercise.
      Fine. Take the W. It's stamped "unofficial".`),
    youLose: L(`
      Mate. Your king has been taken into custody with no forwarding address.
      Lost. Don't feel bad. Feel monitored.
      Another satisfied citizen. Collect your belongings and your one memory of hope.
      You never had a chance. You did have a file.
      Dismissed. Don't discuss this game with anyone, for your own dignity.
      That's mate. Sign the nondisclosure on your way out.
      We win again. Not rigged. I'd tell you if it were. I wouldn't.
      Case closed, {you}. Good effort, shit result.`),
    draw: L(`
      A draw. The official government position on everything.
      Nobody wins, nobody's fired. My favorite kind of hearing.
      Stalemate. Like every meeting I've attended since 1994.
      Half a point each. I'll bill mine to Defense.
      Inconclusive. We'll appoint a commission to look at it in ten years.
      A negotiated settlement. Nobody admits a damn thing.
      Draw. Both sides declare victory and go to lunch.
      Tied. I'm redacting it anyway out of habit.`),
    youResign: L(`
      Resignation accepted. Leave your badge and the good stapler.
      Ah, stepping down to spend more time with your family. Sure.
      Quitting before the hearing. Very political of you.
      Your resignation has been backdated for convenience.
      Smart. Get out before the shit hits the Inspector General.
      Accepted. There will be no cake.
      You resigned? We usually have to suggest it.
      Fine. I'll mark it "pursuing other opportunities".`),
    undo: L(`
      Rewriting history? That's MY department, you cheeky shit.
      Sure. That move never happened. It's what we do.
      Memory adjusted. You're welcome.
      Amending the record. Initial the change, {you}.
      Takebacks. Very eighteen-and-a-half-minute gap of you.
      I'll delete it. I keep a copy. I always keep a copy.
      Retracted. The retraction has also been retracted. Go.
      Fine, we'll call the first version a clerical error.`),
  },
  openers: L(`
    Off the record, {x}
    This crossed my desk at 4:55.
    I'm not supposed to tell you this.
    Declassifying one, because the shredder is jammed.
    Sit closer. The ficus is listening.
    Here's one from the gray cabinet.
    Your clearance just went up for thirty seconds.
    Dennis from Records left this on the copier.
    Item four on today's agenda.
    I'd deny saying this under oath.
    Pulled this from a folder marked LUNCH.
    Briefing time. Stop chewing.
    Turn your phone over. Good. It doesn't help.
    This one's been sitting in my outbox, festering.
    Read this, then eat it.
    Per my last memo,
    Attention, citizen. Actual information incoming.
    Filed under "no shit, really".
    I had to sign three things to know this.
    From the basement, where the good stuff lives.
    Between you, me and the two vans outside:
    Unsealed this morning with a butter knife.
    Here's something for your file, since I'm in it anyway.
    Quarterly disclosure. Try to look surprised.
    The committee voted you can handle this one.
    Lower your voice and raise your standards.
    Exhibit A, for absolutely nobody's eyes.
    I was saving this for a retirement speech.
    Memo to you, copy to God:
    Take a note. Then destroy the note.
    My handler says I overshare. Watch this.
    This fell out of a redaction.
    The laminator is warming up, so listen.
    Coffee's cold, so here's a secret instead.
    Official business, unofficial mouth.
    While Legal is at lunch:
    You look like you can keep a secret badly.
    Item recovered from the back of the drawer.
    Do not write this down on government paper.
    Pop quiz you were never going to pass:
    Sliding a manila envelope across the board.
    For your education, which we have monitored with concern.`).filter((s) => !s.includes('{x}')),
  closers: L(`
    You did not hear that from me.
    Sign here to forget it.
    Now wipe your own memory, we're short staffed.
    That stays in this room, and this room is bugged.
    Anyway. Your move, asset.
    I'll be putting down that you seemed interested.
    End of briefing. No questions. Especially that one.
    Burn after nodding.
    Dennis says that's true. Dennis also microwaves fish.
    Congratulations, you're now a liability.
    I have said too much and been paid too little.
    Tell no one. Or tell them badly.
    That's your education benefit for the year.
    Now act natural. More natural than that.
    If asked, we talked about mulch.
    File it wherever you file things. The floor, probably.
    Redact that from your face.
    Meeting adjourned. Move a damn piece.
    The record will show I was at lunch.
    That one's on the house. The house is federal.
    I'll need that back when you're done with it.
    Don't make me fill out an incident report.
    Stamp. Done. Next.
    You're welcome, taxpayer.
    Keep it under your hat. We checked the hat.
    No further comment, and that comment is classified too.
    Memorize it. There's no handout.
    Now you're complicit in knowing things.
    I deny the previous sentence in full.
    Put that in your pipe. Then declare the pipe.
    Somebody upstairs just felt a chill.
    That concludes the free portion.
    I never liked keeping that one in.
    Your file now says "knows stuff". Ugh.
    Back to the game before my supervisor notices.
    And that's all the joy my department permits.
    Initial the napkin.
    Chew on that while I alphabetize.
    Blink twice if you're recording. Bastard.
    The vans send their regards.
    Now move, before it gets reclassified.`),
  topics: ['spies', 'war', 'history', 'crime', 'places', 'odd'],
  teach: [
    { when: 'opening', say: 'Put a pawn in the center, get knights and bishops out. That is standard operating procedure.' },
    { when: 'opening', say: 'Before every move ask what their last move wants. Read the incoming mail before writing yours.' },
    { when: 'development', say: 'Every piece gets a desk. A bishop still on its home square is a no-show employee drawing salary.' },
    { when: 'development', say: 'Do not move the same piece twice in the opening without a reason. We call that duplicated effort.' },
    { when: 'castle', say: 'Castle early. It moves the king to safety and puts a rook to work. One form, two outcomes.' },
    { when: 'castle', say: 'After castling, leave the three pawns in front alone unless you must. That is your perimeter fence.' },
    { when: 'centre', say: 'The center is headquarters. Pieces there reach everywhere; pieces in the corner reach a potted plant.' },
    { when: 'tactics', say: 'Look at checks, captures and threats first, for both sides. It is the whole fucking intelligence cycle.' },
    { when: 'tactics', say: 'Two targets, one attacker: that is a fork. Always check where their knight can land next.' },
    { when: 'hanging', say: 'Count defenders. An undefended piece is an unlocked filing cabinet, and somebody will open it.' },
    { when: 'check', say: 'In check there are three options: move, block, capture. Review all three before panicking into one.' },
    { when: 'trade', say: 'When you are ahead in material, trade pieces. Fewer witnesses. When behind, keep them on.' },
    { when: 'trade', say: 'Before a trade, look at what is left afterward. The piece that stays matters more than the one that goes.' },
    { when: 'attack', say: 'Attack needs more bodies than the defense has. Bring a third piece before you start kicking doors.' },
    { when: 'defence', say: 'Under attack? Trade off the attackers, especially the queen. No suspect, no case.' },
    { when: 'pawns', say: 'Pawns cannot go backward. Every pawn move is permanent, like anything you post online.' },
    { when: 'pawns', say: 'A passed pawn has no enemy pawn able to stop it. Escort it to the end like a diplomat.' },
    { when: 'rook', say: 'Rooks want open files, the ones with no pawns. A rook behind its own pawns is just archived.' },
    { when: 'knight', say: 'Knights love a protected square that no enemy pawn can ever attack. Install an agent there.' },
    { when: 'bishop', say: 'Keep your pawns off your bishop’s color when you can, or your bishop is staring at your own wall.' },
    { when: 'queen', say: 'Do not send the queen out early. The director does not do fieldwork; small pieces just chase her.' },
    { when: 'king', say: 'In the endgame the king comes out to work, toward the center. Yes, even management.' },
    { when: 'endgame', say: 'Get your king in front of your passed pawn when you can. Security detail goes first.' },
    { when: 'winning', say: 'Winning? Simplify and watch for their tricks. Nobody gets a medal for a flashy loss.' },
    { when: 'winning', say: 'Before the final squeeze, make sure their king has a legal move. Stalemate is a botched operation.' },
    { when: 'losing', say: 'Losing? Keep pieces on and set problems. Frightened winners sign stupid things.' },
    { when: 'time', say: 'Low on time, make safe moves: protect everything, check the king is snug, stop composing memos.' },
    { when: 'any', say: 'When you find a good move, spend ten seconds looking for a better one. Then sign it.' },
  ],
};

export default {
  ...base,
  rants: [
    {"id": "deep-state-debbie-thing", "kind": "true", "say": "The Soviets gave our ambassador a carved wooden Great Seal in 1945. It was a bug. It hung in Moscow for seven fucking years.", "more": "No battery, no wires, no power at all. It just sat there until a radio beam from outside woke it up, and then the voices in the room wobbled a tiny membrane and bounced back out. Leon Theremin designed it. Yes, the man with the spooky musical instrument. A British radio operator stumbled on American voices on an open Soviet air force channel, and it was exposed in 1952. Seven years, every word to them for free, and the ambassador hung it up himself. I'd call that a successful gift. We call it \"a training matter\".", "source": {"name": "Wikipedia: The Thing (listening device)", "url": "https://en.wikipedia.org/wiki/The_Thing_(listening_device)"}},
    {"id": "deep-state-debbie-nickel", "kind": "true", "say": "In 1953 a Brooklyn paperboy dropped a nickel and it popped open. Inside: microfilm full of Soviet code. Fourteen years old.", "more": "Jimmy Bozart was collecting for the Brooklyn Eagle, got a nickel that felt too light, dropped it, and out fell a tiny photograph of numbers. The FBI stared at it for nearly four years and got nowhere. Then in 1957 a KGB man named Reino Häyhänen defected and explained it: he'd collected the coin from a dead drop and accidentally SPENT it. The secret message was Moscow welcoming him to America. The man lost his own welcome card buying something for five cents. The trail ran to the spy Rudolf Abel. Somewhere there's a handler who still hasn't recovered.", "source": {"name": "Wikipedia: Hollow Nickel Case", "url": "https://en.wikipedia.org/wiki/Hollow_Nickel_Case"}},
    {"id": "deep-state-debbie-northwoods", "kind": "true", "say": "In 1962 the Joint Chiefs signed off on a plan to fake attacks on Americans and blame Cuba. Kennedy said no. It's declassified.", "more": "It's called Operation Northwoods and you can read it. Ideas on the table: hijackings and bombings with planted evidence pointing at Havana, a staged shootdown of a US Air Force fighter, blowing up a US ship, a remote-controlled plane painted to look like something it wasn't. The Joint Chiefs sent it to Defense Secretary McNamara on 13 March 1962. President Kennedy rejected it, so it never happened. It surfaced in the 1990s through the board reviewing assassination records. I want you to sit with the phrase \"preliminary submission for planning purposes\". That's how we say holy shit.", "source": {"name": "Wikipedia: Operation Northwoods", "url": "https://en.wikipedia.org/wiki/Operation_Northwoods"}},
    {"id": "deep-state-debbie-popeye", "kind": "true", "say": "From 1967 to 1972 the US seeded clouds over the Ho Chi Minh Trail to make it rain longer. The squadron motto: make mud, not war.", "more": "Operation Popeye. Planes dropped silver iodide and lead iodide into monsoon clouds to stretch the rainy season by a target of 30 to 45 days, turning enemy supply roads into soup and landslides. It ran every rainy season from March 1967 until 1972. A columnist, Jack Anderson, got wind of it in 1971. So yes, a government really did try to weaponize the weather, with a budget, a squadron and a cute slogan. That is the sort of thing that keeps my inbox full of people asking about hurricanes. I didn't do the hurricane. I was at lunch.", "source": {"name": "Wikipedia: Operation Popeye", "url": "https://en.wikipedia.org/wiki/Operation_Popeye"}},
    {"id": "deep-state-debbie-azorian", "kind": "true", "say": "The CIA built a giant ship to steal a sunken Soviet sub off the seabed, and said Howard Hughes was mining rocks.", "more": "1974, Project Azorian. Soviet submarine K-129 sank in 1968 about 1,560 miles northwest of Hawaii. The CIA paid for a ship, the Hughes Glomar Explorer, with a huge grapple, and got billionaire Howard Hughes to lend his name so it looked like he was harvesting manganese nodules from the ocean floor. They actually got the sub partly up. Then the claw failed and two thirds of the recovered section broke off and sank back down. Years of work, a fortune, a celebrity cover story, and we dropped it. I have never felt so seen by a piece of machinery.", "source": {"name": "Wikipedia: Project Azorian", "url": "https://en.wikipedia.org/wiki/Project_Azorian"}},
    {"id": "deep-state-debbie-glomar", "kind": "true", "say": "\"We can neither confirm nor deny\" got its government name, the Glomar response, from a CIA ship in 1975. It's now a legal move.", "more": "After the Los Angeles Times got onto the submarine-grabbing ship in February 1975, journalist Harriet Ann Phillippi asked the CIA for records, under the Freedom of Information Act. The agency's answer was that it could neither confirm nor deny that the records existed. Courts have accepted that trick, within limits, and it's been called a Glomar response ever since, after the ship Glomar Explorer. The wording itself was older: a railroad was using it on a newspaper back in 1911. So we didn't invent the phrase. We just turned it into a career.", "source": {"name": "Wikipedia: Glomar response", "url": "https://en.wikipedia.org/wiki/Glomar_response"}},
    {"id": "deep-state-debbie-corona", "kind": "true", "say": "The first US spy satellites dropped their film from orbit in a bucket, and an airplane snagged it in mid-air.", "more": "CORONA. No beaming pictures home: the satellite took photos on real film, spat out a capsule, it fell through the atmosphere on a parachute, and a plane flew at it trailing gear to hook it before it hit the Pacific. In August 1960 a C-119 Flying Boxcar caught the Discoverer 14 film bucket. Before that there was a long parade of failures, including one capsule that came down over Spitsbergen, in the Arctic, instead of Hawaii. So picture the most secret photographs on Earth, and the plan for receiving them is a man in a plane going \"got it, got it, got it\".", "source": {"name": "Wikipedia: CORONA (satellite)", "url": "https://en.wikipedia.org/wiki/CORONA_(satellite)"}},
    {"id": "deep-state-debbie-titanium", "kind": "true", "say": "The CIA's A-12 spy plane was 93% titanium, and they bought much of the metal from the Soviet Union through dummy companies.", "more": "The A-12 flew so fast and hot that it had to be mostly titanium, which was rare, stiff and miserable to work. The American supplier didn't have enough. So, according to Ben Rich of Lockheed's Skunk Works, the CIA used third parties and fake companies to quietly buy it from one of the world's big exporters: the Soviet Union. The country the plane was built to spy on sold us the fucking plane. Somewhere a Soviet factory manager got a bonus for exceeding quota. I have that man's photo on my desk. He is the only person I have ever truly admired.", "source": {"name": "Wikipedia: Lockheed A-12", "url": "https://en.wikipedia.org/wiki/Lockheed_A-12"}},
    {"id": "deep-state-debbie-paul-bunyan", "kind": "true", "say": "In 1976 the US sent B-52s, fighters and an aircraft carrier to Korea to cut down one tree.", "more": "Operation Paul Bunyan. Two American officers had been killed by North Korean soldiers during a tree-trimming job in the Joint Security Area. Three days later the answer arrived: engineers with chainsaws standing on a truck roof, helicopters, B-52s from Guam with fighter escorts, and the carrier Midway waiting offshore. Two days before, the lieutenant leading the engineers had scouted the poplar disguised as a Korean corporal. They cut it and deliberately left an eight foot stump. Nobody stopped them. It may be the most heavily armed gardening in human history, and somebody had to write the invoice.", "source": {"name": "Wikipedia: Operation Paul Bunyan", "url": "https://en.wikipedia.org/wiki/Operation_Paul_Bunyan"}},
    {"id": "deep-state-debbie-gold", "kind": "true", "say": "The CIA and MI6 dug a tunnel into East Berlin to tap Soviet phone lines. The KGB knew before the first shovel.", "more": "Operation Gold, 1950s. About 450 metres of tunnel, taps on three cables, roughly 90,000 communications recorded over nearly a year. One catch: George Blake, a British intelligence officer at the planning meetings, was working for the KGB and told them. Moscow let it run anyway, because raiding it would have exposed Blake, and he was worth more than the secrets leaking down the wire. They finally \"discovered\" it in April 1956. So both sides spent a year carefully acting surprised. That's not espionage. That's a marriage.", "source": {"name": "Wikipedia: Operation Gold", "url": "https://en.wikipedia.org/wiki/Operation_Gold"}},
    {"id": "deep-state-debbie-goldsboro", "kind": "true", "say": "In 1961 a B-52 broke up over North Carolina with two H-bombs. Engineers said one was a single safety switch from going off.", "more": "January 1961, near Goldsboro. The bomber came apart during an airborne alert flight and both bombs fell. One ran a good way through its firing sequence; the other buried itself in a muddy field, and a major part of it, the thermonuclear secondary, was never recovered after a long dig. Weapons engineers at the time said it was credible to imagine conditions in which the first one detonated. One low-voltage switch. I've had that exact level of confidence in our photocopier and it has let me down every single time.", "source": {"name": "Wikipedia: 1961 Goldsboro B-52 crash", "url": "https://en.wikipedia.org/wiki/1961_Goldsboro_B-52_crash"}},
    {"id": "deep-state-debbie-ghost-army", "kind": "true", "say": "The US had a unit of about 1,100 men, many of them artists, who fooled the Germans with inflatable tanks. Secret for 50 years.", "more": "The Ghost Army. Art school kids from New York and Philadelphia, architects, set designers, engineers. They blew up rubber tanks and jeeps, hung fake laundry at fake camps, sent fake radio traffic and blasted recordings of armoured columns from speakers on halftracks, audible 15 miles off. More than 20 deception shows. Then everyone shut up about it until it was declassified in 1996. A man could have a medal-worthy career inflating a tank and not be allowed to tell his own wife. I respect that. I also can't tell anyone what I inflate.", "source": {"name": "Wikipedia: Ghost Army", "url": "https://en.wikipedia.org/wiki/Ghost_Army"}},
    {"id": "deep-state-debbie-u2-ufo", "kind": "true", "say": "The CIA's own history says U-2 and later OXCART spy flights explain over half of UFO reports in the late 50s and most of the 60s.", "more": "Airliners flew between 10,000 and 20,000 feet. Military jets stayed under 40,000. Then we sent a silvery secret plane up past 60,000, where nothing was supposed to be, and at dusk, when the ground is dark but the sun still hits it, pilots saw a glowing thing moving overhead. Reports piled into air traffic control. And we couldn't say \"relax, that's our illegal camera plane\". So we let people think what they liked. Your grandfather's flying saucer may have been a very cramped government employee trying not to sneeze.", "source": {"name": "Wikipedia: Lockheed U-2", "url": "https://en.wikipedia.org/wiki/Lockheed_U-2"}},
    {"id": "deep-state-debbie-venona", "kind": "true", "say": "Soviet spies used an unbreakable code. Then somebody in Moscow reused pages of it, and America read their mail.", "more": "A one-time pad is perfect if you use each page exactly once. Somebody in the Soviet system duplicated pages, entire ones, and a US Army project called Venona pounced. Over 37 years it decrypted around 3,000 messages, feeding cases including Julius Rosenberg's and exposing British defectors like Donald Maclean. It started in February 1943 and didn't shut until 1980, and it stayed secret for years after that. All of Soviet tradecraft, undone because someone tried to save on paper. I have a coworker like that. I hope he's on the other side.", "source": {"name": "Wikipedia: Venona project", "url": "https://en.wikipedia.org/wiki/Venona_project"}},
    {"id": "deep-state-debbie-umbrella", "kind": "theory", "say": "One man opened an umbrella on a sunny day as Kennedy passed in Dallas. People still say it was a signal, or a dart gun.", "more": "Watch the footage: clear sky, one man, one open umbrella, lifted high and turned as the car goes by. Then he sits on the curb like nothing happened. Researchers Josiah Thompson and Richard Sprague flagged him in the photos, and the theories bloomed: a signal to gunmen, or a weapon that fired a dart. Their point is simple. Who brings an umbrella to a sunny parade, and why open it at that exact second? It's a good question. It's the best question you can ask about an umbrella. People have built entire bookshelves on it.", "known": "A man, Louie Steven Witt, testified to a House committee in 1978 that he was the umbrella man and was heckling Kennedy with a reference to Joseph Kennedy's support for Neville Chamberlain.", "source": {"name": "Wikipedia: Umbrella man (JFK assassination)", "url": "https://en.wikipedia.org/wiki/Umbrella_man_(JFK_assassination)"}},
    {"id": "deep-state-debbie-rogue-sub", "kind": "theory", "say": "Theory: that sunk Soviet sub wasn't patrolling. It had gone rogue and was trying to fire a nuke near Hawaii.", "more": "The book is Red Star Rogue by Kenneth Sewell. The claim: K-129 was far off where it should have been, less than 350 miles from Honolulu, not where the official figure puts it, and somebody aboard tried an unauthorised launch. A fail-safe blew the missile and sank the boat. Then, says Sewell, Project Azorian raised far more of it than anyone admitted, and buried the story. His evidence includes reports of radioactive oil off Hawaii and the sub's ship's bell later turning up in American hands. Delicious. Terrifying. Filed in a cabinet I'm not allowed to open near food.", "known": "The account is not accepted by many; CIA documents place the sinking about 1,560 miles northwest of Hawaii and other explanations, such as an explosion aboard, have been proposed.", "source": {"name": "Wikipedia: Soviet submarine K-129 (1960)", "url": "https://en.wikipedia.org/wiki/Soviet_submarine_K-129_(1960)"}},
    {"id": "deep-state-debbie-mj12", "kind": "theory", "say": "Theory: in 1947 Truman created a secret committee of twelve to handle crashed saucers. It's called Majestic 12.", "more": "Scientists, generals and officials, formed by presidential order to recover alien craft and keep you stupid. The evidence is paper, which is why I love it. In December 1984 a UFO researcher, Jaime Shandera, got an anonymous envelope with an undeveloped roll of film. On it: what looked like a briefing document naming the twelve. Later more batches appeared, including a memo conveniently found in the National Archives after a tip. Believers say: look at the names, the format, the signatures. As a professional I'm telling you, anything that arrives that neatly wants to be found.", "known": "The FBI declared the documents completely bogus and many ufologists consider them a hoax.", "source": {"name": "Wikipedia: Majestic 12", "url": "https://en.wikipedia.org/wiki/Majestic_12"}},
    {"id": "deep-state-debbie-cia-term", "kind": "theory", "say": "Theory: the CIA made up the phrase \"conspiracy theory\" to make you sound crazy for asking questions.", "more": "The story goes like this. After the Warren Commission reported on Kennedy, people wouldn't shut up, so the Agency pushed a label that turns any question into a mental condition. The exhibit is a real CIA document from 1967 about criticism of the Warren Report. Political scientist Lance deHaven-Smith argued in 2013 that the term went mainstream after 1964 on this kind of nudge. People point at the memo and say, there it is, in our own handwriting. I love this one. It's a conspiracy theory about the words \"conspiracy theory\". Don't think about it too long or your lanyard catches fire.", "known": "The phrase is recorded from at least 1863 and was used after President Garfield was shot in 1881, long before the CIA existed; the 1967 document uses it once, in the plural.", "source": {"name": "Wikipedia: Conspiracy theory", "url": "https://en.wikipedia.org/wiki/Conspiracy_theory"}},
    {"id": "deep-state-debbie-polybius", "kind": "theory", "say": "Theory: in 1981 a government arcade game in Portland gave kids nightmares and amnesia. It was called Polybius.", "more": "Black cabinet, hypnotic graphics, players coming off it with memory loss and night terrors, then vanishing from arcades. The maker's name was supposedly Sinneslöschen, which is mangled German for sense-deleting. Believers point at real things from Portland that year: two people fell ill playing games, and ten days later the FBI raided arcades, over illegal gambling machines. Mix those in a blender with a secret mind experiment and you get a legend that will not die. Personally, I've never tested anything on children in an arcade. The budget form for quarters alone would kill me.", "known": "No cabinet or company record has surfaced; the first online mention is a website entry from around 1998 to 2000, and one magazine concluded it was almost certainly invented to promote that site.", "source": {"name": "Wikipedia: Polybius (urban legend)", "url": "https://en.wikipedia.org/wiki/Polybius_(urban_legend)"}},
    {"id": "deep-state-debbie-men-in-black", "kind": "theory", "say": "Theory: see a saucer and men in black suits come round and tell you to shut up. It started with one guy.", "more": "Albert Bender ran a little UFO club, and he claimed men in dark suits turned up, warned him off and scared him out of the whole business. His associate Gray Barker spread the tale, and it grew into the Men in Black: government goons, or something stranger, silencing witnesses. The evidence believers lean on is the pattern: witness after witness saying the same polite, odd, well dressed visitors. I want to be clear that my department doesn't have a dress code. We have a fleece. If a man in a crisp suit shows up, that is not us, we can't afford it.", "known": "The story rests on anecdote; a collaborator of Barker, John Sherwood, later described helping him develop a hoax about such visitors.", "source": {"name": "Wikipedia: Men in black", "url": "https://en.wikipedia.org/wiki/Men_in_black"}},
    {"id": "deep-state-debbie-chemtrails", "kind": "theory", "say": "Theory: those long white trails behind jets are chemicals being sprayed on you. In one 2016 survey, 9% called it completely true.", "more": "The claim: normal condensation trails vanish fast, so the ones that linger and spread must carry something extra. Weather control, or worse. It took off in the late 1990s after the US Air Force published a 1996 paper with the incredible title Weather as a Force Multiplier: Owning the Weather in 2025. You cannot name a thing that and then act surprised. Believers hold it up like a receipt. The Air Force had to put out a fact sheet calling the whole thing a hoax. I've read the paper. I've read the title. I've asked whoever named it to never name anything again.", "known": "There is no evidence the trails differ from ordinary water-based contrails, which can persist in certain atmospheric conditions.", "source": {"name": "Wikipedia: Chemtrail conspiracy theory", "url": "https://en.wikipedia.org/wiki/Chemtrail_conspiracy_theory"}},
    {"id": "deep-state-debbie-tesla", "kind": "theory", "say": "Theory: when Tesla died in 1943, the government grabbed his papers and is sitting on his death ray.", "more": "Here's what they point to, and the first half really happened: two days after Tesla died, the FBI asked the Office of Alien Property to seize his belongings. Tesla had talked publicly about a beam weapon that could knock down fleets of planes. An MIT engineer, John G. Trump, went through the material. Later, plans for a particle-beam device surfaced in a museum in Belgrade. So the believers ask: if it was junk, why grab it? Because grabbing things is our love language, that's why. Still. I'm not saying there's a box. I'm saying I'm not allowed to say there isn't.", "known": "Trump reported after three days that there was nothing that would be a hazard in unfriendly hands; a box said to hold part of a death ray contained an old resistance box, and the estate later went to Tesla's nephew.", "source": {"name": "Wikipedia: Nikola Tesla", "url": "https://en.wikipedia.org/wiki/Nikola_Tesla"}},
    {"id": "deep-state-debbie-montauk", "kind": "theory", "say": "Theory: under an old base at Montauk, New York, they did time travel and mind control. It inspired Stranger Things.", "more": "The Montauk Project comes from books by Preston Nichols starting in the early 1990s. He says he recovered repressed memories of working on it: teleportation, time tunnels, psychic kids, all at Camp Hero on the tip of Long Island, as a sequel to the Philadelphia Experiment. The thing people point at is the base itself, with a huge old radar dish looming over the woods, which looks exactly like somewhere you'd do something unforgivable. The show Stranger Things drew on these stories and even used Montauk as its working title. I toured it once. I can't tell you which decade.", "known": "The stories rest on recovered-memory claims that researcher Jacques Vallée called highly questionable; no evidence supports the experiments.", "source": {"name": "Wikipedia: Montauk Project", "url": "https://en.wikipedia.org/wiki/Montauk_Project"}},
    {"id": "deep-state-debbie-denver", "kind": "theory", "say": "Theory: Denver airport is a front. There's a bunker under it, the murals are a warning, and the horse has red eyes.", "more": "The horse is real: a 32 foot blue mustang with glowing red eyes by the road in. Locals call it Blucifer, and part of it fell on its sculptor and killed him while he was making it, which did not help. Inside, big murals show children grieving destroyed life before the happy bit. The airport opened late with construction troubles, so people ask where the money went and answer: underground. The airport's response was to lean in, with an exhibit about its own conspiracies and a talking gargoyle. Which is EXACTLY what I'd do if there were a bunker. It's in the handbook.", "known": "The art is public commissions with stated themes such as peace and environmental loss; there is no evidence of a secret facility.", "source": {"name": "Wikipedia: Denver International Airport", "url": "https://en.wikipedia.org/wiki/Denver_International_Airport"}},
  ],
};
