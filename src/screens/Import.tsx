import { useState } from 'preact/hooks';
import { back, go, store, useStore } from '../app';
import { rememberAccount } from '../core/autoImport';
import { keep } from '../core/owner';
import { noteDeviation } from '../core/record';
import {
  addGames, commonName, fetchChessCom, fetchLichess, MAX_FETCH, MAX_IMPORTED, pgnToGame, readPgnFile, splitPgn,
} from '../core/importGames';
import type { Color, Game } from '../core/types';
import { Backfill } from '../ui/Backfill';
import { Button, List, Loading, Page, Row, Segmented } from '../ui/common';
import { MyGamesLinks } from '../ui/MyGamesLinks';

type Source = 'chesscom' | 'lichess' | 'pgn';
const saved = (k: string) => localStorage.getItem(`user-${k}`) ?? '';
const SHOWN = 30;

function open(game: Game) {
  if (!store.data.games[game.id]) void store.commit((tx) => { tx.game(game); noteDeviation(tx, game); });
  go(`/analysis/${game.id}`);
}

export function Import() {
  const accounts = useStore().data.profile.accounts;
  const [source, setSource] = useState<Source>('chesscom');
  const [user, setUser] = useState(() => saved('chesscom'));
  const [months, setMonths] = useState<1 | 3 | 6 | 12>(3);
  const [pgn, setPgn] = useState('');
  const [name, setName] = useState('');
  const [colour, setColour] = useState<Color>('white');
  const [games, setGames] = useState<Game[]>([]);
  const [shown, setShown] = useState(SHOWN);
  const [busy, setBusy] = useState('');
  const [error, setError] = useState('');
  const [done, setDone] = useState('');
  const many = source === 'pgn' ? splitPgn(pgn).length : 0;

  const reset = () => { setGames([]); setError(''); setDone(''); setShown(SHOWN); };
  const pick = (s: Source) => { setSource(s); setUser(saved(s)); reset(); };
  const paste = (text: string) => { setPgn(text); setName(saved('pgn') || commonName(text)); reset(); };

  const addAll = (list: Game[]) => {
    let r = { added: 0, had: 0, full: 0 };
    void store.commit((tx) => { r = addGames(tx, list); });
    setDone([
      `Added ${r.added} ${r.added === 1 ? 'game' : 'games'}.`,
      r.had ? `${r.had} ${r.had === 1 ? 'was' : 'were'} here already.` : '',
      r.full ? `${r.full} did not fit: the app keeps ${MAX_IMPORTED} imported games.` : '',
    ].filter(Boolean).join(' '));
  };

  const load = async () => {
    reset();
    if (source === 'pgn') {
      try {
        const first = splitPgn(pgn)[0];
        if (!first) throw new Error('Paste a game first.');
        if (many === 1) return open({ ...pgnToGame(first, 'pgn'), userColor: colour, mine: true });
        setBusy(`Reading ${many} games`);
        const list = await readPgnFile(pgn, name, colour);
        if (!list.length) throw new Error('None of those games could be read.');
        if (name.trim()) keep('user-pgn', name.trim());
        setGames(list);
        addAll(list);
        if (list.length < many) setError(`${many - list.length} could not be read and were left out.`);
      } catch (e) { setError((e as Error).message); }
      setBusy('');
      return;
    }
    const who = user.trim();
    if (!who) return setError('Type your username first.');
    setBusy('Fetching games');
    try {
      const found = await (source === 'chesscom'
        ? fetchChessCom(who, months, (n) => setBusy(`Fetching games, ${n} so far`))
        : fetchLichess(who, months));
      setGames(found);
      keep(`user-${source}`, who);
      void store.commit((tx) => rememberAccount(tx.profile, source, who, found));
    } catch (e) { setError((e as Error).message); }
    setBusy('');
  };

  return (
    <Page title="Import games" back={() => back('/play')}>
      <Segmented label="Source" value={source} onChange={pick} options={[['chesscom', 'chess.com'], ['lichess', 'Lichess'], ['pgn', 'PGN']]} />
      {source === 'pgn' ? (
        <>
          <textarea rows={6} placeholder="Paste a PGN here" aria-label="PGN" value={pgn.length > 20_000 ? `${many} games chosen from a file.` : pgn}
            readOnly={pgn.length > 20_000} onInput={(e) => paste(e.currentTarget.value)} />
          <label class="file-pick">Or choose a PGN file
            {/* No accept list: the iPhone file picker knows no type for .pgn and greys such files out. */}
            <input type="file" onChange={(e) => {
              const file = e.currentTarget.files?.[0];
              e.currentTarget.value = '';
              if (file) void file.text().then(paste);
            }} />
          </label>
          {many > 1 && (
            <div class="setting">
              <h3>Your name in these games</h3>
              <input type="text" aria-label="Your name in these games" autocapitalize="off" autocorrect="off" spellcheck={false}
                value={name} onInput={(e) => setName(e.currentTarget.value)} />
              <p class="muted small">Games with this name in them count as yours, in your mistakes and opening tree.</p>
            </div>
          )}
          <div class="setting">
            <h3>{many > 1 ? 'Colour for games without your name' : 'You played'}</h3>
            <Segmented label="Your colour" value={colour} onChange={setColour} options={[['white', 'White'], ['black', 'Black']]} />
          </div>
        </>
      ) : (
        <>
          <input type="text" placeholder="Username" aria-label="Username" autocapitalize="off" autocorrect="off" spellcheck={false}
            value={user} onInput={(e) => setUser(e.currentTarget.value)} onKeyDown={(e) => e.key === 'Enter' && void load()} />
          <div class="setting">
            <h3>How far back</h3>
            <Segmented label="How far back" value={months} onChange={setMonths}
              options={[[1, '1 month'], [3, '3 months'], [6, '6 months'], [12, '12 months']]} />
            <p class="muted small">Up to {MAX_FETCH} games, newest first.</p>
          </div>
        </>
      )}
      <Button variant="primary" block disabled={!!busy} onClick={() => void load()}>
        {source !== 'pgn' ? 'Find games' : many > 1 ? `Add all ${many} games` : 'Review this game'}
      </Button>
      {error && <div class="banner" role="alert"><p>{error}</p></div>}
      {busy && <Loading text={busy} />}
      {games.length > 0 && source !== 'pgn' && !done && (
        <Button block onClick={() => addAll(games)}>{`Add all ${games.length} to my games`}</Button>
      )}
      {done && <>
        <p role="status">{done}</p>
        <Backfill />
        <MyGamesLinks />
      </>}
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
          {games.slice(0, shown).map((g) => (
            <Row key={g.id} title={`${g.white} vs ${g.black}`} onClick={() => open(g)} trail={g.result === '1/2-1/2' ? '½-½' : g.result}
              sub={`${new Date(g.t).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })}, you had ${g.userColor}`} />
          ))}
          {games.length > shown && <Row title="Show more" onClick={() => setShown(shown + SHOWN)} />}
        </List>
      )}
    </Page>
  );
}
