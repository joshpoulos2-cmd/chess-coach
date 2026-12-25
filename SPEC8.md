# Chess Coach, version 8: the tools still missing
Found by comparing the app with what other chess teaching apps offer. Everything works without a server or an account, offline except where noted, and follows SPEC.md. New stored fields are optional, defaulted in `migrate()`, checked in backup.ts and covered by tests. Nothing here changes how ratings are calculated.

## A. My games (branch mygames)
1. **Review all my games**: one button that works through every unreviewed game, newest first, in the background while the app is open: progress "12 of 40", pause, survives moving between screens and resumes after a restart. It gives way at once whenever another screen needs the engine. Import reaches further back: choose 1, 3, 6 or 12 months, up to 300 games, kept within sensible storage.
2. **Learn from my mistakes**: every mistake and blunder from reviewed games as positions to solve again, filterable by phase, opening, time control and kind (hung a piece, missed a tactic, missed mate, bad trade). Solve it, see why the game move failed and what was right. Those missed join spaced review; no flood of cards: at most 10 new a day. From any mistake, "Practise this pattern" opens puzzles of the matching theme, only when the theme is really identified.
3. **My opening tree**: the moves actually played in my games as White and as Black, each with count, my score and average result, opponents' replies, and where I leave my chosen lines. "Weak spots": positions reached at least three times with a poor score. From any node: practise from here, open the lesson or unit for that opening, see the games.

## B. Deeper review (branch deepreview)
1. **Engine lines**: in analysis and the board editor, the best one to three lines written out in SAN with evaluations, tap a move to preview it on the board, play the line forward and back. In game review, "Show the follow-up" on a mistake plays out why it loses, and on the best move why it wins.
2. **Deep review**: an optional slower pass (about 1.5 s a position) with progress and cancel; grades update, and the page says which kind of review was used.
3. **Time use**: where clock times exist, time spent on each move beside the move and as bars under the evaluation graph, with plain facts: moves played in under 3 s that were mistakes, the longest think and whether it helped.
4. **Draw on the board** in analysis, review, studies and the editor: long press or a Draw button, then drag for arrows and tap for circles, four colours, clear. Must not interfere with moving or scrolling on a phone.
Analysis.tsx is also being laid out again by the game screen builder: put everything in new components and add only the hooks to Analysis.tsx.

## C. More trainers (branch moretrainers)
1. **Is it safe?** The most valuable drill at 1000. A real position and one move: say safe or not, then, if not, tap what punishes it. Later levels: choose the safe one of two or three natural moves. Ends with what was missed (undefended piece, back rank, fork, discovered attack), computed and never guessed.
2. **Guess the move**: any whole model game or imported game, choose a side, guess every move after the opening. Points against the move played and the engine's best, so a different good move scores; a short reason from `explain`; a score per game and best scores kept. The marked-move version of model games stays.
3. **Use your clock**: a set of positions with one time budget. Some are quiet and deserve ten seconds, some critical and deserve a minute. Score joins right answers and time well spent, then says which positions deserved more or less.
4. **Name the square** and **read the move** (see `Nf3`, play it; see a move played, pick its name), beside the existing Coordinates.

## D. Habits and review (branch habits)
1. **My cards**: everything in spaced review: due, upcoming by day, hardest, by kind; look at one, practise early (unscored for the schedule), remove, undo remove.
2. **Daily puzzle calendar**: past days from the app's start date, the same puzzle for a date always, with ticks for solved ones.
3. **Streak protection**: one missed day a week does not end a streak, shown honestly as a rest day. **Reminder**: a button that makes a repeating calendar file for a time the user picks, since a web app without a server cannot send its own alerts; say so plainly.
4. **Opening practice that feels real**: the opponent picks replies by how often they are really played (bundled weights, not a live call), plus "weak lines only" and a timed mode.

## E. Openings in depth (branch openingdepth)
For the ten openings a 1000 player is most likely to choose and meet, add the common sidelines and traps, both setting and avoiding: about 60 lines in the existing opening format and matching bites in the paths. Moves and frequencies checked against the masters explorer where it answers, soundness against the engine, every sentence against the board.
