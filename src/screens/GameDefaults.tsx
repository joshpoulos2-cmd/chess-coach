/** What a game starts with: sound and moves, the board aids of each kind of game, and what bots say. */
import type { ComponentChildren } from 'preact';
import { back, store, useStore } from '../app';
import { coachAidsOf, setBotAids, setTakebacks, takebacksOf, type GameKind } from '../core/aids';
import { TALK } from '../core/coach';
import { play, unlockAudio } from '../core/sound';
import type { Aids, Settings } from '../core/types';
import { anyAid } from '../ui/AidsSheet';
import { Page, Segmented } from '../ui/common';
import { AID_LABELS, AID_ORDER, Switch } from '../ui/GameOptions';

const set = (change: (s: Settings) => void) => void store.commit((tx) => change(tx.profile.settings));

function Group({ title, children, note }: { title: string; children: ComponentChildren; note?: ComponentChildren }) {
  return (
    <section class="section">
      <h3>{title}</h3>
      <div class="opt-group">{children}</div>
      {note}
    </section>
  );
}

const aidRows = (aids: Aids, save: (next: Aids) => void) => AID_ORDER.map((k) => (
  <Switch key={k} label={AID_LABELS[k]} on={aids[k]} onChange={(v) => save({ ...aids, [k]: v })} />
));

export function GameDefaults() {
  const s = useStore().data.profile.settings;
  const takebacks = (kind: GameKind) => (
    <Switch label="Takebacks" on={takebacksOf(s)[kind]} onChange={(v) => set((x) => setTakebacks(x, kind, v))} />
  );
  const hidden = (s.botMode === 'rated' || s.botMode === 'help') && anyAid(s.aids);
  return (
    <Page title="Game defaults" back={() => back('/settings')}>
      <Group title="Every game" note={<p class="muted small">Confirming and promoting are for games only. Puzzles and lessons always ask which piece.</p>}>
        <Switch label="Sound" on={s.sound} onChange={(v) => { set((x) => { x.sound = v; }); if (v) { unlockAudio(); setTimeout(() => play('success'), 50); } }} />
        <Switch label="Confirm each move" on={!!s.confirmMove} onChange={(v) => set((x) => { x.confirmMove = v; })} />
        <Switch label="Always promote to a queen" on={!!s.autoQueen} onChange={(v) => set((x) => { x.autoQueen = v; })} />
      </Group>
      <Group title="Against bots" note={<>
        <p class="muted small">With a board aid on, a bot game is unrated and your Elo stays as it is. Rated games always hide them.</p>
        <p class="muted small">Taking a move back makes a rated game unrated.</p>
        {hidden && <p class="muted small">{s.botMode === 'help' ? 'With help' : 'Rated'} is chosen on the Bots page, so these are off for now. Change one to use them.</p>}
      </>}>
        {takebacks('bots')}
        {aidRows(s.aids, (next) => set((x) => setBotAids(x, next)))}
      </Group>
      <Group title="With the coach" note={<>
        <p class="muted small">How often the coach speaks</p>
        <Segmented label="How often the coach speaks" value={s.coachTalk ?? 'key'} options={TALK} onChange={(v) => set((x) => { x.coachTalk = v; })} />
      </>}>
        {takebacks('coach')}
        {aidRows(coachAidsOf(s), (next) => set((x) => { x.coachAids = next; }))}
      </Group>
      <Group title="With a friend" note={<p class="muted small">For a game on one phone. Online, this is what a new game starts with, and both of you see it before it begins.</p>}>
        {takebacks('friends')}
      </Group>
      <Group title="Reviews and analysis">
        {aidRows(s.studyAids, (next) => set((x) => { x.studyAids = next; }))}
      </Group>
      <Group title="Bot chat">
        <Switch label="Bot chat" on={s.botChat !== false} onChange={(v) => set((x) => { x.botChat = v; })} />
        <Switch label="Facts" on={s.facts !== false} onChange={(v) => set((x) => { x.facts = v; })} />
        <Switch label="Conspiracy theories" on={s.theories !== false} onChange={(v) => set((x) => { x.theories = v; })} />
        <Switch label="Bots that swear" on={s.swear !== false} onChange={(v) => set((x) => { x.swear = v; })} />
      </Group>
    </Page>
  );
}
