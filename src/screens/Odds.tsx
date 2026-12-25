/** Play a bot from an opening, an endgame, at piece odds or with pawns only. Never rated. */
import endgames from '#endgames';
import openings from '#openings';
import { useState } from 'preact/hooks';
import { back, go, store, useStore } from '../app';
import { BOT_LEVELS, nearestLevel } from '../core/bot';
import { PLAIN_BOT, eloText, findBot } from '../core/bots';
import { replay, START_FEN } from '../core/chess';
import { ODDS_PIECES, oddsFen, PAWNS_FEN, type OddsPiece } from '../core/odds';
import { buildLine } from '../core/pgn';
import { abandonGame, lossOnAbandon, newId, worthAsking } from '../core/record';
import type { Color } from '../core/types';
import { Board } from '../ui/Board';
import { Button, List, Page, Row, Segmented, Sheet } from '../ui/common';
import { MiniBoard } from '../ui/MiniBoard';
import '../styles/lean.css';
import { coachOn } from './Play';

type Kind = 'odds' | 'pawns' | 'opening' | 'endgame';
type Pick = 'white' | 'random' | 'black';

// Kept while the app is open, so coming back from choosing an opponent keeps your setup.
let kept = {
  kind: 'odds' as Kind, short: 'bot' as 'bot' | 'you', piece: 'knight' as OddsPiece, colour: 'random' as Pick,
  opening: openings[0]!.id, line: 0, depth: 'start' as 'start' | 'whole', endgame: endgames[0]!.id, other: false,
  custom: false,
};

/** The four games most people want, one tap each. */
const PRESETS: [string, Partial<typeof kept>][] = [
  ['Bot has no queen', { kind: 'odds', short: 'bot', piece: 'queen' }],
  ['Bot has no knight', { kind: 'odds', short: 'bot', piece: 'knight' }],
  ['Kings and pawns', { kind: 'pawns' }],
  [`${openings[0]!.name}, 3 moves in`, { kind: 'opening', opening: openings[0]!.id, line: 0, depth: 'start' }],
];

/** The game a setup gives: where it starts and which side you have. */
function position(s: typeof kept, coin: Color) {
  const opening = openings.find((o) => o.id === s.opening) ?? openings[0]!;
  const line = opening.lines[s.line] ?? opening.lines[0]!;
  const endgame = endgames.find((e) => e.id === s.endgame) ?? endgames[0]!;
  const flip = (c: Color): Color => (c === 'white' ? 'black' : 'white');
  const picked: Color = s.colour === 'random' ? coin : s.colour;

  let userColor = picked;
  let startFen = START_FEN;
  let moves: string[] = [];
  if (s.kind === 'odds') startFen = oddsFen(s.piece, s.short === 'you' ? picked : flip(picked));
  if (s.kind === 'pawns') startFen = PAWNS_FEN;
  if (s.kind === 'opening') {
    const all = buildLine(line.pgn).map((m) => m.uci);
    moves = s.depth === 'whole' ? all : all.slice(0, 6);
    userColor = s.colour === 'random' ? opening.side : s.colour;
  }
  if (s.kind === 'endgame') {
    startFen = endgame.fen;
    const toMove: Color = startFen.split(' ')[1] === 'w' ? 'white' : 'black';
    userColor = s.other ? flip(toMove) : toMove;
  }
  return { userColor, startFen, moves, opening, endgame };
}

