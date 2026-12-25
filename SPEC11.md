# Chess Coach, version 11: a game with the coach
The user wants coach mode to feel like a lesson during a real game, as in the best teaching apps. Layout as now (GameFrame, coach variant); own words and artwork. A coach game starts **unrated with everything on**. "Quiet coach, rated" is a small choice on the setup screen, not the default.

**Before your move.** The coach's bubble says the one thing that matters, in one sentence, chosen in this order: you are in check; a real threat against you (name the piece and square, red arrow); a tactic you have (say only "Look for a check or a capture", never the move); a piece of yours that is loose; the opening's next idea in words, with its name; otherwise a plan from the position (undeveloped piece, king still in the centre, open file, passed pawn). Every sentence comes from facts checked on the board. If nothing is certain the coach says nothing rather than something vague.
**After your move.** The grade badge with tinted squares, and one or two sentences on why, from `core/explain.ts`: what it does if good, what it allows if bad (show the reply as an arrow). Praise is specific and rare: only Great, Brilliant and Best in a hard position.
**A mistake.** The bot does not reply yet. The bubble says what goes wrong, with two buttons: **Try again** (takes it back, no penalty) and **Play on**. After a second miss, a hint: first the idea, then the piece, then the move. "Show me" plays the best line two or three moves deep on the board, then returns. A slip that costs little (inaccuracy) never interrupts.
**Hints** come in the same three steps. No limit.
**Opponent's move.** One short line on what it does or threatens, only when there is something to say.
**How often it speaks.** Setting on the setup screen and in Options: "Every move", "Key moments" (default), "Only mistakes".
**Strength.** Matched to the player's Play rating (near 800 now), adjusting quietly between games: two wins in a row raise it 100, two losses lower it 100. The coach's strength is shown.
**Read aloud** works if switched on.
**At the end.** The coach names the one lesson of the game in a sentence ("You left pieces undefended three times"), with one button to the lesson or puzzles that train it, and the usual review. The mistakes become review cards as now.
**Never**: wrong or generic claims, two bubbles at once, a wait of over about a second before the bot moves when nothing is wrong, or board movement when text changes. The engine must grade quickly at first (about 0.4 s) and may refine silently.

Tests: message choice order, no claim that a board check contradicts (random positions, 500), retry and play on, hint steps, unrated and quiet rated, strength steps, speech amount.
