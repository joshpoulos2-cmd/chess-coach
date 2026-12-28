import { useEffect, useState } from 'preact/hooks';
import { store, useStore } from '../app';
import { SOURCE_NAME } from '../core/autoImport';
import { fetchReal, ratedGames, SPEEDS, startFrom } from '../core/realRating';
import type { ImportSource } from '../core/types';
import { Button, List, Loading, Row, Segmented } from '../ui/common';
import { Place } from '../ui/Place';

const STALE = 6 * 3_600_000;
const day = (t: number) => new Date(t).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });

/** Your public chess.com or Lichess ratings, and the way to add the username. */
export function RealRating() {
  const p = useStore().data.profile;
  const real = p.real;
  const account = (['chesscom', 'lichess'] as const).find((s) => p.accounts?.[s]);
  const [source, setSource] = useState<ImportSource>(real?.source ?? account ?? 'chesscom');
  const [name, setName] = useState(real?.name ?? (account ? p.accounts![account]!.name : ''));
  const [editing, setEditing] = useState(false);
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState('');
  const [started, setStarted] = useState(false);

  /** `quiet` is for looking up unasked: a failure then says nothing. */
  const look = async (from: ImportSource, user: string, quiet = false) => {
    if (!navigator.onLine) {
      if (!quiet) setNote('You are offline. Try again when you are connected.');
      return;
    }
    setBusy(true);
    setNote('');
    try {
      const found = await fetchReal(from, user.trim());
      await store.commit((tx) => { tx.profile.real = found; });
      setEditing(false);
      setStarted(false);
    } catch (e) {
      if (!quiet) setNote((e as Error).message);
    }
    setBusy(false);
  };

  // A saved account is looked up without asking again.
  useEffect(() => {
    if (real) { if (Date.now() - real.at > STALE) void look(real.source, real.name, true); }
    else if (account) void look(account, p.accounts![account]!.name, true);
  }, []);

  const remove = () => {
    void store.commit((tx) => { delete tx.profile.real; });
    setName('');
    setEditing(false);
    setNote('');
  };

  return (
    <>
      {real && (
        <section class="panel">
          <h2>{`Your ${SOURCE_NAME[real.source]} rating`}</h2>
          <dl class="ratings">
            {SPEEDS.filter(([s]) => real.ratings[s]).map(([s, label]) => <div key={s}><dt>{label}</dt><dd>{real.ratings[s]}</dd></div>)}
          </dl>
          <p class="muted small">{real.name}, checked {day(real.at)}.</p>
          {ratedGames(p) < 10 && !started && (
            <Button variant="primary" onClick={() => { void store.commit((tx) => startFrom(tx.profile, real.ratings)); setStarted(true); }}>
              Start my Play rating from this
            </Button>
          )}
          {started && <p class="small" role="status">Your Play ratings now start from these numbers and will move as you play.</p>}
          <Button disabled={busy} onClick={() => void look(real.source, real.name)}>Check again</Button>
          <Button variant="ghost" onClick={() => setEditing(!editing)}>Change account</Button>
          <Button variant="ghost" onClick={remove}>Remove</Button>
        </section>
      )}
      {!real && !editing && (
        <List>
          <Row title="Add your chess.com or Lichess username" sub="See your real rating here" lead={<Place name="ratings" />}
            onClick={() => setEditing(true)} />
        </List>
      )}
      {editing && (
        <section class="panel">
          <Segmented label="Site" value={source} onChange={setSource} options={[['chesscom', 'chess.com'], ['lichess', 'Lichess']]} />
          <input type="text" aria-label="Username" placeholder="Username" value={name} autocapitalize="off" autocomplete="off"
            autocorrect="off" spellcheck={false} onInput={(e) => setName(e.currentTarget.value)} />
          <Button variant="primary" disabled={busy || !name.trim()} onClick={() => void look(source, name)}>Show my rating</Button>
          <p class="muted small">Your username is sent only to the site you pick, to read your public ratings.</p>
        </section>
      )}
      {busy && <Loading text="Looking up your rating" />}
      {note && <div class="banner" role="status"><p>{note}</p></div>}
    </>
  );
}
