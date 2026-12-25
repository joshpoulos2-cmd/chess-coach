// Milestones reached and the next one on each count.
import { back, useStore } from '../app';
import { milestones } from '../core/milestones';
import { CONTENT } from '../core/roadmap';
import { List, Page } from '../ui/common';
import { Icon } from '../ui/icons';
import '../styles/insights.css';

export function Milestones() {
  const { data } = useStore();
  return (
    <Page title="Milestones" back={() => back('/more')}>
      <List>
        {milestones(data, CONTENT).map((m) => (
          <div class="row milestone" key={m.id}>
            <span class="row-lead">{m.done && <Icon name="check" size={18} />}</span>
            <span class="row-main">
              <span class="row-title">{m.done ?? `Next: ${m.next}`}</span>
              {m.done && m.next && <span class="row-sub">Next: {m.next}</span>}
            </span>
          </div>
        ))}
      </List>
    </Page>
  );
}
