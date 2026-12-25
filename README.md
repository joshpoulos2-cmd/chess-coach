# Chess Coach

An offline iPhone web app that teaches chess: daily plan, puzzles, spaced review, openings,
lessons, a bot with a coach mode and game review. No accounts and no server.

## Run

    npm install
    npm run dev       # http://localhost:5199
    npm test
    npm run build     # static site in dist/, works from any subpath

To install on an iPhone, host `dist/` over HTTPS, open it in Safari and choose
Share, then Add to Home Screen. The Home Screen app keeps its own progress.
Export a backup from You, then Backup, now and then.

## Data scripts

    node scripts/build-eco.mjs     # data-src/*.tsv -> public/data/eco.json
    node scripts/build-icons.mjs   # public/icons/*.png

## Licence

GPL-3.0-or-later, see LICENSE. Includes Stockfish (GPL-3.0,
https://github.com/nmrugg/stockfish.js), chessground (GPL-3.0), chess.js (BSD-2-Clause),
the Lichess puzzle database and opening names (CC0) and the staunty pieces by sadsnake1
(CC BY-NC-SA 4.0, non-commercial use only).
