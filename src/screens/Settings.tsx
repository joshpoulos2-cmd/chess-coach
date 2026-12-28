import { dropRuns } from '../core/resume';
import { useEffect, useRef, useState } from 'preact/hooks';
import { back, go, store, useStore } from '../app';
import { readBackup, summarise } from '../core/backup';
import { applyExtras, type Extras } from '../core/extras';
import { forget } from '../core/owner';
import { canSpeak } from '../core/speech';
import { setReadAloud } from '../ui/Speak';
import { SOURCE_NAME } from '../core/autoImport';
import { puzzleText } from '../core/rating';
import { BEFORE, dayOf, keepBeforeRestore, LATER, listSnapshots, snapshots } from '../core/snapshots';
import type { Account, AppData, ImportSource, Settings as S } from '../core/types';
import { Button, List, Page, Row, Segmented, Sheet } from '../ui/common';
import { pieceUrl } from '../ui/piece';
import { saveCopy } from '../ui/saveCopy';

const set = <K extends keyof S>(key: K, value: S[K]) => void store.commit((tx) => { tx.profile.settings[key] = value; });

function Toggle({ label, value, onChange }: { label: string; value: boolean; onChange: (v: boolean) => void }) {
  return (
    <div class="setting">
      <h3>{label}</h3>
      <Segmented label={label} value={value ? 'on' : 'off'} onChange={(v) => onChange(v === 'on')} options={[['on', 'On'], ['off', 'Off']]} />
    </div>
  );
}

export function Settings() {
  const profile = useStore().data.profile;
  const s = profile.settings;
  const accounts = Object.entries(profile.accounts ?? {}) as [ImportSource, Account][];
  const remove = (source: ImportSource) => {
    forget(`user-${source}`);
    void store.commit((tx) => {
      delete tx.profile.accounts?.[source];
      if (tx.profile.real?.source === source) delete tx.profile.real;
    });
  };
  return (
    <Page title="Settings" back={() => back('/you')}>
      <List>
        <Row title="Game defaults" sub="Sound, board aids, takebacks, the coach and bot chat" onClick={() => go('/settings/games')} />
      </List>
      <div class="setting">
        <h3>Daily training</h3>
        <Segmented label="Daily training" value={s.minutes} onChange={(v) => set('minutes', v)} options={[[10, '10 min'], [20, '20 min'], [30, '30 min']]} />
      </div>
      <div class="setting">
        <h3>Appearance</h3>
        <Segmented label="Appearance" value={s.theme} onChange={(v) => set('theme', v)} options={[['dark', 'Dark'], ['light', 'Light'], ['system', 'System']]} />
      </div>
      <div class="setting text-size">
        <h3>Text size</h3>
        <Segmented label="Text size" value={s.textSize ?? 'phone'} onChange={(v) => set('textSize', v)} options={[['phone', 'Same as phone'], ['standard', 'Standard'], ['larger', 'Larger'], ['largest', 'Largest']]} />
      </div>
      <div class="setting">
        <h3>Board</h3>
        <div class="swatches">
          {(['wood', 'moss', 'walnut', 'slate', 'sand', 'ocean', 'plum', 'graphite', 'cherry'] as const).map((b) => (
            <button type="button" key={b} data-board={b} class={s.board === b ? 'on' : ''} aria-label={`${b} board`} aria-pressed={s.board === b}
              onClick={() => set('board', b)} />
          ))}
        </div>
      </div>
      <div class="setting">
        <h3>Pieces</h3>
        <div class="sets">
          {([['wood', 'Wood'], ['cburnett', 'Classic']] as const).map(([v, name]) => (
            <button type="button" key={v} class={s.pieces === v ? 'on' : ''} aria-pressed={s.pieces === v} onClick={() => set('pieces', v)}>
              <span class="sets-row">{['wK', 'wN', 'bQ', 'bP'].map((c) => <img key={c} src={pieceUrl(c, v)} alt="" />)}</span>
              {name}
            </button>
          ))}
        </div>
      </div>
      <Toggle label="Coordinates" value={s.coords} onChange={(v) => set('coords', v)} />
      <Toggle label="Celebrations" value={s.celebrate !== false} onChange={(v) => set('celebrate', v)} />
      {canSpeak() && <Toggle label="Read aloud" value={!!s.readAloud} onChange={setReadAloud} />}
      <Toggle label="Quiz questions in lessons" value={!!s.quizzes} onChange={(v) => set('quizzes', v)} />
      <p class="muted small">Multiple-choice questions and a timed round after the moves. With this off you play the moves and read a short note instead.</p>
      {'vibrate' in navigator && <Toggle label="Haptics" value={s.haptics} onChange={(v) => set('haptics', v)} />}
      {accounts.length > 0 && (
        <section class="section">
          <h3>Checked for new games</h3>
          <List>
            {accounts.map(([source, a]) => (
              <Row key={source} title={a.name} sub={`${SOURCE_NAME[source]}, ${a.check ? 'checking' : 'not checking'}`}
                trail={<Button variant="ghost" label={`Remove ${a.name}`} onClick={() => remove(source)}>Remove</Button>} />
            ))}
          </List>
        </section>
      )}
    </Page>
  );
}

