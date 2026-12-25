import { useState } from 'preact/hooks';
import { back, go, store, useStore } from '../app';
import { rememberAccount } from '../core/autoImport';
import { noteDeviation } from '../core/record';
import { fetchChessCom, fetchLichess, pgnToGame, splitPgn } from '../core/importGames';
import type { Color, Game } from '../core/types';
import { Button, List, Loading, Page, Row, Segmented } from '../ui/common';

type Source = 'chesscom' | 'lichess' | 'pgn';
const saved = (k: string) => localStorage.getItem(`user-${k}`) ?? '';

function open(game: Game) {
  if (!store.data.games[game.id]) void store.commit((tx) => { tx.game(game); noteDeviation(tx, game); });
  go(`/analysis/${game.id}`);
}

export function Import() {
  const accounts = useStore().data.profile.accounts;
  const [source, setSource] = useState<Source>('chesscom');
  const [user, setUser] = useState(() => saved('chesscom'));
  const [pgn, setPgn] = useState('');
  const [colour, setColour] = useState<Color>('white');
  const [games, setGames] = useState<Game[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const pick = (s: Source) => { setSource(s); setUser(saved(s)); setGames([]); setError(''); };

  const load = async () => {
    setError('');
    setGames([]);
    if (source === 'pgn') {
      try {
        const first = splitPgn(pgn)[0];
        if (!first) throw new Error('Paste a game first.');
        open({ ...pgnToGame(first, 'pgn'), userColor: colour });
      } catch (e) { setError((e as Error).message); }
      return;
    }
    const name = user.trim();
    if (!name) return setError('Type your username first.');
    setBusy(true);
    try {
      const found = await (source === 'chesscom' ? fetchChessCom(name) : fetchLichess(name));
      setGames(found);
      localStorage.setItem(`user-${source}`, name);
      void store.commit((tx) => rememberAccount(tx.profile, source, name, found));
    } catch (e) { setError((e as Error).message); }
    setBusy(false);
  };

  return (
    <Page title="Import games" back={() => back('/play')}>
      <Segmented label="Source" value={source} onChange={pick} options={[['chesscom', 'chess.com'], ['lichess', 'Lichess'], ['pgn', 'PGN']]} />
      {source === 'pgn' ? (
        <>
          <textarea rows={8} placeholder="Paste a PGN here" aria-label="PGN" value={pgn} onInput={(e) => setPgn(e.currentTarget.value)} />
          <div class="setting">
            <h3>You played</h3>
            <Segmented label="Your colour" value={colour} onChange={setColour} options={[['white', 'White'], ['black', 'Black']]} />
          </div>
        </>
      ) : (
        <input type="text" placeholder="Username" aria-label="Username" autocapitalize="off" autocorrect="off" spellcheck={false}
          value={user} onInput={(e) => setUser(e.currentTarget.value)} onKeyDown={(e) => e.key === 'Enter' && void load()} />
      )}
      <Button variant="primary" block disabled={busy} onClick={() => void load()}>{source === 'pgn' ? 'Review this game' : 'Find games'}</Button>
      {error && <div class="banner" role="alert"><p>{error}</p></div>}
      {busy && <Loading text="Fetching games" />}
      {games.length > 0 && source !== 'pgn' && accounts?.[source] && (
        <div class="setting">
          <h3>Keep checking this account</h3>
          <Segmented label="Keep checking this account" value={accounts[source]!.check ? 'on' : 'off'}
            options={[['on', 'On'], ['off', 'Off']]}
            onChange={(v) => void store.commit((tx) => { const a = tx.profile.accounts?.[source]; if (a) a.check = v === 'on'; })} />
          <p class="muted small">New games show up on Today when you open the app online, at most every 6 hours.</p>
        </div>
      )}
      {games.length > 0 && (
        <List>
          {games.map((g) => (
            <Row key={g.id} title={`${g.white} vs ${g.black}`} onClick={() => open(g)} trail={g.result === '1/2-1/2' ? '½-½' : g.result}
              sub={`${new Date(g.t).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })}, you had ${g.userColor}`} />
          ))}
        </List>
      )}
    </Page>
  );
}
