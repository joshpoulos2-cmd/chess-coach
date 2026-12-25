# Chess Coach

A chess trainer that installs on a phone from the browser and works offline (except playing a friend). It has no account and no server of its own: progress is stored on the device and can be saved to a backup file.

## What is in it

- **Today and roadmap:** a short daily plan and stages from first moves to club level.
- **Puzzles:** rated training by theme, spaced review of what you missed, a daily puzzle, Rush (3 or 5 minutes), Streak and a coordinates drill.
- **Learn:** lessons, an opening path of short units (watch, play, choose, spot the threat, punish mistakes) with crowns and a game from the opening afterwards, openings to study and drill, endgames to play out and annotated model games.
- **Play:** computer opponents with or without a clock: a plain Coach at any strength from 400 to 2400, or a large roster of named opponents up to about 3000 with their own styles and openings, optional board aids, premoves and takebacks.
- **Play a friend:** two phones with the app, joined by a six character code. Unrated, with clocks, draw offers, takebacks and rematch.
- **Review:** move by move analysis, accuracy, a retry of your own mistakes, an analysis board and board editor, and a library of your games.
- **Import:** games from chess.com, Lichess or PGN.

Elo in the app is its own estimate and is not an official rating.

## How playing a friend connects

The game travels straight from phone to phone over a WebRTC data channel. The free public PeerJS broker only introduces the two, and PeerJS's relay passes the encrypted traffic on when no direct path exists. So:

- your friend's phone can see your internet address, and you can see theirs;
- the broker and relay see both addresses, but not the moves (the data channel is encrypted);
- your friend's phone receives your chosen name, ratings, the clock, moves and game actions. Nothing else is sent, and there are no analytics.

Each phone checks everything that arrives, but each also keeps its own clock, so this is for friends, not for strangers you do not trust. The protocol is in `src/core/friend.ts`; raise `PROTOCOL` when an older app could no longer follow.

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