export function Odds() {
  const p = useStore().data.profile;
  const [s, setState] = useState(kept);
  const set = (next: Partial<typeof kept>) => setState((old) => (kept = { ...old, ...next }));
  const [chosen, setElo] = useState<number | null>(null);
  const bot = findBot(p.settings.bot);
  const elo = bot?.elo ?? chosen ?? nearestLevel(p.elo.play);
  const [coach, setCoach] = useState(coachOn);
  const [confirm, setConfirm] = useState(false);
  // Settled once per visit, so the preview shows the game you get.
  const [coin] = useState<Color>(() => (Math.random() < 0.5 ? 'white' : 'black'));

  const { userColor, startFen, moves, opening, endgame } = position(s, coin);
  const { fens } = replay(startFen, moves);
  /** A ready-made game waiting for the answer to "abandon the current game?". */
  const [preset, setPreset] = useState<typeof kept | null>(null);

  const begin = (from: typeof kept | null = preset) => {
    const g = position(from ?? s, coin);
    void store.commit((tx) => tx.current({
      id: newId(), startedAt: Date.now(), userColor: g.userColor, botElo: elo, ...(bot ? { bot: bot.id } : {}), coach, rated: false,
      startFen: g.startFen, moves: g.moves, ...(g.moves.length ? { from: g.moves.length } : {}),
    }));
    go('/game');
  };
  const start = (from: typeof kept | null) => {
    setPreset(from);
    if (store.data.current && worthAsking(store.data.current)) setConfirm(true);
    else begin(from);
  };

  const colours = (options: [Pick, string][]) => (
    <div class="setting">
      <h3>Your colour</h3>
      <Segmented label="Your colour" value={s.colour} onChange={(colour) => set({ colour })} options={options} />
    </div>
  );

  return (
    <Page title="Odds and positions" back={() => (s.custom ? set({ custom: false }) : back('/play'))} class="play">
      {!s.custom ? <>
        <div class="presets">
          {PRESETS.map(([name, change]) => {
            const setup = { ...s, ...change };
            const g = position(setup, coin);
            return (
              <button type="button" key={name} class="preset-card" onClick={() => start(setup)}>
                <MiniBoard fen={`${replay(g.startFen, g.moves).fens.at(-1)!.split(' ')[0]} ${g.userColor === 'white' ? 'w' : 'b'}`} />
                <b>{name}</b>
              </button>
            );
          })}
        </div>
        <p class="muted small">Against {bot?.name ?? PLAIN_BOT}, {eloText(elo)}. Your rating does not change.</p>
        <Button block onClick={() => set({ custom: true })}>Custom</Button>
      </> : <>
      <Segmented label="Start from" value={s.kind} onChange={(kind) => set({ kind })}
        options={[['odds', 'Odds'], ['pawns', 'Pawns'], ['opening', 'Opening'], ['endgame', 'Endgame']]} />
      <div class="odds-preview"><Board fen={fens.at(-1)!} orientation={userColor} /></div>
      <section class="panel">
        {s.kind === 'odds' && <>
          <div class="setting">
            <h3>Who starts a piece down</h3>
            <Segmented label="Who starts a piece down" value={s.short} onChange={(short) => set({ short })} options={[['bot', 'Opponent'], ['you', 'You']]} />
          </div>
          <label class="setting">
            <h3>Missing piece</h3>
            <select value={s.piece} onChange={(e) => set({ piece: e.currentTarget.value as OddsPiece })}>
              {ODDS_PIECES.map(([v, name]) => <option key={v} value={v}>{name}</option>)}
            </select>
          </label>
          {colours([['white', 'White'], ['random', 'Random'], ['black', 'Black']])}
        </>}
        {s.kind === 'pawns' && <>
          <p class="muted small">Kings and pawns only.</p>
          {colours([['white', 'White'], ['random', 'Random'], ['black', 'Black']])}
        </>}
        {s.kind === 'opening' && <>
          <label class="setting">
            <h3>Opening</h3>
            <select value={opening.id} onChange={(e) => set({ opening: e.currentTarget.value, line: 0 })}>
              {openings.map((o) => <option key={o.id} value={o.id}>{o.name}</option>)}
            </select>
          </label>
          <label class="setting">
            <h3>Line</h3>
            <select value={opening.lines[s.line] ? s.line : 0} onChange={(e) => set({ line: Number(e.currentTarget.value) })}>
              {opening.lines.map((l, i) => <option key={l.name} value={i}>{l.name}</option>)}
            </select>
          </label>
          <Segmented label="How far in" value={s.depth} onChange={(depth) => set({ depth })} options={[['start', '3 moves in'], ['whole', 'End of the line']]} />
          {colours([['random', `Opening side`], ['white', 'White'], ['black', 'Black']])}
        </>}
        {s.kind === 'endgame' && <>
          <label class="setting">
            <h3>Endgame</h3>
            <select value={endgame.id} onChange={(e) => set({ endgame: e.currentTarget.value })}>
              {endgames.map((e) => <option key={e.id} value={e.id}>{e.title}</option>)}
            </select>
          </label>
          <Segmented label="Side" value={s.other ? 'other' : 'move'} onChange={(v) => set({ other: v === 'other' })}
            options={[['move', 'Side to move'], ['other', 'Other side']]} />
          <p class="muted small">You play {userColor === 'white' ? 'White' : 'Black'}.</p>
        </>}
      </section>
      <section class="panel">
        <div class="setting">
          <h3>Opponent: {bot?.name ?? PLAIN_BOT}, {eloText(elo)}</h3>
          {!bot && <input type="range" min={BOT_LEVELS[0]} max={BOT_LEVELS.at(-1)} step={100} value={elo} aria-label="Opponent Elo"
            onInput={(e) => setElo(Number(e.currentTarget.value))} />}
        </div>
        <List><Row title="Choose another opponent" onClick={() => go('/play/bots/pick')} /></List>
        <div class="setting">
          <h3>Coach mode</h3>
          <Segmented label="Coach mode" value={coach ? 'on' : 'off'} onChange={(v) => setCoach(v === 'on')} options={[['on', 'On'], ['off', 'Off']]} />
        </div>
      </section>
      <p class="muted small">These games never change your rating. There is no clock.{store.data.current && ' Starting replaces the game you have in progress.'}</p>
      <div class="play-go">
        <Button variant="primary" block onClick={() => start(null)}>Play</Button>
      </div>
      </>}
      {confirm && (
        <Sheet title="Abandon the current game?" onClose={() => setConfirm(false)}>
          <p class="muted">{store.data.current && lossOnAbandon(store.data.current) ? 'It is rated and under way, so it counts as a loss.'
            : 'The game you have in progress ends here.'}</p>
          <Button variant="danger" onClick={() => { setConfirm(false); void abandonGame(store); begin(); }}>
            {store.data.current && lossOnAbandon(store.data.current) ? 'Take the loss and start' : 'End it and start'}</Button>
          <Button onClick={() => setConfirm(false)}>Keep the game</Button>
        </Sheet>
      )}
    </Page>
  );
}
