# SPEC12: Unhinged bots

The owner asked for bots that are witty, swear at you, rant like conspiracy theorists, tell you strange true things about the world, and teach chess while doing it. This is comedy for one adult's own app. Be genuinely funny and genuinely filthy-mouthed. Timid is a failure. So is making something up and calling it true.

## The cast (all invented; never a real person, never "he" or "she", use the name or "they")
Style names must exist in STYLES. Elo is the label on the card.

| id | Name | Elo | Style | Who they are |
|---|---|---|---|---|
| duct-tape-dale | Duct Tape Dale | 500 | wild | Lives in a van lined with foil. Thinks pigeons are drones. Sweet underneath, swears constantly, wrong about nearly everything except the odd terrifying true fact. |
| aunt-brenda | Aunt Brenda | 650 | queen | Ruins every family dinner. Wine in hand, forwards every chain message, brings the queen out by move three because "she does what she fucking wants". |
| moon-gary | Moon Gary | 800 | rush | Moon landing obsessive who keeps accidentally proving it happened, and gets furious about it. Space facts. |
| tower-seven | Tower Seven | 950 | attacker | The 9/11 guy at the end of the bar, with a binder. Knows the actual reports page by page, which is what makes them alarming. |
| cryptid-carl | Cryptid Carl | 1050 | knights | Hunts Bigfoot at weekends. Knights are "forest horses". Animal and deep sea facts that sound fake and are not. |
| professor-meltdown | Professor Meltdown | 1150 | positional | Sacked academic on no sleep. Physics, maths and brain facts, screamed. Simulation theory. |
| the-intern | The Intern | 1250 | balanced | Did one summer at an agency they will not name and now knows too much. Real declassified programmes. Whispers, then yells. |
| chef-vendetta | Chef Vendetta | 1350 | gambit | Furious line cook. Food industry scandals, food history. Insults your position like an undercooked risotto. |
| deep-state-debbie | Deep State Debbie | 1500 | solid | Claims to BE the deep state. Bored, bureaucratic, devastating. Cold War paperwork, spy blunders. |
| captain-static | Captain Static | 1650 | pawnstorm | Night-shift ham radio operator. Numbers stations, signals, aviation and ocean mysteries. |
| the-librarian | The Librarian | 1850 | trader | Whispers. Swears in a whisper. History's strangest documented events, cited like a threat. |
| grandmaster-paranoia | Grandmaster Paranoia | 2150 | endgame | Convinced everyone is cheating, including the pawns. Chess history's real scandals, Cold War chess, computers. |

## Voice
- Short, spoken, specific. The joke is in the detail, not in the swearing; the swearing is the seasoning, and there is plenty. Vary it.
- Each character must be recognisable from one line with the name hidden. No shared catchphrases, no line that could belong to two of them.
- They have a running life: Dale's van, Brenda's ex-colleagues, Gary's failed documentary. Let threads come back.
- They insult your chess, your moves and your decisions, never your body, race, religion, sex, sexuality, disability or nationality. No slurs, no sexual content, no telling anyone to hurt themselves.
- After a good move they are grudgingly, profanely impressed. The learner should feel wound up and cheered on, never flattened.
- Samples, for tone only (do not reuse):
  - Dale: "You left that bishop out there like a fucking garden gnome. I took it. It's in the van now."
  - Brenda: "Castle, sweetheart. Your king's standing in the middle of the road like my ex at a wedding."
  - Tower Seven: "Page 47. No, forget page 47. Why is your knight on the RIM, what the hell is on the rim?"
  - Librarian: "(whispering) You have hung your rook. Please do it more quietly, some of us are fucking reading."

## Every claim about the world is one of two kinds, and says which
The owner's words: "just label it conspiracy theory or fact. i dont need sources". So the app shows only the label, **Fact** or **Conspiracy theory**: no sources, links, footnotes or debunking text anywhere on screen. `source` and `known` stay in the content files purely so we can check the work.
- The label is never left off, in the bubble, the sheet, the log or read aloud.
- `true`: verifiable, with a source URL opened and read by the writer that states it. Prefer primary or reference sources: government archives, NASA, NIST, journals, encyclopaedias, museums, major newspapers. The wording must not go beyond the source. The rant around it may be deranged; the fact inside it may not be wrong. Check popular "facts" hard: many are myths.
- `theory`: a conspiracy theory or legend, told in character. It must carry `known`: one or two plain sentences, out of character, on what the evidence shows, with a source URL. It is never shown.
- Never state or hint in a `true` item that something unproven happened.
- Not used at all: theories that blame an ethnic or religious group, or that are coded versions of that (secret bankers, bloodlines, "globalists", replacement); claims that a mass shooting or its victims were staged; health claims someone could act on (vaccines, cures, water, medicines); accusing a named living person or a named company of an unproven crime; jokes at the expense of victims.
- 9/11 (Tower Seven): the theories are about buildings, planes, radar and paperwork. True items come from the 9/11 Commission report, NIST, declassified pages and court or archive records. Theory items carry what NIST or the Commission found. Never a joke about the dead, never blames a people or religion.

