import openings from '#openings';
import { Chess } from 'chess.js';
import { useEffect, useMemo, useState } from 'preact/hooks';
import { back, go, store, useStore } from '../app';
import { BOT_LEVELS, nearestLevel } from '../core/bot';
import { posKey, replay, START_FEN } from '../core/chess';
import { loadEco, openingName, type Eco } from '../core/eco';
import { pathOpenings, unitsOf, unlocked } from '../core/path';
import { abandonGame, lossOnAbandon, newId } from '../core/record';
import { bookOf, branches, buildTree, leavings, score, WEAK_GAMES, WEAK_SCORE, weakSpots, type TreeNode } from '../core/tree';
import type { Color, Profile } from '../core/types';
import { Backfill } from '../ui/Backfill';
import { Board } from '../ui/Board';
import { BoardScreen, Button, List, Page, Row, Segmented, Sheet } from '../ui/common';
import { gameRow } from './Library';
import '../styles/mygames.css';

let kept: Color = 'white';

/** "1. e4 c5 2. Nf3" */
function written(path: string[]): string {
  return replay(START_FEN, path).sans.map((s, i) => (i % 2 ? s : `${i / 2 + 1}. ${s}`)).join(' ');
}
const results = (n: { games: number; won: number; drawn: number; lost: number }) => {
  const s = score(n);
  return `${n.games} ${n.games === 1 ? 'game' : 'games'}${s === null ? '' : `, you scored ${s}%`}`;
};
const link = (colour: Color, path: string[]) => `/tree/${colour}${path.length ? `/${path.join(',')}` : ''}`;

/** The lines you chose, or the path's starting openings until you choose. */
function lines(p: Profile) {
  const mine = openings.filter((o) => p.repertoire.includes(o.id));
  return mine.length ? { list: mine, what: 'your lines' } : { list: pathOpenings(p), what: 'the starting lines of your path' };
}

function useTree(colour: Color) {
  const { data, version } = useStore();
  return useMemo(() => buildTree(Object.values(data.games), colour), [colour, version]);
}

export function MyTree() {
  const [colour, setColour] = useState(kept);
  const tree = useTree(colour);
  const p = useStore().data.profile;
  const chosen = lines(p);
  const book = useMemo(() => bookOf(chosen.list, colour), [colour, chosen.list.map((o) => o.id).join()]);
  const root = tree.get(posKey(START_FEN));
  const weak = useMemo(() => weakSpots(tree), [tree]);
  const left = useMemo(() => leavings(tree, book).slice(0, 8), [tree, book]);
  return (
    <Page title="My opening tree" back={() => back('/you')}>
      <Segmented label="Colour" value={colour} onChange={(v) => setColour((kept = v))} options={[['white', 'As White'], ['black', 'As Black']]} />
      {!root ? (
        <section class="panel">
          <p>No games as {colour === 'white' ? 'White' : 'Black'} yet. Play or import some and their openings grow here.</p>
          <Button onClick={() => go('/import')}>Import games</Button>
        </section>
      ) : <>
        <p class="muted small">{results(root)}.</p>
        <Button variant="primary" block onClick={() => go(link(colour, []))}>Walk the tree</Button>
        <section class="section">
          <h3>Weak spots</h3>
          {weak.length ? (
            <List>
              {weak.map((n) => <Row key={n.key} title={written(n.path)} sub={results(n)} onClick={() => go(link(colour, n.path))} />)}
            </List>
          ) : <p class="muted small">No position reached {WEAK_GAMES} times or more where you score under {WEAK_SCORE}%.</p>}
        </section>
        <section class="section">
          <h3>Where you leave {chosen.what}</h3>
          {left.length ? (
            <List>
              {left.map(({ node, branch }) => (
                <Row key={node.key + branch.uci} title={written([...node.path, branch.uci])} sub={results(branch)}
                  onClick={() => go(link(colour, node.path))} />
              ))}
            </List>
          ) : <p class="muted small">No game has left them by a move of yours.</p>}
        </section>
        <Backfill />
      </>}
    </Page>
  );
}

/** The unit or opening page that teaches this position. */
function lesson(p: Profile, key: string, colour: Color): { label: string; route: string } | null {
  const first = [...openings.filter((o) => p.repertoire.includes(o.id)), ...pathOpenings(p), ...openings];
  for (const o of first) {
    if (o.side !== colour) continue;
    const units = unitsOf(o);
    const unit = units.find((u) => u.moves.slice(u.from - 1, u.to).some((m) => posKey(m.after) === key));
    if (unit) {
      return { label: `Learn this: ${o.name}`, route: unlocked(p, units, unit.n) ? `/unit/${o.id}/${unit.n}` : `/path/${o.id}` };
    }
  }
  return null;
}

