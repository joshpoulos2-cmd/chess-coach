import openings from '#openings';
import { useEffect, useMemo, useState } from 'preact/hooks';
import { back, go, useStore } from '../app';
import { replay } from '../core/chess';
import { loadEco, openingName, type Eco } from '../core/eco';
import { filterGames, NO_FILTERS, openingStats, outcome, PAGE, type Filters } from '../core/library';
import type { Game } from '../core/types';
import { Backfill } from '../ui/Backfill';
import { yours } from '../core/yours';
import { Button, List, Page, Row, Segmented } from '../ui/common';
import { MyGamesLinks } from '../ui/MyGamesLinks';
import { Place } from '../ui/Place';

export const gameRow = (g: Game) => (
  <Row key={g.id} title={`${g.white} vs ${g.black}`} onClick={() => go(`/analysis/${g.id}`)}
    sub={`${new Date(g.t).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })}${g.opening ? `, ${g.opening}` : ''}`}
    trail={g.result === '1/2-1/2' ? '½-½' : g.result} />
);

const SELECTS: [Exclude<keyof Filters, 'text'>, string, [string, string][]][] = [
  ['result', 'Result', [['all', 'Any result'], ['won', 'Won'], ['lost', 'Lost'], ['drawn', 'Drawn']]],
  ['colour', 'Colour', [['all', 'Either colour'], ['white', 'As White'], ['black', 'As Black']]],
  ['clock', 'Clock', [['all', 'Any clock'], ['bullet', 'Bullet'], ['blitz', 'Blitz'], ['rapid', 'Rapid'], ['none', 'No clock']]],
  ['source', 'Source', [['all', 'Any source'], ['bot', 'Against the computer'], ['friend', 'Against a friend'], ['local', 'On one phone'], ['chesscom', 'chess.com'], ['lichess', 'Lichess'], ['pgn', 'PGN']]],
];

/** Fewer games than this are quicker to scan than to filter. */
const FILTERS_FROM = 8;

// Kept while the app is open, so coming back from a game keeps your place.
let kept = { view: 'games' as 'games' | 'openings', filters: NO_FILTERS, shown: PAGE };

export function Library() {
  const games = useStore().data.games;
  const [{ view, filters, shown }, setState] = useState(kept);
  const set = (next: Partial<typeof kept>) => setState((s) => (kept = { ...s, ...next }));
  const all = useMemo(() => Object.values(games), [games]);
  const list = filterGames(all, filters);
  const [eco, setEco] = useState<Eco | null>(null);
  useEffect(() => { void loadEco().then(setEco); }, []);
  // Games never reviewed have no stored opening name, so work it out here.
  const stats = useMemo(() => (view === 'openings' && eco ? openingStats(all.map((g) => (
    g.opening ? g : { ...g, opening: openingName(eco, replay(g.startFen, g.moves.slice(0, 30)).fens) })), openings) : null), [view, eco, all]);

  return (
    <Page title="Game library" back={() => back('/you')}>
      <Backfill />
      {!all.length ? (
        <>
          <p class="muted">No games yet. Play one, or bring in your games from chess.com or Lichess.</p>
          <Button variant="primary" onClick={() => go('/play')}>Play a game</Button>
          <Button onClick={() => go('/import')}>Import games</Button>
        </>
      ) : (<>
      <Segmented label="View" value={view} onChange={(v) => set({ view: v })} options={[['games', 'All games'], ['openings', 'Openings you play']]} />
      {view === 'games' ? (
        <>
          {all.length >= FILTERS_FROM && <div class="filters">
            <input type="search" aria-label="Search by name" placeholder="Search by name or opening" value={filters.text}
              onInput={(e) => set({ filters: { ...filters, text: e.currentTarget.value }, shown: PAGE })} />
            {SELECTS.map(([key, label, options]) => (
              <select key={key} aria-label={label} value={filters[key]}
                onChange={(e) => set({ filters: { ...filters, [key]: e.currentTarget.value }, shown: PAGE })}>
                {options.map(([v, name]) => <option key={v} value={v}>{name}</option>)}
              </select>
            ))}
          </div>}
          <p class="muted small">
            {`${list.length} ${list.length === 1 ? 'game' : 'games'}: ${list.filter((g) => outcome(g) === 'won').length} won, ${list.filter((g) => outcome(g) === 'lost').length} lost, ${list.filter((g) => outcome(g) === 'drawn').length} drawn.${list.some((g) => !yours(g)) ? ' Games you did not say you played in are left out.' : ''}`}
          </p>
          <List>
            {list.slice(0, shown).map(gameRow)}
            {list.length > shown && <Row title="Show more" onClick={() => set({ shown: shown + PAGE })} />}
            <Row title="Import games" lead={<Place name="import" />} onClick={() => go('/import')} />
          </List>
        </>
      ) : !stats ? (
        <p class="muted small">Reading your games.</p>
      ) : stats.length === 0 ? (
        <p class="muted small">Play or import a game and its opening shows up here.</p>
      ) : (
        <>
          <table class="openings-table">
            <thead><tr><th>Opening</th><th>Games</th><th>Score</th></tr></thead>
            <tbody>
              {stats.map((s) => (
                <tr key={s.name + s.colour}>
                  <td>{s.name}<small>As {s.colour === 'white' ? 'White' : 'Black'}</small>
                    {s.id && <Button variant="ghost" onClick={() => go(`/opening/${s.id}`)}>Study it</Button>}</td>
                  <td>{s.games}</td>
                  <td>{s.score}%</td>
                </tr>
              ))}
            </tbody>
          </table>
          <p class="muted small">Score counts a win as 1 and a draw as a half.</p>
        </>
      )}
      <List><MyGamesLinks /></List>
      </>)}
    </Page>
  );
}
