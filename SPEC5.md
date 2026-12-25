# Puzzle format (user: "I want the puzzles tab to copy the format of the chess.com puzzles phone page. I just love the format.")
Follow the layout closely. Draw every icon, tile and piece decoration ourselves (or use the piece sets already in the app). Never use chess.com's logo, artwork, mascots, coach portraits, name or text. Pictures of their store page, for layout only: /private/tmp/claude-501/s/155572474281/scratchpad/ref/b3.jpg (solving a puzzle), b4.jpg (trail of tiles with the button under it), b5.jpg (review with speech bubble). Do not copy those files into the project.

## Look
Warm near-black background, slightly lighter raised cards, bold rounded headings, one large green button with a darker lower edge that presses down, orange as the puzzle colour, yellow progress bar and streak flame, soft square corners of about 10 px. Everything feels like solid objects: tiles and buttons have a visible lower edge. Quick, small motion (150 to 250 ms), none with reduced motion.

## 1. Puzzles tab (branch puzzletab)
- Slim centred header: puzzle icon and "Puzzles". A stats button on the right.
- The page is a **winding trail of diamond tiles** going up, one per level of `src/core/puzzlePath.ts`. Each tile carries an icon for its pattern (fork, pin, mate, and so on), with large 3D-looking pieces standing beside the trail as decoration. Passed levels are solid colour, the current one glows with a small white "Next" bubble, later ones are dim. It opens with the current level in view. Tapping a tile shows its pattern, progress, and "Learn it" and "Practise".
- Above the button: the current level's name, Elo, and progress bar.
- Fixed at the bottom, over the tab bar: a small square list button and the wide green **Solve puzzles** button.
- Directly under the header, a compact row of tiles for Rush, Streak, Daily and Review (with the number due). The list button opens a sheet with everything else: all patterns in groups with search, custom sets, history, failed puzzles, coordinates, practice.

## 2. Solving a puzzle (branch puzzles)
Top to bottom at 375x667, nothing moves or resizes at any time:
- Header 44 px: back, level icon and "Puzzles", settings gear (difficulty, sounds, board).
- **Speech bubble area**, about 120 px: white bubble with dark text beside a small coach avatar of our own (a simple piece in a circle). Before the move: "White to move. Find the best move." After a move: a round badge (tick, cross) and the move in figurine style, such as a queen symbol and "h6#", then the sentence. All hints, "why not" and teaching appear here. Longer text scrolls inside the bubble.
- Board, full width.
- **Card under the board**, about 60 px: Elo large, change in green or red, flame with the current run, time, and the yellow bar towards the next level with its number at the end (points from `pointsFor`, stored in `profile.pathPoints`; points never go down).
- Bottom row: Analysis (icon with label), wide green **Next** in the middle, Retry (icon with label). While solving: Hint and Solution as icon with label, no green button until solved. After a miss: Retry is the green button.
