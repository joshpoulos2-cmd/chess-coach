import { useState } from 'preact/hooks';
import { go, leave, useStore } from '../app';
import { listsPuzzles } from '../core/trail';
import { addMonths, DAILY_START, monthCells } from '../core/dailyPuzzle';
import { dayKey } from '../core/stats';
import { Button, Page } from '../ui/common';
import { Icon } from '../ui/icons';
import '../styles/habits.css';

/** Kept while the app is open, so that coming back from a puzzle shows the same month. */
let shown = '';

export function DailyCalendar() {
  const records = useStore().data.profile.dailies ?? {};
  const today = dayKey();
  const days = [DAILY_START, today, ...Object.keys(records)].sort();
  const first = days[0]!.slice(0, 7);
  const last = days[days.length - 1]!.slice(0, 7);
  const [picked, setPicked] = useState(() => shown || today.slice(0, 7));
  const month = picked < first ? first : picked > last ? last : picked;
  const move = (n: number) => { shown = addMonths(month, n); setPicked(shown); };
  const cells = monthCells(month, today, records);
  const solved = Object.values(records).filter((r) => r.solved).length;
  const name = new Date(`${month}-01T12:00:00`).toLocaleDateString('en-GB', { month: 'long', year: 'numeric' });

  return (
    <Page title="Daily puzzles" back={() => leave(listsPuzzles, '/puzzles')}>
      <div class="month-head">
        <Button variant="ghost" icon="back" label="Month before" disabled={month <= first} onClick={() => move(-1)} />
        <h2>{name}</h2>
        <Button variant="ghost" icon="next" label="Month after" disabled={month >= last} onClick={() => move(1)} />
      </div>
      <div class="month">
        {['Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa', 'Su'].map((d) => <b key={d}>{d}</b>)}
        {cells.map((c, i) => c === null ? <span key={i} /> : (
          <button type="button" key={c.date} disabled={!c.open} data-date={c.date}
            class={`${c.record?.solved ? 'solved' : c.record ? 'tried' : ''}${c.date === today ? ' today' : ''}`}
            aria-label={`${c.day} ${name}${c.record?.solved ? ', solved' : c.record ? ', tried' : ''}`}
            onClick={() => go(c.date === today ? '/puzzles/daily' : `/puzzles/daily/${c.date}`)}>
            <span>{c.day}</span>
            {c.record?.solved ? <Icon name="check" size={16} /> : c.record ? <i /> : null}
          </button>
        ))}
      </div>
      <p class="muted small">
        {solved} solved. A tick marks a solved day and a dot one you have tried. The puzzles start on 24 December 2026, get
        harder from Monday to Sunday, and do not change your Elo.
      </p>
      <Button variant="primary" block onClick={() => go('/puzzles/daily')}>Today's puzzle</Button>
    </Page>
  );
}
