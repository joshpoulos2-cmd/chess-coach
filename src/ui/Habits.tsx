import { useState } from 'preact/hooks';
import { go, store, useStore } from '../app';
import { reminderIcs, validTime } from '../core/reminder';
import { activeDay, dayKey, streakRun } from '../core/stats';
import type { Profile } from '../core/types';
import { Button, Row, Sheet } from './common';
import { Place } from './Place';
import '../styles/habits.css';

/** Says so when a rest day is keeping the streak going. */
/** Whether yesterday was a rest day of a streak still going, which Home says. */
export function restedYesterday(days: Profile['days'], now = Date.now()) {
  const run = streakRun(days, now);
  const y = new Date(now);
  y.setHours(12, 0, 0, 0);
  y.setDate(y.getDate() - 1);
  return !!run.days && run.rest.has(dayKey(y.getTime()));
}

export function RestNote() {
  const { days } = useStore().data.profile;
  const now = Date.now();
  if (!restedYesterday(days, now)) return null;
  return (
    <p class="rest-note">
      Yesterday was a rest day. {activeDay(days[dayKey(now)]) ? 'Your streak carried on.' : 'Train today to keep your streak.'}
    </p>
  );
}

function save(ics: string) {
  const url = URL.createObjectURL(new File([ics], 'chess-practice.ics', { type: 'text/calendar' }));
  const a = Object.assign(document.createElement('a'), { href: url, download: 'chess-practice.ics' });
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 60_000);
}

function ReminderSheet({ onClose }: { onClose: () => void }) {
  const [time, setTime] = useState(store.data.profile.reminder ?? '18:00');
  const [made, setMade] = useState(false);
  const make = () => {
    save(reminderIcs(time));
    setMade(true);
    void store.commit((tx) => { tx.profile.reminder = time; });
  };
  return (
    <Sheet title="Daily reminder" onClose={onClose}>
      <p>This app has no server, so it cannot send you alerts. It can make a calendar file instead. Your calendar then reminds you every day.</p>
      <label class="time-field">Time
        <input type="time" value={time} onInput={(e) => { setTime(e.currentTarget.value); setMade(false); }} />
      </label>
      {made && <p class="muted small">File made. Open it and add the event to your calendar. To stop the reminders, delete the Chess practice event there. If you change the time, delete the old event first.</p>}
      <Button variant="primary" block disabled={!validTime(time)} onClick={make}>Make calendar file</Button>
      <Button block onClick={onClose}>Close</Button>
    </Sheet>
  );
}

export function HabitRows() {
  const { profile: p, cards } = useStore().data;
  const [open, setOpen] = useState(false);
  const n = Object.keys(cards).length;
  return (
    <>
      <Row title="My cards" sub="Everything in spaced review" lead={<Place name="cards" />} trail={String(n)} onClick={() => go('/cards')} />
      <Row title="Daily puzzles" sub="Today and past days" lead={<Place name="daily" />} onClick={() => go('/puzzles/daily/calendar')} />
      <Row title="Daily reminder" sub={p.reminder ? `Last made for ${p.reminder}` : 'A repeating event for your calendar'} lead={<Place name="reminder" />} onClick={() => setOpen(true)} />
      {open && <ReminderSheet onClose={() => setOpen(false)} />}
    </>
  );
}
