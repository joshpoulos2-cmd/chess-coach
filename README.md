# Chess Coach

A chess trainer that installs on a phone from the browser and works offline. It has no account and no server: progress is stored on the device and can be saved to a backup file.

## What is in it

- **Today and roadmap:** a short daily plan and stages from first moves to club level.
- **Puzzles:** rated training by theme, spaced review of what you missed, a daily puzzle, Rush (3 or 5 minutes), Streak and a coordinates drill.
- **Learn:** lessons, an opening path of short units (watch, play, choose, spot the threat, punish mistakes) with crowns and a game from the opening afterwards, openings to study and drill, endgames to play out and annotated model games.
- **Play:** computer opponents with or without a clock: a plain Coach at any strength from 400 to 2400, or a large roster of named opponents up to about 3000 with their own styles and openings, optional board aids, premoves and takebacks.
- **Review:** move by move analysis, accuracy, a retry of your own mistakes, an analysis board and board editor, and a library of your games.
- **Import:** games from chess.com, Lichess or PGN.

Elo in the app is its own estimate and is not an official rating.

## Run

```
npm install
npm run dev      # http://localhost:5199
npm test
npm run build    # output in dist/
```

To install on an iPhone, open the hosted build in Safari, tap Share, then Add to Home Screen.

## Data scripts

- `scripts/build-eco.mjs` builds the opening names file.
- `scripts/build-icons.mjs` draws the app icons.

## Measuring bot styles

A style should not change how strong an opponent is. `tests/style-strength` plays a styled bot against the plain one; see the top of that file.

## Licence

GPL-3.0-or-later, see LICENSE. Stockfish and chessground are GPL-3.0. Puzzles and opening names come from the Lichess databases (CC0). The Staunty pieces by sadsnake1 are CC BY-NC-SA 4.0, so this build may not be sold. The Classic pieces are by Colin M.L. Burnett (GPL). Full credits are on the About screen.
