import { useState } from 'preact/hooks';
import { back, go, useStore } from '../app';
import { roadmap, type Stage } from '../core/roadmap';
import { List, Page, Progress, Row } from '../ui/common';
import { Icon } from '../ui/icons';

const percent = (s: Stage) => `${Math.floor(s.progress * 100)}%`;
const statusText = (s: Stage) =>
  s.status === 'done' ? 'Done'
    : s.status === 'skipped' ? 'Skipped by placement, open any time'
      : s.status === 'current' ? `You are here, ${percent(s)} done` : `${percent(s)} done`;

export function RoadmapScreen() {
  const map = roadmap(useStore().data);
  const [open, setOpen] = useState(map.current.n);
  return (
    <Page title="Roadmap" back={() => back('/today')}>
      <ol class="path">
        {map.stages.map((s) => (
          <li key={s.n} class={`stage ${s.status}`}>
            <button type="button" class="stage-head" aria-expanded={open === s.n} onClick={() => setOpen(open === s.n ? 0 : s.n)}>
              <i>{s.status === 'done' ? <Icon name="check" size={16} /> : s.n}</i>
              <b>{s.name}</b>
              <span>{statusText(s)}</span>
            </button>
            {open === s.n && (
              <>
                <p>{s.blurb}</p>
                <List>
                  {s.goals.map((g) => (
                    <div class="goal" key={g.kind}>
                      <Row title={g.title} onClick={() => go(g.route)}
                        sub={<>{g.detail}<Progress value={g.progress} /></>}
                        trail={g.done ? <Icon name="check" size={18} /> : null} />
                    </div>
                  ))}
                </List>
              </>
            )}
          </li>
        ))}
      </ol>
    </Page>
  );
}
