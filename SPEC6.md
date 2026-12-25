# Chess Coach, version 6: "Learn every move" for the whole game
The user (about 1000 Elo) loves interactive lessons where you play every move, and wants them for the middlegame, the endgame and everything else, not only openings. Six tracks: Tactics, Calculation, Middlegame, Strategy, Attack and defence, Endgames. Openings already have paths.

## Content
One file per track, `content/tracks/<id>.mjs`, data only (small helper functions at the top are fine):
```
export default { id, name, blurb, sections: [{ id, title, level /*1-5*/, units: [{ id, title, can, lesson?, bites: [...] }] }] }
```
`id`s are unique across all tracks (prefix with the track id). `can` finishes "You can now ..." (e.g. "win king and pawn against king when you are in front of the pawn"). `lesson` is an optional id of an existing lesson on the same idea.
Level: 1 up to 900 Elo, 2 to 1150, 3 to 1400, 4 to 1700, 5 beyond. Most units belong at levels 2 and 3.

A unit is one idea, 2 to 4 minutes, 7 to 11 bites. Order: show it, play it with help, play it alone in a new position, a position where the idea does NOT work or the other side uses it, then a mixed test. Bites:
- `{k:'show', fen, text, arrows?:['e2e4'], marks?:['e4']}`: at most two per unit.
- `{k:'line', fen, ask, moves:[{u:'e2e4', why}, {r:'e7e5', say?}, ...]}`: **the main bite.** The learner plays every one of their own moves (`u`), the app plays each reply (`r`). 2 to 7 learner moves. `why` is one sentence on that move. Starts and ends with `u`. At least two per unit.
- `{k:'move', fen, ask, best:['e2e4'], hint, why}`: one clear best move. `best` lists every move that is as good.
- `{k:'choice', fen, ask, options:[3], answer:0-2, why}`: three moves in SAN (the wrong ones at least 0.6 of a pawn worse), or three plans or reasons in words. For positions with several good moves ask about the plan. Vary where the right answer is.
- `{k:'tap', fen, ask, squares:['d5'], why}`: tap a square, piece or weakness. `squares` lists every right answer.
- `{k:'play', fen, goal:'win'|'draw', maxMoves, ask}`: play it out against the engine. For endgames and won positions, at most one, last.

## Truth and sources
- Teach established theory: the ideas in the standard teaching literature and the classic model games, in our own words. Copy no sentence, exercise text or annotated line from any book, site or course. Do not say "Capablanca taught" or quote anyone unless it is certain. Naming a well-known position (Lucena, Philidor) or a historical game is fine if every move and name is certain.
- Positions: classic theoretical ones, real openings played out to the middlegame with chess.js, or built ones that look like a real game. Never from memory without checking on the board. Both kings always present, legal, the side not to move not in check.
- Every sentence is checked on the board: attacked, defended, pinned, passed, open and so on must be literally true in that position. If the engine disagrees with the lesson, change the lesson. Never call a move winning unless it is.
- Endgames with seven pieces or fewer: exact results from the Lichess tablebase (`https://tablebase.lichess.ovh/standard?fen=...`, one plain request a second, nothing identifying), not engine opinion.
- Replies in a line are the best or the most natural ones, never helpful blunders, unless the ask or `say` says it is a mistake.
- Copy: short plain sentences for a 1000 player, British spelling, no em dashes, no hype, no emoji. `ask` at most 90 characters, `why`, `say` and `text` at most 170. Players are White and Black or you and your opponent, never he or she.
- Check with `node scripts/validate-tracks.mjs <track> <shard>/<of>`; keep each run under about a minute with shards, at most two processes at once. It proves legality and engine agreement, not that the words are true: read every sentence against the board yourself afterwards.

## App
- Learn gets a **Paths** area at the top: one card for each track with progress, plus Openings, and "Continue". A track page is the trail of units grouped by section, with crowns, in the same style as the opening path and the Puzzles tab. Units open in order but can be tested out of; the recommended start follows the user's Elo, and later sections stay open to browse.
- The session reuses the bite engine: feedback in one sentence, a missed bite comes back at the end, then spaced review. A move that is not listed is checked with the engine: within 0.4 of a pawn it says "That is good too. This lesson plays X." and does not count as a miss.
- Unit end: accuracy, what you can now do, next unit, and a way to play (a bot game or play-out where it fits).
- The daily plan picks the next unit from the track the user's games and puzzle results say is weakest, otherwise in balance: tactics most, then endgames and middlegame.