export function TreeWalk({ colour, moves }: { colour: Color; moves: string }) {
  const tree = useTree(colour);
  const { profile: p, games, current } = useStore().data;
  const [sheet, setSheet] = useState<'games' | 'play' | null>(null);
  const [eco, setEco] = useState<Eco>({});
  useEffect(() => { void loadEco().then(setEco); }, []);
  const asked = moves ? moves.split(',') : [];
  const { fens, sans } = replay(START_FEN, asked);
  const path = asked.slice(0, sans.length);
  const fen = fens[fens.length - 1]!;
  const node: TreeNode | undefined = tree.get(posKey(fen));
  const chosen = lines(p);
  const own = useMemo(() => bookOf(chosen.list, colour), [colour, chosen.list.map((o) => o.id).join()]).get(posKey(fen));
  const mine = new Chess(fen).turn() === colour[0];
  const teach = path.length >= (colour === 'white' ? 2 : 1) ? lesson(p, posKey(fen), colour) : null;
  const over = new Chess(fen).isGameOver();
  const last = path.at(-1);
  const side = colour === 'white' ? 'White' : 'Black';

  const practise = (sure = false) => {
    if (!sure && current?.moves.length) return setSheet('play');
    if (current) void abandonGame(store);
    const level = nearestLevel(p.elo.play);
    void store.commit((tx) => tx.current({
      id: newId(), startedAt: Date.now(), userColor: colour, botElo: BOT_LEVELS.includes(level) ? level : BOT_LEVELS[0]!,
      coach: false, rated: false, startFen: fen, moves: [],
    }));
    go('/game');
  };

  return (
    <>
      <BoardScreen
        title={openingName(eco, fens)?.replace(/^[A-E]\d\d /, '') ?? `Your games as ${side}`} sub={node ? results(node) : 'Not in your games'}
        onBack={() => back('/tree')}
        board={<Board fen={fen} orientation={colour} lastMove={last ? [last.slice(0, 2), last.slice(2, 4)] : null} />}
        panel={<>
          <p class="mine-line">{path.length ? written(path) : 'Start of the game'}</p>
          {node && node.moves.size > 0 ? <>
            <h3 class="mine-head">{mine ? 'Your moves' : 'Replies you have met'}</h3>
            <ul class="mine-moves">
              {branches(node).map((b) => (
                <li key={b.uci}>
                  <button type="button" onClick={() => go(link(colour, [...path, b.uci]))}>
                    <b>{b.san}</b>
                    <span>{mine && own && <i class={`chip${own.has(b.uci) ? ' good' : ''}`}>{own.has(b.uci) ? 'In your line' : 'Off your line'}</i>}</span>
                    <span>{b.games} {b.games === 1 ? 'game' : 'games'}</span>
                    <span>{score(b) === null ? '' : `${score(b)}%`}</span>
                  </button>
                </li>
              ))}
            </ul>
            <p class="muted small">The percentage is your average result: a win counts 1, a draw a half.</p>
          </> : <p class="muted small">Your games go no further from here, or the tree stops at move 15.</p>}
          {teach && <Button onClick={() => go(teach.route)}>{teach.label}</Button>}
        </>}
        actions={<>
          <Button icon="back" label="Previous move" disabled={!path.length} onClick={() => go(link(colour, path.slice(0, -1)), true)} />
          <Button disabled={!node} onClick={() => setSheet('games')}>Games</Button>
          <Button variant="primary" disabled={over} onClick={() => practise()}>Practise</Button>
        </>}
      />
      {sheet === 'games' && node && (
        <Sheet title="The games" onClose={() => setSheet(null)}>
          <div class="sheet-games">
            <List>{node.ids.flatMap((id) => games[id] ?? []).sort((a, b) => b.t - a.t).slice(0, 30).map(gameRow)}</List>
          </div>
          <Button block onClick={() => setSheet(null)}>Close</Button>
        </Sheet>
      )}
      {sheet === 'play' && current && (
        <Sheet title="Leave your game?" onClose={() => setSheet(null)}>
          <p>You have a game in progress. Starting from here ends it{lossOnAbandon(current) ? ' and counts it as a loss' : ''}.</p>
          <Button block variant="danger" onClick={() => practise(true)}>Start from here</Button>
          <Button block onClick={() => setSheet(null)}>Keep my game</Button>
        </Sheet>
      )}
    </>
  );
}
