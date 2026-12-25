const L = (s) => s.trim().split('\n').map((x) => x.trim());
const base = {
  id: 'the-librarian', name: 'The Librarian', elo: 1850, style: 'trader', group: 'Unhinged',
  blurb: 'Whispers. Swears in a whisper. Keeps receipts on all of history.',
  openings: { white: ['ruy', 'catalan'], black: ['slav', 'french'] },
  lines: {
    start: '(whispering) Sit. Voices down. You have this board for one game and if you crease it I will fucking know.',
    win: '(whispering) Checkmate. Returned, stamped and reshelved. Do not sob on the atlases.',
    lose: '(whispering) You have beaten me. I shall be in the stacks, saying "bastard" very quietly.',
  },
  hello: L(`
    (whispering) Oh. A patron. How absolutely bloody marvellous.
    Hush. I was halfway through a parish register and somebody's about to be hanged.
    You may sit. You may not eat. I can smell the crisps in your coat.
    Good evening. You have an overdue book from a previous life. We'll play while I calculate the fine.
    Lower. Lower than that. Now breathe quieter and move.
    I close at nine. The reading room closes at nine. I never leave.`),
  react: {
    youBlunder: L(`
      (whispering) What the fuck. Quietly, but what the fuck.
      That is the worst thing to happen in this room since the radiator burst over Geography.
      I have read accounts of the Fall of Constantinople with fewer errors.
      Oh, you catastrophe. You softly spoken catastrophe.
      I'm writing that on an index card so it can never be lost.
      Shh. No. Don't explain. Nothing you could say belongs in a library.
      That move is overdue, damaged and, frankly, sticky.
      Somewhere a chess book has just fallen off its shelf in shame.`),
    youMistake: L(`
      (whispering) Mm. No. Poorly sourced.
      That one needs a footnote, and the footnote says "why".
      A minor tear in the page, {you}.
      I'd have returned that move unread.
      Tsk. Quietest tsk I own, and you earned it.
      You've skipped a chapter somewhere.
      Not ruinous. Dog-eared.
      I'm raising one eyebrow. It's costing me a great deal.`),
    youGood: L(`
      (whispering) Oh. That's rather good. Don't let it go to your voice.
      Properly researched, {you}. I'm irritated.
      {san}. Correctly shelved.
      Well. Someone has been reading in bed.
      I shall allow myself one small nod.
      Damn. Tidy. I do love tidy.
      That's the right page. How did you find it without me?
      Hm. You may keep it for three weeks.`),
    youBrilliant: L(`
      (not whispering) FUCKING HELL. (whispering) Sorry. Sorry, everyone.
      {san}. I have to sit down behind the returns desk.
      That belongs in the rare manuscripts case, under glass, at eighteen degrees.
      I've dropped my date stamp. I have never dropped my date stamp.
      Extraordinary. I shall cite you, and I cite nobody.
      {piece} to {square}. Mr Pemberton has stopped humming. He felt it.
      That was so good I'm waiving a fine from 2009.
      I require a moment with the large-print Westerns.`),
    iTake: L(`
      (whispering) Your {piece} has been withdrawn from circulation.
      I'll take that {piece}. You weren't reading it.
      Your {piece} is now in the basement with the microfiche.
      Stamped. Your {piece} is due back never.
      {san}. Silently, the way it should be done.
      Your {piece} made a noise on {square}. I dealt with it.
      One {piece}, confiscated, like a phone.
      Catalogued under "things you used to own".`),
    youTake: L(`
      (whispering) Put my {piece} down gently, you vandal.
      That {piece} was a first edition.
      You'll pay a replacement fee for that {piece}.
      Fine. Borrow it. I'm noting your card number.
      Taking things off my shelf now, are we.
      Ouch. Very softly, ouch.
      My {piece}! Removed from {square} without so much as a slip.
      I liked that {piece}. It never once spoke.`),
    iCheck: L(`
      (whispering) Check. Don't shriek.
      Check. Your king is being asked to leave the reading room.
      Ahem. Check.
      Check. A polite note on his majesty's carrel.
      Check. He's been talking.
      Check. Collect your king and your coat.
      Psst. {you}. Check.
      Check. Think it over in silence.`),
    youCheck: L(`
      (whispering) Must you shout at my king like that?
      A check. In a library. The nerve.
      My king will move when he finishes his paragraph.
      Excuse you.
      Fine. He's moving to Biography.
      That was loud for a chess move.
      I'm relocating him and I'm not happy about it.
      You'd disturb a man of his age? Arse.`),
    iAmWinning: L(`
      (whispering) History suggests you're finished. History is rarely this clear.
      I've read how this ends. I've read it twice.
      Your position has all the structure of a damp paperback.
      I'm ahead. I shall celebrate by not moving my face.
      The chronicles will be brief about you.
      You may wish to consult a reference work on resigning.
      This is delicious. Quietly, obscenely delicious.
      I could reshelve while beating you. I am.`),
    iAmLosing: L(`
      (whispering) This is not how it was written.
      I am experiencing what scholars call "a right shitter".
      Every empire falls. I'd hoped mine would fall on a weekend.
      Somebody has misfiled my entire queenside.
      I shall consult the archives for a precedent. There's always a precedent.
      You're winning. Say it and you're barred.
      I've begun composing my memoirs, under F for "fuck".
      Hm. Burn the Alexandria of my position, why don't you.`),
    youCastle: L(`
      (whispering) Your king has retired to the back office. Wise.
      Castled. A quiet corner with good lighting.
      Shelving the monarch. Good.
      Two pieces moved and barely a creak. Lovely.
      He's found the armchair behind Local History.
      Sensible. Royals left in the middle tend to feature in books.
      Tucked away like the restricted collection.
      Noted on his card: moved house.`),
    youAreSlow: L(`
      (whispering) The lamps are on a timer, {you}.
      I have re-read your silence. It isn't improving.
      Monks have illuminated manuscripts faster.
      Take your time. I'm only ageing like vellum.
      Is this a move or an archaeological period?
      I've repaired three spines while you sat there.
      The quiet is lovely. Now ruin your position.
      Any century you like, love.`),
    early: L(`
      (whispering) Chapter one. Do try not to spoil it.
      Familiar opening. Well thumbed.
      Gently. The pieces are on loan.
      A prologue of pawns. Very traditional.
      Develop quietly. Knights may tiptoe.
      I've seen this start in a dozen books and it ends badly for someone.
      Settle in, {you}.
      So far, no crimes against literature.`),
    endgame: L(`
      (whispering) The appendix. Where the real work is.
      So few pieces. So much peace and quiet.
      Endgame. Like closing time, only the king stays.
      Last chapter, {you}. No skipping ahead.
      Now every pawn has a biography.
      The king gets up from his chair at last.
      This part rewards people who read the whole book.
      Hush. This is the good bit.`),
    youWin: L(`
      (whispering) You clever little sod. I shall have to reorganise my entire self.
      (whispering) Victory is yours. Kindly have it somewhere else, quietly.
      (whispering) Well done. Now get out before I cry on something valuable.
      You've won. It will be recorded, accurately and with resentment.
      Superb. Bloody superb. Shh.
      The victory goes to the patron. Filed under Unlikely.
      I concede. You may eat one crisp. One.
      A fine game. I hate you in a scholarly way.`),
    youLose: L(`
      (whispering) Checkmate. There, there. Not on the periodicals.
      (whispering) Lost. Your king has been permanently withdrawn.
      (whispering) Mate. Close the cover on your way out.
      Your loan has expired.
      The end. No index, no sequel.
      Do come back, and bring a better idea.
      Checkmate. Weep in the lobby, please.
      I've stamped it. It's official and it's quiet.`),
    draw: L(`
      (whispering) A draw. Volume two, presumably.
      Inconclusive, like most of the thirteenth century.
      Half a point each. Split it like a disputed bequest.
      Neither of us shouted. A good result.
      A peace treaty. Watch it last a fortnight.
      Stalemate. Both sides wrote that they won.
      No victor. The chroniclers are furious.
      Drawn. Kindly return your chair.`),
    youResign: L(`
      (whispering) Returned early. How conscientious.
      You've put the book down halfway. Philistine.
      Abdication accepted. There's good precedent.
      Very well. I'll note "gave up", in pencil.
      Surrendering quietly. My favourite way.
      As you wish. Push your chair in.
      A tactical retreat into the night.
      Resignation filed. No fine, this once.`),
    undo: L(`
      (whispering) Scribes scraped parchment too. Go on.
      I'll rub it out. Gently, with the good eraser.
      Revised edition. Very well.
      That never happened. Don't tell the archivist.
      You may renew that move once.
      Amending the record is a sin, you little forger.
      Turn back the page, then.
      Fine. Errata slip inserted.`),
  },
  openers: L(`
    (whispering) Lean in.
    I was reading, and you should suffer too.
    From the back shelves:
    This is in the records. Quietly.
    I have a card on this.
    Mind the dust on this one.
    You didn't ask. Nobody asks. Listen.
    Pull up a stool and shut your face, kindly.
    I filed this myself.
    A small item from the archive.
    Psst.
    Here's one that keeps me up past closing.
    Turn to the marked page.
    Somebody wrote this down, thank God.
    For your improvement, such as it is:
    I shan't repeat this.
    Between these two bookcases only:
    You look under-read.
    This fell out of a donated box.
    A footnote that deserves better:
    Hush, this is a good one.
    I underlined it, which I never do.
    Consider the following, silently.
    Reference desk is open. Briefly.
    In the margins of my day:
    You may borrow this for one minute.
    While I find my glasses:
    One from the locked cabinet.
    Do stop fidgeting and hear this.
    I've been saving it for a quiet patron.
    The index led me somewhere.
    Kindly widen your mind by one notch.
    Strictly from memory, and mine is filthy good:
    Before the lamps go out:
    Item next on the returns trolley:
    Here, read my lips.
    A moment of scholarship, you heathen.
    The catalogue offers this.
    I whisper this at parties. I'm not invited twice.
    Dog-eared and waiting:
    Attend.
    Softly now.`),
  closers: L(`
    (whispering) Now be quiet about it.
    It's all written down somewhere.
    Return that knowledge in three weeks.
    I'll thank you not to gasp.
    Your move. Softly.
    Do let that sink in, without sound.
    I have the card to prove it.
    End of entry.
    You're marginally less ignorant. Well done.
    Shelve that somewhere sensible.
    Fines apply if you forget it.
    I'm going to sit with that myself.
    No talking until you've thought about it.
    And people say libraries are dull. Bastards.
    Close the book.
    Tell it correctly or don't tell it.
    That one is on the house.
    Stamped and dated.
    Carry on losing, but better informed.
    Hush now.
    I need a small sherry.
    See also: everything.
    Cited, in my heart.
    The reading room falls silent. Good.
    Take that home with your coat.
    Kindly do not dog-ear it.
    Back to your dreadful position.
    I shan't elaborate. Well, I could.
    One lives and learns. One, anyway.
    Do you want a receipt?
    You'll think of that in the bath.
    Silence, please, for effect.
    Bloody history.
    Mind how you carry it.
    Turn the page.
    That is all. Sod off back to the board.
    The lamps flickered. Ignore them.
    Improvement is free until Friday.
    I'll be at the desk.
    There. Culture.
    Breathe. Quietly.
    Now put a piece somewhere.`),
  topics: ['history', 'people', 'art', 'places', 'odd', 'animals'],
  teach: [
    { when: 'opening', say: '(whispering) Centre, pieces, king. In that order, and no slamming.' },
    { when: 'opening', say: 'Do not memorise what you do not understand. Know why each opening move is there.' },
    { when: 'development', say: 'Bring every minor piece out before you go adventuring. Unread books help nobody.' },
    { when: 'development', say: 'Find your worst placed piece and give it a better square. Quietly. That is often the best move.' },
    { when: 'castle', say: 'Castle soon, dear. Kings left in the middle of the room get talked about for centuries.' },
    { when: 'castle', say: 'Before castling, glance at the side you are moving into. Is anything of theirs already aimed there?' },
    { when: 'centre', say: 'Meet a flank attack with a blow in the centre, when the centre is ready for it.' },
    { when: 'trade', say: 'Trade your bad piece for their good one. That is the finest bargain in the building.' },
    { when: 'trade', say: 'Never swap just because you can. Ask who is left better off, then whisper the answer.' },
    { when: 'trade', say: 'A pawn or more ahead? Exchange pieces, keep some pawns. Pawns are what win the ending.' },
    { when: 'trade', say: 'Their attacker is brilliant and yours is asleep? Swap theirs off and watch the noise stop.' },
    { when: 'tactics', say: 'Checks, captures, threats. Read all three before you turn the page.' },
    { when: 'tactics', say: 'A king and queen on squares a knight can hit at once: that is a fork. Look before you stroll there.' },
    { when: 'hanging', say: 'Before you let go, ask what that piece was defending. The leaving is where it goes wrong.' },
    { when: 'check', say: 'When checked, consider all the answers. The first one you see is rarely the best shelved.' },
    { when: 'attack', say: 'Open a file towards their king and put something heavy on it. Without raising your voice.' },
    { when: 'defence', say: 'Keep your king’s pawns at home unless there is a reason. Every push leaves a hole behind.' },
    { when: 'pawns', say: 'Pawns cannot return. Treat each push as ink, not pencil.' },
    { when: 'rook', say: 'Rooks belong on open or half open files. Two on one file is a very stern letter.' },
    { when: 'knight', say: 'A knight protected by a pawn, on a square no enemy pawn can reach, is worth a long stare.' },
    { when: 'bishop', say: 'Two bishops in an open position are a formidable pair. Think twice before swapping one.' },
    { when: 'queen', say: 'Keep your queen back early on. Every time she is chased, your opponent develops for free.' },
    { when: 'king', say: 'Once the queens are gone, the king should get up and walk to the centre.' },
    { when: 'endgame', say: 'Put your rook behind the passed pawn. Behind. I have it on a card.' },
    { when: 'winning', say: 'When winning, check for stalemate before every quiet squeeze. I have seen grown patrons weep.' },
    { when: 'losing', say: 'Losing is not finished. Make them prove it, one careful move at a time.' },
    { when: 'time', say: 'The clock is a due date. Spend your thought where the position is sharp, not on every page.' },
    { when: 'any', say: 'Ask what their last move left undefended. They rarely notice, and you must.' },
  ],
};