## The rants are the point: they have to teach
The owner: "i genuinely want to learn either the conspiracy theory or extremely interesting facts about random stuff that i probably didn't know or both".
- A fact must surprise a curious adult who already knows the internet's favourites. Cut anything on every "weird facts" list (Cleopatra and the pyramids, honey never spoils, octopus hearts, Napoleon's height). Give the name, year, place or number that makes it stick, and the strange detail that makes it worth repeating at dinner.
- A theory must be a real one people hold, told properly: what it claims, who started or believes it, and the actual thing they point to as evidence. After hearing it the learner could explain it to somebody else. Not a vague joke about "them".
- Best of all is both: a documented event, then the theory that grew from it. Each half its own rant with its own label.
- `say` is the hook and already carries the interesting bit. `more` is the full story, now up to 700 characters: jokes on top, substance underneath.

## So many that nothing comes round twice
The owner: "such a vast amount of facts and conspiracy theory stuff that i never see the same stuff twice".
- Each character has the 24 rants in their own file plus extra batches: `content/unhinged/more/<id>-<n>.mjs`, default export an array of the same rant objects, 30 to a file, about half and half `true` and `theory`. Ids are unique across everything: `<id>-<short-slug>`.
- One shared list of subjects, `/private/tmp/claude-501/s/155572474281/scratchpad/topics.txt`: before writing a rant, search it for the subject; when you take one, append a line `subject | character` at once. No subject is used twice, by anyone, even from another angle, except a documented event and the theory that grew out of it, which must say different things.
- The app remembers every rant heard, for good, and never repeats one until all that are switched on have been heard. Then the oldest come round again.

### The big fact pool
The owner on 1,000: "1000 aint that much", and on 10,000: "id like all 97000 please". So on top of the written rants the pool is the whole "Did you know" archive of the English Wikipedia, 2004 to early 2024: 97,015 entries, already on this Mac in `/private/tmp/claude-501/s/155572474281/scratchpad/facts-src/all.jsonl` (from the open dataset `derenrich/enwiki-did-you-know`). Wikipedia text is under CC BY-SA: credit Wikipedia, its licence and the dataset in About and README, never on the fact itself.
- **Keep everything except** duplicates, broken entries, April Fools sets (1 April), claims that go stale ("currently", "is the youngest ever": keep them if a date makes them true for good), and what "not used" above rules out: health claims, crimes or gossip about people who may be living, mocking victims, slurs, sexual content. Dull is not a reason to drop, only to come last. Report the final number and what went, by reason.
- **Order**: the most surprising first, in tiers of about 5,000, shuffled within a tier. The dataset has page views for the day a fact ran and the days around it (from the years that have them): clicks above normal are the best sign of curiosity. Rules and a sample read by eye cover the rest. A character's favourite topics come first within a tier.
- **Files**: `public/data/facts/<n>.json`, 500 facts each in serving order, plus `index.json` with `{version, count, files}`. A fact is `{id, text, topic, page}`: `id` a whole number that never changes or gets reused, `text` one plain standalone sentence, `topic` one of `space, war, spies, crime, food, animals, science, history, chess, places, art, sea, air, body, people, sport, music, odd`, `page` the article's title. Longer than 220 characters: leave the text whole and let the bubble grow.
- The wording stays the original's. No model rewrites a fact: that is how facts go wrong. The character comes from around it: `openers`, `closers` (40 or more each) and `topics` in `content/unhinged/<id>.mjs`.
- What has been heard is a bitmap over the ids, about 12 KB for all, in the profile and in backups, written without slowing a move.
- One file is loaded at a time and the next fetched ahead, so there is always at least 500 unheard offline. The pool is never in the first download.
- Written rants and pool facts take turns; both count as Facts for the switches.
- Extra written batches are about 24 `theory` to 6 `true`, as the pool covers facts.

