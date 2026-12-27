// The ladder: one step for every part of the course, with where you are on it.
import { useState } from 'preact/hooks';
import { back, go, useStore } from '../app';
import { buildCourse } from '../core/course';
import { focus } from '../core/focus';
import { bossOf, stepsOf, type Step } from '../core/ladder';
import { Avatar } from '../ui/Avatar';
import { List, Loading, Page, Row } from '../ui/common';
import { Icon } from '../ui/icons';
import { StepSheet } from '../ui/StepSheet';
import { useTracks } from '../ui/useTracks';
import '../styles/ladder.css';

export function RoadmapScreen() {
  const { data } = useStore();
  const tracks = useTracks();
  const [picked, setPicked] = useState<number | null>(null);
  const found = focus(data);
  const course = tracks ? buildCourse(data.profile, tracks) : null;
  const steps = course ? stepsOf(data.profile, course.stops) : [];
  const here = course?.next?.part.n ?? steps.at(-1)?.n;
  const sheet = steps.find((s) => s.n === picked);

  const row = (s: Step) => {
    const done = s.lessons.filter((l) => l.crowns).length;
    const boss = bossOf(data.profile, s.to);
    return (
      <li key={s.n} class={`${s.n === here ? 'here' : ''}${s.gold ? ' gold' : ''}`}>
        <button type="button" aria-current={s.n === here ? 'step' : undefined} onClick={() => setPicked(s.n)}
          aria-label={`Step ${s.n}, ${s.to}: ${s.title}. ${done} of ${s.lessons.length} lessons. Test ${s.state.passed ? 'passed' : 'not passed'}, ${boss ? `boss ${boss.name}` : 'game'} ${s.state.game ? 'won or drawn' : 'still to play'}.${s.n === here ? ' You are here.' : ''}`}>
          <span class="rung">{s.to}</span>
          <span class="what">
            <b>{s.title}</b>
            <small>{done} of {s.lessons.length}{s.n === here ? <>. <span class="here-tag">You are here</span></> : ' lessons'}</small>
          </span>
          <span class="marks" aria-hidden="true">
            <span class={s.state.passed ? 'on' : ''}><Icon name="flag" size={20} /></span>
            <span class={s.state.game ? 'on' : ''}>{boss ? <Avatar id={boss.id} /> : <Icon name="play" size={20} />}</span>
          </span>
        </button>
      </li>
    );
  };

  return (
    <Page title="The ladder" back={() => back('/today')}>
      {found && <List><Row title={found.title} sub="From your games. See the numbers and train it." onClick={() => go('/insights')} /></List>}
      <p class="muted small">Each step has its lessons, a test (the flag) and a game against its boss.</p>
      {course ? <ol class="ladder">{steps.map(row)}</ol> : <Loading />}
      {sheet && <StepSheet step={sheet} onClose={() => setPicked(null)} />}
    </Page>
  );
}