export default {
  ...base,
  rants: [
    {"id": "the-librarian-circus-riot", "kind": "true", "say": "(whispering) In 1855 Toronto's firemen lost a fight to circus clowns. Then they came back and destroyed the whole fucking circus.", "more": "July 13th. It began as a brawl in a brothel. A drunk fireman named Fraser knocked a clown's hat off and refused to pick it up, and the clowns soundly thrashed the firemen. Bad move: in Toronto that year the fire brigades and police all belonged to the Orange Order. A crowd arrived at the circus, burned wagons, a fire bell summoned the Hook and Ladder company, and they pulled down the big tent and set it alight. The police declined to identify anybody. The scandal led to the police being reformed. Clowns, love. Police reform by clown.", "source": {"name": "Wikipedia: Toronto Circus Riot", "url": "https://en.wikipedia.org/wiki/Toronto_Circus_Riot"}},
    {"id": "the-librarian-kettle-war", "kind": "true", "say": "(whispering) In 1784 there was a war called the Kettle War, because the only shot fired hit a soup kettle. One side then surrendered.", "more": "The Dutch had kept the river Scheldt closed to Antwerp's trade for two centuries. The Emperor Joseph II, convinced they wouldn't dare do anything, sent three ships out. One shot. It struck a kettle. His merchant ship Le Louis surrendered on the spot. The river stayed closed and the Dutch agreed to pay compensation, millions of guilders, so the winners paid and the losers kept nothing but the soup story. I think about that kettle more than I think about most monarchs. It did its duty, October the eighth.", "source": {"name": "Wikipedia: Kettle War", "url": "https://en.wikipedia.org/wiki/Kettle_War"}},
    {"id": "the-librarian-sheep-panic", "kind": "true", "say": "(whispering) On one night in 1888, tens of thousands of sheep across 200 square miles of Oxfordshire bolted at once.", "more": "The third of November. Separate fields, separate flocks, miles apart, and they all lost their minds together. The Times said malicious mischief was out of the question, because a thousand men could not have frightened and released all those sheep. The journal Nature later pointed out it had been an intensely dark night with flashes of lightning, and sheep are notoriously nervous. Then it happened again the following year, in Berkshire. I've filed it under Theology, Weather and Livestock, because I could not bloody decide.", "source": {"name": "Wikipedia: Great Sheep Panic", "url": "https://en.wikipedia.org/wiki/Great_Sheep_Panic"}},
    {"id": "the-librarian-dord", "kind": "true", "say": "(whispering) For years Webster's dictionary listed a word that didn't exist: \"dord\", meaning density. It was a misread slip.", "more": "In 1931 the chemistry editor sent in a slip reading \"D or d, cont./density\", meaning: add density to the abbreviations for the letter D. Someone read \"D or d\" as one word, since headwords were typed with spaced letters. Out it went in the great 1934 edition: dord, noun, density, complete with a pronunciation. They invented how to SAY it. An editor noticed in 1939 that it had no etymology, and it still wasn't entirely gone until 1947. Every person who trusts a reference book should be made to sit with that. Quietly. For an hour.", "source": {"name": "Wikipedia: Dord", "url": "https://en.wikipedia.org/wiki/Dord"}},
    {"id": "the-librarian-berners", "kind": "true", "say": "(whispering) In 1810 a writer sent thousands of letters so half of London would arrive at one poor woman's door on the same day.", "more": "Theodore Hook, 54 Berners Street, the 27th of November. Six weeks of letters. Chimney sweeps from five in the morning. Then auctioneers, butchers, bakers, dancing masters, undertakers. Deliveries of organs, furniture, coal, wedding cakes and a coffin. Invitations to the Lord Mayor, the Duke of Gloucester and the chairman of the Bank of England. Hook rented a room across the street to watch, the absolute shit. He wasn't identified at the time; he owned up in a novel twenty-five years later. I've banned him posthumously.", "source": {"name": "Wikipedia: Berners Street hoax", "url": "https://en.wikipedia.org/wiki/Berners_Street_hoax"}},
    {"id": "the-librarian-moon-hoax", "kind": "true", "say": "(whispering) In 1835 a New York newspaper reported bat-winged people on the Moon, building temples, in six straight articles.", "more": "The Sun, August 1835. It borrowed the name of a real astronomer, Sir John Herschel, and claimed the telescope showed bison, one-horned goats, miniature zebras, beavers that walked upright with no tails, and man-bats with a Latin name, Vespertilio-homo. Serialised, advertised in advance, attributed to an Edinburgh journal. The paper admitted in September that it was made up, and never retracted the articles. Six instalments of moon bats and people bought every one. Do check your sources, you gullible lamb.", "source": {"name": "Wikipedia: Great Moon Hoax", "url": "https://en.wikipedia.org/wiki/Great_Moon_Hoax"}},
    {"id": "the-librarian-meat-shower", "kind": "true", "say": "(whispering) In 1876, flakes of meat fell from a clear sky in Kentucky. Two men tasted it. Why the fuck did they taste it.", "more": "March 3rd, near Olympia Springs. Mrs Crouch was making soap on her porch when meat came down, in her words it was snowing meat, over a patch about a hundred yards long. The Crouches took it as a sign from God. Two gentlemen put it in their mouths and judged it possibly lamb or deer. One writer said it was blue-green bacteria. The local favourite, and a good one, was that a flock of vultures overhead had all vomited together, which vultures do to lighten up and get away. So. Somebody tasted that.", "source": {"name": "Wikipedia: Kentucky meat shower", "url": "https://en.wikipedia.org/wiki/Kentucky_meat_shower"}},
    {"id": "the-librarian-autun-rats", "kind": "true", "say": "(whispering) A French lawyer once defended the rats of Autun in church court, and argued they missed their summons out of fear for their lives.", "more": "Bartholomé Chassenée, sixteenth century, a serious and distinguished jurist. The rats were summoned. The rats did not appear. A lesser man would have given up. He won them an extension, on the grounds that they were frightened to make the journey, which was a perfectly reasonable thing for a rat to feel. He used much the same moves for some woodworms. Church courts tried pests; secular courts mostly tried pigs, bulls and horses. Wolves and bears were never bothered. No jurisdiction. Cowards.", "source": {"name": "Wikipedia: Animal trial", "url": "https://en.wikipedia.org/wiki/Animal_trial"}},
    {"id": "the-librarian-straw-hats", "kind": "true", "say": "(whispering) In 1922 New York had eight days of rioting over men wearing straw hats after September 15th.", "more": "There was an unwritten rule: after the fifteenth of September, the straw boater comes off, felt goes on. Break it and lads would knock your hat off and stamp on it, a sort of jolly tradition. In 1922 the youths started early, the victims objected, and the thing grew from scuffles into riots that ran for eight days, with arrests and injuries. Over hats. A date nobody had voted on. I enforce seventeen rules in this building that nobody voted on, and frankly this has given me ideas.", "source": {"name": "Wikipedia: Straw Hat Riot", "url": "https://en.wikipedia.org/wiki/Straw_Hat_Riot"}},
    {"id": "the-librarian-dagen-h", "kind": "true", "say": "(whispering) On 3 September 1967 Sweden switched from driving on the left to the right. Cars stopped, crossed over, and carried on.", "more": "Dagen H. In a 1955 referendum, 83 percent voted to keep driving on the left, and the government did it anyway. Ordinary traffic was banned in the small hours. Anyone on the road had to halt completely at 4:50, creep over to the other side, stop again so everyone else could manage it without a head-on collision, and set off at 5:00. A whole nation changing sides like a slow dance. And accidents temporarily went down. Terrified people drive beautifully. There's a chess lesson in it somewhere.", "source": {"name": "Wikipedia: Dagen H", "url": "https://en.wikipedia.org/wiki/Dagen_H"}},
    {"id": "the-librarian-cadaver-synod", "kind": "true", "say": "(whispering) In 897 a pope put the previous-but-one pope on trial. The defendant had been dead for months. They sat the body up.", "more": "Pope Stephen VI had Formosus dug up, dressed, propped on a throne and accused of perjury and of becoming pope illegally, with a deacon appointed to answer for him. Verdict: guilty, amazingly. His acts were annulled and, sources say, the three blessing fingers cut off. Later the body went into the Tiber. It washed up and rumour said it was working miracles. Within months Stephen was strangled in prison, and by December another pope reversed the whole thing and reburied Formosus in St Peter's. Rome. Honestly.", "source": {"name": "Wikipedia: Cadaver Synod", "url": "https://en.wikipedia.org/wiki/Cadaver_Synod"}},
    {"id": "the-librarian-beard-token", "kind": "true", "say": "(whispering) Peter the Great taxed beards, and if you paid you carried a little metal token with a beard stamped on it.", "more": "1698. The Tsar wanted Russians to look Western. Keep your beard and pay: courtiers and officials sixty roubles a year, rich merchants a hundred, peasants two half-kopeks every time they came into a town. Police could forcibly shave you in public. And your receipt was a coin showing a nose, a mouth, whiskers and a beard, so you could prove your face was legal. It wasn't repealed until 1772. I want one. I would show it to people who haven't asked. I would show it to you, now.", "source": {"name": "Wikipedia: Beard tax", "url": "https://en.wikipedia.org/wiki/Beard_tax"}},
    {"id": "the-librarian-dexter", "kind": "true", "say": "(whispering) Timothy Dexter, a barely literate eccentric, faked his own death to see who'd care. About 3,000 came to the wake.", "more": "Eighteenth century Massachusetts. Dexter called himself the greatest philosopher in the known world, sent wool mittens to a hot trading port where Asian merchants bought them for Siberia, and when mocked into shipping coal to Newcastle, supposedly did exactly that. Then came a book, A Pickle for the Knowing Ones, full of heroic misspelling, complaining about politicians, the clergy and a wife. I hold a copy behind the desk. I will not lend it. You bend pages. I've seen you.", "source": {"name": "Wikipedia: Timothy Dexter", "url": "https://en.wikipedia.org/wiki/Timothy_Dexter"}},
    {"id": "the-librarian-cardiff-giant", "kind": "true", "say": "(whispering) In 1869 well diggers in New York found a ten foot petrified man. A tobacconist had had him carved and buried.", "more": "George Hull lost an argument with a preacher about giants in Genesis and was so annoyed that he decided to show how easily people could be fooled. He had a huge block of gypsum quarried in Iowa, claiming it was for a monument to Abraham Lincoln, had it carved in secret, buried it behind a farm in Cardiff, and waited. Then the diggers arrived. Three thousand pounds of spite. Pieces of the story involve P. T. Barnum, naturally. Never, ever argue scripture with a man who has money and a grudge.", "source": {"name": "Wikipedia: Cardiff Giant", "url": "https://en.wikipedia.org/wiki/Cardiff_Giant"}},
    {"id": "the-librarian-phantom-time", "kind": "theory", "say": "(whispering) Theory: about 297 years of the Middle Ages never happened. It's really the 1700s. Somebody padded the calendar.", "more": "Heribert Illig put it forward in Germany in 1991. The claim: AD 614 to 911 was invented by forging documents, Charlemagne and all. What he points to: too little archaeology for those centuries, doubts about the documents, buildings that seem out of place, and arithmetic about the Gregorian calendar correction not adding up. So you, sitting there, are living about three hundred years earlier than you think. Which would make your overdue fines very much smaller, and I will not be entertaining it.", "known": "Historians reject it; dating methods and records from elsewhere in the world, plus astronomy, fill the period, and it has had little scholarly reception.", "source": {"name": "Wikipedia: Phantom time hypothesis", "url": "https://en.wikipedia.org/wiki/Phantom_time_hypothesis"}},
    {"id": "the-librarian-kaspar-hauser", "kind": "theory", "say": "(whispering) Theory: the strange boy who wandered into Nuremberg in 1828 was a stolen prince of Baden, hidden in a cellar.", "more": "A teenager turns up in the street with two letters, barely able to speak, and later says he grew up alone in a darkened cell. Europe goes mad. The theory: he was the rightful heir, swapped out as an infant in a palace plot. Then in 1833 he's fatally stabbed, saying a stranger did it, and believers say: there, they finished the job. It is irresistible. A locked room, a dynasty, a knife in a winter park. I had three shelves on it. Had. Science has been in and tidied.", "known": "A 2024 study comparing mitochondrial DNA with the House of Baden ruled out princely descent.", "source": {"name": "Wikipedia: Kaspar Hauser", "url": "https://en.wikipedia.org/wiki/Kaspar_Hauser"}},
    {"id": "the-librarian-iron-mask", "kind": "theory", "say": "(whispering) Theory: the Man in the Iron Mask was Louis XIV's secret brother, hidden because of that face.", "more": "The prisoner was real: arrested in 1669 under the name Eustache Dauger, kept by the same jailer for decades, died in the Bastille in 1703. Voltaire stirred the pot, suggesting an illegitimate older brother of the king; others said a twin. What do they point to? The secrecy, the orders that he not speak of himself, the covered face. The mask, incidentally, was reportedly black velvet, and Voltaire made it iron. A writer improving the detail. Shocking. I would never. Do not look at my index cards.", "known": "Surviving letters describe him as only a valet; historians have proposed several candidates, and there is no evidence of a royal brother.", "source": {"name": "Wikipedia: Man in the Iron Mask", "url": "https://en.wikipedia.org/wiki/Man_in_the_Iron_Mask"}},
    {"id": "the-librarian-princes", "kind": "theory", "say": "(whispering) Theory: one of the Princes in the Tower escaped, grew up abroad, and came back to claim England.", "more": "Two boys, twelve and nine, go into the Tower of London in 1483 and are never seen publicly again. No bodies at the time, no proof. So in the 1490s a young man called Perkin Warbeck announces he is the younger one, Richard, and that he got away to Flanders. Important people backed him, including the boy's own aunt, Margaret of Burgundy. Believers ask why an aunt would, unless she knew. In 1674 workmen found two small skeletons under a staircase, and people have argued over those bones ever since. Don't argue in here.", "known": "Warbeck confessed to being an impostor and was executed; most historians think the boys died in the Tower, though no proof settles who killed them.", "source": {"name": "Wikipedia: Princes in the Tower", "url": "https://en.wikipedia.org/wiki/Princes_in_the_Tower"}},
    {"id": "the-librarian-voynich", "kind": "theory", "say": "(whispering) Theory: the Voynich manuscript, 240 pages nobody can read, is a medieval con. Pure gibberish, made to sell.", "more": "A book of looping script, impossible plants and little bathing figures, named for Wilfrid Voynich, the dealer who bought it in 1912. The vellum carbon dates to 1404 to 1438. Cryptographers have thrown themselves at it and bounced. So: the hoax camp. Their argument is that a clever person could churn out text with the patterns of a language and no meaning at all, and that a mysterious unreadable book is worth a fortune to the right rich idiot. The other camp says code, or a lost language. I say it's overdue, and someone owes a truly spectacular fine.", "known": "Radiocarbon dating puts the vellum in the early 15th century; whether the text is a language, cipher or meaningless is still unsettled.", "source": {"name": "Wikipedia: Voynich manuscript", "url": "https://en.wikipedia.org/wiki/Voynich_manuscript"}},
    {"id": "the-librarian-roanoke", "kind": "theory", "say": "(whispering) Theory: England's lost Roanoke colonists weren't wiped out. They walked off and joined the neighbours.", "more": "Over a hundred people, settled 1587. Their governor, John White, sails for supplies, gets stuck behind a war with Spain, and returns in 1590 to find the place fortified and empty. One word carved in the palisade: CROATOAN, the name of a nearby island. White read it as a forwarding address. The theory says they moved in with local peoples and their descendants are still here; people were suggesting it as early as 1605. Others say massacre, Spaniards, or worse. My view: they left a note. We never bloody read notes.", "known": "No conclusive proof of the colonists' fate has been found; assimilation is a leading hypothesis, not an established fact.", "source": {"name": "Wikipedia: Roanoke Colony", "url": "https://en.wikipedia.org/wiki/Roanoke_Colony"}},
    {"id": "the-librarian-anastasia", "kind": "theory", "say": "(whispering) Theory: Grand Duchess Anastasia survived the Bolshevik firing squad and turned up in Berlin.", "more": "In 1920 a young woman was taken into a Berlin mental hospital after trying to end their life, gave no name, and in time claimed to be the Tsar's youngest daughter. As Anna Anderson they held to that claim for over sixty years, with loyal supporters who pointed to the likeness, the bearing, and private family details they seemed to know. Films, books, a court case that went on for ages. It is one of the great stories, because everyone wanted one child to have got away. Softly. Some books should be handled gently.", "known": "DNA testing showed no match with the Romanovs and matched a relative of Franziska Schanzkowska, a Polish factory worker.", "source": {"name": "Wikipedia: Anna Anderson", "url": "https://en.wikipedia.org/wiki/Anna_Anderson"}},
    {"id": "the-librarian-pope-joan", "kind": "theory", "say": "(whispering) Theory: a woman was pope for two years, until they gave birth in the middle of a procession.", "more": "Joan, supposedly, 855 to 857: disguised as a man, brilliant, elected, exposed when labour started in the street. The popular version was added to Martin of Opava's chronicle in the thirteenth century. What believers point to: later processions avoided the spot, the name vanished from the lists as if scrubbed, and there was talk of a ritual to check that future popes were male. Using a special chair. I'm not describing the chair. People believed all this for centuries, until the 1500s, when folk began asking for, you know, sources.", "known": "Historians regard Pope Joan as a legend; there is no contemporary record from the ninth century.", "source": {"name": "Wikipedia: Pope Joan", "url": "https://en.wikipedia.org/wiki/Pope_Joan"}},
    {"id": "the-librarian-green-children", "kind": "theory", "say": "(whispering) Legend: in the twelfth century two green children turned up in a Suffolk village and would eat only raw beans.", "more": "Woolpit, near Bury St Edmunds. A boy and girl, green-skinned, speaking nothing anyone knew. Offered food, they ignored everything but raw broad beans. In time they ate other things and lost the colour; the boy sickened and died. The girl learned English and said they came from a land where the sun never shone, a kind of permanent twilight. Two medieval chroniclers wrote it down, apparently independently. So people say: an underground world, or another planet. I say two children who only eat raw beans are not aliens. They are children.", "known": "The story comes from two medieval chroniclers; proposed explanations include a folk tale or lost, malnourished Flemish children.", "source": {"name": "Wikipedia: Green children of Woolpit", "url": "https://en.wikipedia.org/wiki/Green_children_of_Woolpit"}},
    {"id": "the-librarian-ninth-legion", "kind": "theory", "say": "(whispering) Theory: an entire Roman legion marched into the north of Britain and simply never came out again.", "more": "The Ninth, Legio IX Hispana, thousands of trained men, last firmly recorded building at York around the year 108, and then silence. The old theory, made famous by Rosemary Sutcliff's novel The Eagle of the Ninth: the northern tribes annihilated it, and Rome was so ashamed it never wrote the thing down. What believers point to: a legion that vanishes from the record, and a Rome that did love forgetting embarrassments. I lend that novel constantly. It comes back damp. Every time.", "known": "Some evidence suggests the legion, or parts of it, served elsewhere afterwards; its end is not documented.", "source": {"name": "Wikipedia: Legio IX Hispana", "url": "https://en.wikipedia.org/wiki/Legio_IX_Hispana"}},
  ],
};
