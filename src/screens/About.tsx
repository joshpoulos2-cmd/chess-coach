import { back } from '../app';
import { List, Page, Row } from '../ui/common';

const CREDITS: [string, string, string][] = [
  ['Stockfish 19 (stockfish.js)', 'GPL-3.0. Source code', 'https://github.com/nmrugg/stockfish.js'],
  ['chessground', 'GPL-3.0, by the Lichess team', 'https://github.com/lichess-org/chessground'],
  ['chess.js', 'BSD-2-Clause, by Jeff Hlywa', 'https://github.com/jhlywa/chess.js'],
  ['PeerJS', 'MIT. Connects two phones for a game with a friend', 'https://github.com/peers/peerjs'],
  ['Lichess puzzle database', 'CC0', 'https://database.lichess.org/#puzzles'],
  ['Lichess opening names', 'CC0', 'https://github.com/lichess-org/chess-openings'],
  ['Lichess opening explorer and tablebase', 'Master games and endgame results, looked up when you are online', 'https://lichess.org/source'],
  ['Classic pieces by Colin M.L. Burnett', 'GPL, as shipped with chessground', 'https://commons.wikimedia.org/wiki/Category:SVG_chess_pieces'],
  ['Wikipedia "Did you know" facts and theory text', 'CC BY-SA 4.0, English Wikipedia and its editors, through the derenrich/enwiki-did-you-know dataset', 'https://en.wikipedia.org/wiki/Wikipedia:Did_you_know'],
  ['Conspiracy theories', 'CC BY-SA 4.0, retold from English Wikipedia articles, with subjects found through Wikidata (CC0)', 'https://en.wikipedia.org/wiki/List_of_conspiracy_theories'],
];

export function About() {
  return (
    <Page title="About" back={() => back('/you')}>
      <p class="muted">Lessons, puzzles, openings, endgames and model games, a review queue, and games against computer opponents with analysis. It works offline, and your progress stays on this device.</p>
      <p class="muted">Playing a friend needs the internet. The two phones connect directly where they can, so each can see the other's internet address. The free PeerJS service introduces them, and sees those addresses too. Where they cannot connect directly, the game goes through a free public relay (broker.hivemq.com or test.mosquitto.org), which sees internet addresses but only encrypted messages. Your friend's phone receives your name, rating and the game, nothing else.</p>
      <p class="muted">Elo here is an in-app estimate. It is not an official rating of any federation or website.</p>
      <p class="muted">The wood board and wood pieces are drawn by a script that ships with the source code, under the same licence as the app. The knight is based on the Classic knight by Colin M.L. Burnett (GPL); the other shapes are our own.</p>
      <p class="muted">Chess Coach is free software under the GPL, version 3 or later. It comes with no warranty.</p>
      <List>
        {CREDITS.map(([name, sub, url]) => (
          <Row key={name} title={name} sub={sub} chevron onClick={() => window.open(url, '_blank', 'noopener')} />
        ))}
      </List>
    </Page>
  );
}