export function Backup() {
  const { data } = useStore();
  const [pending, setPending] = useState<{ data: AppData; summary: string; extras: Extras } | null>(null);
  const [message, setMessage] = useState('');
  const input = useRef<HTMLInputElement>(null);
  const [days, setDays] = useState<Awaited<ReturnType<typeof listSnapshots>>>([]);
  useEffect(() => {
    listSnapshots(snapshots()).then(setDays, () => setDays([]));
  }, []);

  const exportFile = async () => {
    setMessage('');
    try {
      if (!(await saveCopy())) return;
      setMessage('File saved. Keep it in Files or iCloud Drive.');
    } catch (e) { setMessage((e as Error).message); }
  };

  const choose = async (file: File | undefined) => {
    setMessage('');
    if (!file) return;
    try { setPending(readBackup(await file.text())); } catch (e) { setMessage((e as Error).message); }
    if (input.current) input.current.value = '';
  };

  const restore = async () => {
    const { data: next, extras } = pending!;
    setPending(null);
    try {
      // A copy left behind must not put its old progress among the copies to go back to.
      await store.check();
      if (store.elsewhere) return;
      // If the wrong file was chosen, what was here can still be brought back from the list below.
      await keepBeforeRestore(snapshots(), store.data).catch(() => {});
      await store.replace(next);
      dropRuns();
      applyExtras(extras);
      listSnapshots(snapshots()).then(setDays, () => {});
      setMessage('Progress restored.');
    } catch (e) { setMessage(`Restore failed. Your current progress is unchanged. ${(e as Error).message}`); }
  };

  const last = data.profile.lastBackup;
  return (
    <Page title="Backup" back={() => back('/you')}>
      <p>Your progress saves itself on this phone.</p>
      <section class="panel">
        <h2>A copy outside the phone</h2>
        <p class="muted small">Only needed for a new phone, or if you delete the app.</p>
        <p class="muted small">{summarise(data, Date.now())}{last ? `. Last file saved ${new Date(last).toLocaleDateString('en-GB', { day: 'numeric', month: 'long' })}.` : ''}</p>
        <Button variant="primary" icon="share" onClick={() => void exportFile()}>Save a file</Button>
        <Button icon="import" onClick={() => input.current?.click()}>Restore from a file</Button>
        <p class="muted small">A game with a friend that is under way is not in the file and stays on this phone. Finished games are in it.</p>
        <input ref={input} type="file" accept="application/json,.json" hidden onChange={(e) => void choose(e.currentTarget.files?.[0])} />
      </section>
      {message && <div class="banner" role="status"><p>{message}</p></div>}
      {days.length > 0 && (
        <section class="section">
          <h3>Undo to an earlier day</h3>
          <List>
            {days.map((d) => (
              <Row key={d.day} title={new Date(`${dayOf(d.day)}T12:00`).toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' })
                + (d.day.endsWith(BEFORE) ? ', before you restored' : d.day.endsWith(LATER) ? ', when you left' : '')}
                sub={`Puzzle Elo ${puzzleText(d.data.profile)}, ${d.data.log.length} ${d.data.log.length === 1 ? 'result' : 'results'}`}
                onClick={() => setPending(d)} />
            ))}
          </List>
          <p class="muted small">The app makes these copies itself and keeps the last five days of them, on this phone.</p>
        </section>
      )}
      <Button variant="ghost" onClick={() => go('/you')}>Done</Button>
      {pending && (
        <Sheet title="Replace your progress?" onClose={() => setPending(null)}>
          <p>Backup: <b>{pending.summary}</b></p>
          <p class="muted">This device has {summarise(data, Date.now())}. It will be replaced.</p>
          <Button variant="danger" onClick={() => void restore()}>Replace with backup</Button>
          <Button onClick={() => setPending(null)}>Keep current progress</Button>
        </Sheet>
      )}
    </Page>
  );
}
