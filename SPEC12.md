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
