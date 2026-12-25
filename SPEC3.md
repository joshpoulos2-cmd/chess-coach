# Chess Coach, version 3: complete learning coverage
User request: thorough, nothing worth learning missing compared with chess.com and Lichess, many opponents and styles. SPEC.md and SPEC2.md rules all still apply (design, plain copy, no em dashes, additive data, offline first, progress never lost).

## Coverage map (what both sites teach or train, and where ours lives)
Rules and notation course; tactics by theme; checkmate patterns; strategy; pawn structures; openings with explorer; endgame practice with tablebase; model games; analysis; review and insights; vision, calculation and memory trainers; puzzle modes; many bots; studies you build yourself; time controls; reports. Left out: live play against people, clubs, chat, video, and rule variants that chess.js cannot play correctly (say so in About).

## Stage 6: structure and explorer
1. **Courses**: Learn > Lessons is organised as courses (field `course` on a lesson), each with a short description, progress, and "Continue". Suggested filter: Rules, Tactics, Checkmates, Strategy, Pawn structures, Openings, Endgames, Calculation, Psychology and practical play. Level still shown. One search field finds lessons, openings, endgames, games, patterns, bots and glossary terms.
2. **Checkmate patterns** (#patterns): [{id,name,level,idea,fen,best[],themes?}] gallery with a diagram and a trainer (solve from memory, spaced review).
3. **Glossary** (#glossary): [{term,meaning,link?}], searchable; terms in lesson text open the meaning on tap (first use only, subtle underline).
4. **Opening explorer** on the analysis board, in game review and on opening pages: moves with games count and White/draw/Black bar. Offline source = our own opening content and eco names. Online source = https://explorer.lichess.ovh/masters?play=<uci,...> or ?fen=, plain GET, no identifying headers, debounced 300 ms, cached in IndexedDB (own database, capped), silent fallback offline, stop for 60 s after a 429. Tapping a master game opens it on the board (https://explorer.lichess.ovh/masters/pgn/<id>). Credit in About.
5. **Tablebase** on the analysis board with 7 pieces or fewer: win, draw or loss for each move from https://tablebase.lichess.ovh/standard?fen=, same rules. Endgame practice: after a failed attempt show the exact move where the result was thrown away (online), engine estimate offline.
6. **My studies**: named studies with chapters. Add from analysis board, a game, or pasted PGN (with comments and variations read where possible). Edit comments and arrows on moves, reorder, delete, export PGN. "Train this" turns a chapter into a line trainer with spaced review, so users can build their own repertoire. Included in backups.

## Stage 7: trainers and insight
1. **Trainers** (Practice hub, each with best score and level that adapts): square colours; knight routes (shortest path); find all checks, captures and threats; count attackers and defenders; hidden pieces (memorise then rebuild); visualise a line (moves given as text, board frozen, then answer or play the next move); blindfold game option in bot games (pieces hidden, hold to peek); guess the evaluation (who is better and by how much, from real positions, engine-checked); best-move under time pressure; conversion trainer (start from winning positions of the user's own games, finish them); defend trainer (start from worse positions).
2. **Puzzle sets**: custom set by themes, rating range and length; repeat a fixed set until fast and accurate (the woodpecker method) with time and accuracy per cycle; retry failed puzzles; full history with search.
3. **Odds and starting positions**: play bots from a chosen opening, from any endgame, with piece odds either way, pawns-only game, all unrated.
4. **Insights** screen from reviewed games: accuracy by phase, colour, opening, time control, opponent strength and game length; blunders by cause (hung piece, missed tactic by theme, time trouble under 20% of clock, missed mate, endgame technique); conversion and comeback rates; how often each opening goes well. Needs a minimum sample per claim and says when data is thin. Top three findings in plain words, each with one button that starts the right training. Findings feed the roadmap and the daily plan.
5. **Weekly report** on Today every Monday: time, solved, rating change, best win, biggest leak, plan for the week. Milestones (quiet list, no pop-up spam).
6. **Game review story**: 3 to 5 key moments with why, the turning point and one takeaway, before the move list.
7. **Read aloud** toggle for lesson and review text using the phone's built-in voice, off by default.

## Stage 6A, FIRST PRIORITY: opening path (user request: learn openings like Duolingo's chess course)
The user is about 1000 Elo and wants to improve fast. Do our own design, not Duolingo's artwork, names, mascots or sounds.
- Each opening becomes a **path** of small units. A unit is 2 to 4 minutes, 8 to 12 bites, one new idea of 2 to 4 moves at most, mixed with older ones.
- Bite types, generated from line content plus `content/bites.mjs`: watch and copy (move shown with arrow, then repeat it); play the move; play the next two moves; which move and why (3 choices); true reason for a move (3 choices); what is Black threatening (tap the square); punish the mistake (opponent leaves the line, find the refutation, engine-verified); spot the plan (tap the target square or piece); finish the setup (place pieces where they belong); speed round (known moves against the clock).
- Instant feedback under the board, one short sentence of why. A missed bite comes back at the end of the unit and later in spaced review. No hearts, no lockouts, no guilt.
- Unit end: accuracy, combo, what you can now do ("You can now meet 3...Bc5"), next unit button. Units unlock in order but can be tested out of with a 6-bite check.
- Path screen: vertical trail of units with crowns 0 to 3 (learned, recalled, fast and clean), the current one large. Each path ends with "Play it": a bot game from that opening, then a review of how the opening went.
- Daily plan's opening step becomes the next unit of the recommended path. For about 1000 Elo recommend Italian (White), and one simple answer each to 1.e4 and 1.d4, finishing those before suggesting more.
- When an imported or bot game leaves a known line, make a bite from that exact position.
- The same bite engine later serves tactics and endgame lessons ("quick bites" on every lesson).
## Level focus
Depth matters most from 1000 to 1500: that range gets the most lessons, patterns, endgames and bots spaced about 50 Elo apart.
