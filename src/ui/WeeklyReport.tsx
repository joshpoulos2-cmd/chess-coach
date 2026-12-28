import { useMemo, useState } from 'preact/hooks';
import { go, store, useStore } from '../app';
import { focus } from '../core/focus';
import { monday, weeklyReport } from '../core/report';
import { buildCourse } from '../core/course';
import { loadedTracks } from '../core/tracks';
import { dayKey, formatTime } from '../core/stats';
import { dueCards } from '../core/srs';
import { Button, Row, Sheet } from './common';
import { Place } from './Place';

export function WeeklyReport() {
  const { data } = useStore();
  const [open, setOpen] = useState(false);
  const week = dayKey(monday());
  const unread = data.profile.reportSeen !== week;
  const report = useMemo(() => (open ? weeklyReport(store.data) : null), [week, open]);

  const read = () => void store.commit((tx) => { tx.profile.reportSeen = week; });
  const leak = open ? focus(data) : null;
  const next = open ? buildCourse(data.profile, loadedTracks()).next : null;
  const due = open ? dueCards(data.cards).length : 0;
  const plan = [
    leak?.button.route ? leak.button.label : null,
    next ? `Next on the ladder: ${next.title}` : null,
    due ? `Clear your ${due} due ${due === 1 ? 'review' : 'reviews'}` : 'Keep up your daily plan',
  ].filter((x, i, all): x is string => !!x && all.indexOf(x) === i);

  return (
    <>
      <Row title="Weekly report" sub={unread ? 'New: last week and a plan for this one' : 'Last week and a plan for this one'}
        lead={<Place name="report" />} onClick={() => setOpen(true)} />
      {report && (
        <Sheet title="Your week" onClose={() => setOpen(false)}>
          <div class="week">
            <p>Last week: {formatTime(report.sec)} trained, {report.solved} {report.solved === 1 ? 'puzzle' : 'puzzles'} solved, {report.games} {report.games === 1 ? 'game' : 'games'}.</p>
            {report.changes.map((c) => (
              <p key={c.label}>{c.label} Elo {c.from} to {c.to} ({c.to > c.from ? '+' : ''}{c.to - c.from}).</p>
            ))}
            {report.bestWin && <p>Best win: against {report.bestWin.game.userColor === 'white' ? report.bestWin.game.black : report.bestWin.game.white}, rated {report.bestWin.elo}.</p>}
            {(leak || report.weak) && <>
              <h3>Biggest leak</h3>
              {leak ? <p>{leak.title} {leak.numbers}</p> : <p>{report.weak}</p>}
            </>}
            <h3>This week</h3>
            <ul>{plan.map((x) => <li key={x}>{x}</li>)}</ul>
          </div>
          <Button variant="primary" block onClick={() => { read(); setOpen(false); }}>Done</Button>
          <Button block onClick={() => { read(); go('/insights'); }}>See insights</Button>
        </Sheet>
      )}
    </>
  );
}
