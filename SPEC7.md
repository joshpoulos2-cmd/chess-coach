# Chess Coach, version 7: game screens
The user wants the game itself to look and feel like the chess.com phone app, against friends, against bots and with the coach. Copy the LAYOUT and the behaviour. Do not copy artwork, logos, piece sets, sounds, bot or coach portraits, names or wording: use our pieces, our avatars, our icons and our own words. "Real people" means a friend by code. No real person is a bot.

## One shared game frame (new `src/ui/GameFrame.tsx`, used by all three)
Top to bottom at 375x667, board full width, and nothing in this list ever changes the board's position or size:
1. **Header**, 44 px: back arrow left; centred title (friend's or bot's name, or "Coach"); one icon right (sound or settings).
2. **Move strip**, 32 px, directly under the header: one line that scrolls sideways, `1. e4 e5 2. Nf3`, current move in a filled pill and kept in view, tap to look back. Empty strip keeps its height and shows the opening name once known.
3. **Their bar**, 48 px: square avatar 36 px with rounded corners; name in bold with rating in grey after it; under the name the pieces they have taken, small and grouped by type and overlapping, then `+3` for the side ahead. Clock at the right in its own box.
4. **Board**, edge to edge. Last move tinted, legal moves as dots and capture rings, check glow, premoves tinted differently.
5. **Your bar**, the same, mirrored in meaning: you are always at the bottom unless flipped.
6. **Message area**, whatever height is left, text never clipped: draw offers, takebacks, connection state, "Your move".
7. **Bottom bar**, 56 px plus the safe area: four or five equal buttons, icon above a small label.
On taller phones the extra space goes to the message area. On 667 px screens the coach bubble takes the message area's place; it never covers the board.

**Clock box**: the running clock is bright (light box, dark text), the waiting one dim. Under 20 seconds it turns red and shows tenths. No clock: hide the box. Tabular figures, so nothing jiggles.

## Three variants
- **Friend**: bottom bar Options, Chat (phrases), Takeback (if allowed), Back, Forward. Offers appear as a bar with accept and decline. Connection state is a small dot on the friend's avatar plus a line in the message area.
- **Bot**: the bot's avatar at the left with a speech bubble in the message area or beside the bar: a short line at the start, on a capture, on a blunder by either side, and at the end, in that bot's own voice (reuse existing lines; write more where thin, our own words). Bottom bar Options, Hint, Undo, Back, Forward. Hint and Undo are hidden or greyed when the game's mode forbids them, and still make it unrated as today.
- **Coach**: the coach's bubble is large, above the board in place of the move strip's lower neighbour if there is room, otherwise in the message area. After each of your moves: the move's badge (best, excellent, good, book, inaccuracy, mistake, blunder, great, brilliant) on its square and in the bubble, one sentence saying why, computed as now by `explain`, never invented. On a mistake: Retry and Show buttons. Evaluation bar on. Before your move the coach may point out a threat. Bottom bar Options, Hint, Undo, Back, Forward.

## Options sheet
Flip board, offer draw, resign or abort (abort before move 2), sound, eval bar, threat arrows, suggestions, move feedback, blindfold, board and pieces, new game. Only what applies. Resign always asks once.

## Game over
A card rises over the lower part of the screen, with a close cross that leaves the final board to look at. Title "You won", "You lost" or "Draw", under it how ("by checkmate", "on time"). Both avatars with the score between them, the winner's ringed in green. Rating change counts up or down for rated games ("1012, +8"); "Unrated" otherwise. A row of three small facts from the game that need no engine wait (moves, captured lead, time left). Main button **Game review**, full width green; then Rematch and New game side by side. Once the quick review is ready the accuracy for both sides fades in on the same card without moving the buttons.

## Feel
Piece slide about 150 ms, drag with a lifted piece above the finger and a large ring on the square under it, tap-tap as well, haptic tick where the browser allows, distinct sounds for move, capture, check, castle, promotion and end. Promotion picker opens on the promotion file over the board. Reduced motion respected. Dark first, light mode right too.

## Game review entry
From the card: the review opens on a summary (accuracy for both, a row of counts per badge for both sides, phase ratings), with a big Start review button; then the coach bubble walks key moves one by one with Next, badge on the square, best move arrow, and Retry on mistakes. Reuse Analysis and Story; change layout only.

## Rules kept
Ratings, saving, clocks, takeback rules, unrated rules, resume after reload and the friend protocol stay exactly as they are. This is a presentation change: no change in src/core beyond small pure helpers with tests.