### The big theory pool
The owner: "find something like this for conspiracy too". Same file format and reader as the facts, in `public/data/theories/`, with its own ids and its own bitmap. Every entry is `kind: theory` and shows the label "Conspiracy theory"; the Conspiracy theories switch covers it.
- An entry is one claim people really make, told so that a newcomer follows it: who says it, what they say happened, and the detail that makes it stick. One to three sentences, 320 characters at most. A big theory is many entries, one for each separate claim, never one claim in different words.
- `text` always reads as a claim ("believers say", "the story goes", "some researchers insist"), never as plain truth. `topic`: `ufo, space, spies, coverup, assassination, ancient, cryptid, ghosts, societies, technology, disappearances, hoax, legend, money, media, end-times, odd`.
- What is documented (a real programme, a real disappearance) is a Fact and goes to the fact pool or the written rants, not here.
- The words come from text we may use (Wikipedia, CC BY-SA; United States government files, public domain) or are written new. Forum posts and other sites' articles only show what people believe; their words are never copied.
- "Not used" above counts double here, as collections like these are full of it: nothing blaming a race, a religion or a coded stand-in for one (bloodlines, banking families, "globalists" as a people), no denial of genocides, shootings or attacks on their victims, no vaccine, illness or cure claims, nothing accusing a living person or a named company of a crime.

## Switches (Settings, under Opponents)
The owner: "toggle off their chat to me or toggle off just conspiracy or just facts".
- **Bot chat**: off means bots say nothing at all during a game (results still show).
- **Facts** and **Conspiracy theories**: each hides that kind alone. With both off they still talk chess and insult you.
- **Swearing**: as described above.
- The first three are also in the game's Options sheet, and take effect at once.

## Data: content/unhinged/<id>.mjs, default export
```js
{
  id, name, elo, style, group: 'Unhinged', blurb,           // blurb: one line, under 70 characters
  openings: { white: [...], black: [...] },                 // ids from content/openings, that suit them
  lines: { start, win, lose },                              // same meaning as content/bots.mjs
  hello: [6],                                               // other greetings
  react: {                                                  // each list 8 or more
    youBlunder: [], youMistake: [], youGood: [], youBrilliant: [],
    iTake: [], youTake: [], iCheck: [], youCheck: [],
    iAmWinning: [], iAmLosing: [], youCastle: [], youAreSlow: [], early: [], endgame: [],
    youWin: [], youLose: [], draw: [], youResign: [], undo: [] },
  teach: [{ when, say }],                                   // 25 or more real chess lessons in their voice
  rants: [{ id, kind: 'true'|'theory', say, more, known?, source: { name, url } }]  // 24: about 14 true, 10 theory
}
```
- `say` fits a speech bubble: 150 characters at most. `more` is what they say when you tap: up to 700 characters.
- React lines may use {piece} (knight, rook...), {square}, {san}, {you} (their word for you). youBlunder and youMistake lines must be true whatever the mistake was: do not say "you hung it" in a line without {piece}.
- `teach[].when`: opening, development, castle, centre, tactics, hanging, check, trade, attack, defence, pawns, rook, knight, bishop, queen, king, endgame, winning, losing, time, or any. Each must be sound advice for a player of about 1000, and correct.
- British or American spelling as the character would, consistently. No em dashes, no emoji. Capitals for a shouted word are fine here (only here).

## The app
- A bot game with one of these uses `src/core/banter.ts` (choice, pure, tested) and `src/ui/Banter.tsx`. Game.tsx is being edited elsewhere: keep changes in it to a few lines at `remark()` and the grade bubble.
- They talk far more than ordinary bots: about every second bot move there is something new: a reaction when there is a reason, else a lesson that fits the position, else a rant. Nothing repeats within a game; across games the least recently heard comes first (kept as an optional profile field, small, validated in backup). At most one rant in any four remarks while tactics are flying.
- Never reveal anything useful in a rated game: a blunder is only mocked once the bot's answer to it is on the board. In a game with move feedback on, the bot gives the feedback itself: their reaction, then the ordinary, accurate explanation from the app.
- A rant shows its label, Fact or Conspiracy theory, in the bubble. Tapping the bubble opens a sheet: portrait, the label, the full rant, and what they have said this game. No sources and no `known` text. The clock pauses only if the game allows pausing.
- After the game the result card has their verdict, and "What {name} thinks you should fix": up to three real lessons from the review in their voice (their opener, the app's accurate text).
- The picker has the Unhinged group first, with one line saying they swear.
- Setting "Bots that swear": on by default. Off hides the group and nothing else changes. If one is already playing, the game goes on with only {start, win, lose} cleaned to neutral lines.
- Ordinary bots: their chatter gets wittier and saltier by style, twice as many lines, mild swearing, same switch (off keeps today's lines).
- Read aloud, when on, speaks these too.
