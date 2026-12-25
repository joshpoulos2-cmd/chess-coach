import { useRef, useState } from 'preact/hooks';
import { back, go, store, useStore } from '../app';
import { makeBackup, readBackup, shareBackup, summarise } from '../core/backup';
import { play, unlockAudio } from '../core/sound';
import type { AppData, Settings as S } from '../core/types';
import { Button, Page, Segmented, Sheet } from '../ui/common';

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
  const s = useStore().data.profile.settings;
  return (
    <Page title="Settings" back={() => back('/you')}>
      <div class="setting">
        <h3>Daily training</h3>
        <Segmented label="Daily training" value={s.minutes} onChange={(v) => set('minutes', v)} options={[[10, '10 min'], [20, '20 min'], [30, '30 min']]} />
      </div>
      <div class="setting">
        <h3>Appearance</h3>
        <Segmented label="Appearance" value={s.theme} onChange={(v) => set('theme', v)} options={[['dark', 'Dark'], ['light', 'Light'], ['system', 'System']]} />
      </div>
      <div class="setting">
        <h3>Board</h3>
        <div class="swatches">
          {(['moss', 'walnut', 'slate', 'sand'] as const).map((b) => (
            <button type="button" key={b} data-board={b} class={s.board === b ? 'on' : ''} aria-label={`${b} board`} aria-pressed={s.board === b}
              onClick={() => set('board', b)} />
          ))}
        </div>
      </div>
      <Toggle label="Coordinates" value={s.coords} onChange={(v) => set('coords', v)} />
      <Toggle label="Sound" value={s.sound} onChange={(v) => { set('sound', v); if (v) { unlockAudio(); setTimeout(() => play('success'), 50); } }} />
      {'vibrate' in navigator && <Toggle label="Haptics" value={s.haptics} onChange={(v) => set('haptics', v)} />}
    </Page>
  );
}

export function Backup() {
  const { data } = useStore();
  const [pending, setPending] = useState<{ data: AppData; summary: string } | null>(null);
  const [message, setMessage] = useState('');
  const input = useRef<HTMLInputElement>(null);

  const exportFile = async () => {
    setMessage('');
    try {
      if (!(await shareBackup(makeBackup(store.data)))) return;
      await store.commit((tx) => { tx.profile.lastBackup = Date.now(); });
      setMessage('Backup saved. Keep the file in Files or iCloud Drive.');
    } catch (e) { setMessage((e as Error).message); }
  };

  const choose = async (file: File | undefined) => {
    setMessage('');
    if (!file) return;
    try { setPending(readBackup(await file.text())); } catch (e) { setMessage((e as Error).message); }
    if (input.current) input.current.value = '';
  };

  const restore = async () => {
    const next = pending!.data;
    setPending(null);
    try {
      await store.replace(next);
      setMessage('Progress restored.');
    } catch (e) { setMessage(`Restore failed. Your current progress is unchanged. ${(e as Error).message}`); }
  };

  const last = data.profile.lastBackup;
  return (
    <Page title="Backup" back={() => back('/you')}>
      <p class="muted">Your progress is stored only on this device. A backup file protects it if the app is deleted.</p>
      <section class="panel">
        <b>{summarise(data, Date.now())}</b>
        <p class="muted small">{last ? `Last backup ${new Date(last).toLocaleDateString('en-GB', { day: 'numeric', month: 'long' })}.` : 'No backup yet.'}</p>
        <Button variant="primary" icon="share" onClick={() => void exportFile()}>Export backup</Button>
        <Button icon="import" onClick={() => input.current?.click()}>Restore from a file</Button>
        <input ref={input} type="file" accept="application/json,.json" hidden onChange={(e) => void choose(e.currentTarget.files?.[0])} />
      </section>
      {message && <div class="banner" role="status"><p>{message}</p></div>}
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
