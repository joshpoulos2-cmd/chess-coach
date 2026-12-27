import endgames from '#endgames';
import lessons, { courses, type Lesson } from '#lessons';
import patterns from '#patterns';
import { back, go, useStore } from '../app';
import { doneCount, inProgress, nextInCourse } from '../core/courses';
import { nextLesson } from '../core/daily';
import { patternQueue } from '../core/patterns';
import { nextAt, roadmap } from '../core/roadmap';
import { Button, List, Page, Progress, Row } from '../ui/common';
import { Icon } from '../ui/icons';
import { LEVEL_NAME, LEVELS, levelBadge } from '../ui/level';

/** The same words as a unit left part way. */
const stepLine = (l: Lesson, step: number | undefined) =>
  step ? `Continue, ${step} of ${l.steps.length} done` : `${l.mins} min`;
const reached = (st: { step: number; done: boolean; again?: number } | undefined) => (st?.done ? st.again : st?.step);
const courseName = (l: Lesson) => courses.find((c) => c.id === l.course)?.name ?? '';

/** Learn > Lessons: what to carry on with, what suits you, then the courses. */
export function LessonsHome() {
  const { data } = useStore();
  const p = data.profile;
  const stage = roadmap(data).current.n;
  const going = inProgress(p, lessons).slice(0, 2);
  const next = nextLesson(p, stage);
  const suggest = next && !going.includes(next) ? next : null;
  const endgame = nextAt(endgames.filter((e) => !p.endgames[e.id]?.passed), stage);
  const mates = patternQueue(data, stage, patterns.length);
  const lessonRow = (l: Lesson) => (
    <Row key={l.id} title={l.title} sub={`${courseName(l)}. ${stepLine(l, reached(p.lessons[l.id]))}`}
      lead={<Icon name="learn" />} onClick={() => go(`/lesson/${l.id}`)} />
  );
  return (
    <>
      {going.length > 0 && (
        <section class="section">
          <h3>Continue</h3>
          <List>{going.map(lessonRow)}</List>
        </section>
      )}
      <section class="section">
        <h3>Recommended for you</h3>
        <p class="muted small">Picked for Stage {stage} of your roadmap, {LEVEL_NAME[stage]}.</p>
        <List>
          {suggest && lessonRow(suggest)}
          {endgame && <Row title={endgame.title} sub="Endgame to play out" lead={<Icon name="target" />} onClick={() => go(`/endgame/${endgame.id}`)} />}
          {mates.length > 0 && <Row title="Checkmate patterns" sub="A short set from memory" lead={<Icon name="puzzle" />} onClick={() => go('/patterns/train')} />}
        </List>
      </section>
      <section class="section">
        <h3>Courses</h3>
        <List>
          {courses.map((c) => {
            const list = lessons.filter((l) => l.course === c.id);
            if (!list.length) return null;
            const done = doneCount(p, list);
            return (
              <Row key={c.id} title={c.name} onClick={() => go(`/course/${c.id}`)}
                sub={<span class="course-sub">{done} of {list.length} done<Progress value={done / list.length} /></span>} />
            );
          })}
        </List>
      </section>
      <section class="section">
        <h3>Look up</h3>
        <List>
          <Row title="Checkmate patterns" sub="Every named mate, with a diagram" lead={<Icon name="puzzle" />} onClick={() => go('/patterns')} />
          <Row title="Glossary" sub="What chess words mean" lead={<Icon name="info" />} onClick={() => go('/glossary')} />
          <Row title="Search everything" sub="Lessons, openings, endgames, games and more" lead={<Icon name="search" />} onClick={() => go('/search')} />
        </List>
      </section>
    </>
  );
}

export function Course({ id }: { id: string }) {
  const { data } = useStore();
  const p = data.profile;
  const course = courses.find((c) => c.id === id);
  if (!course) { go('/learn/lessons', true); return null; }
  const list = lessons.filter((l) => l.course === id);
  const next = nextInCourse(p, list, roadmap(data).current.n);
  const done = doneCount(p, list);
  return (
    <Page title={course.name} back={() => back('/learn/lessons')}>
      <p class="muted">{course.blurb}</p>
      <Progress value={list.length ? done / list.length : 0} />
      <p class="muted small">{done} of {list.length} done. Core lessons count towards your roadmap; the others are extra.</p>
      {next && <Button variant="primary" onClick={() => go(`/lesson/${next.id}`)}>{done || p.lessons[next.id]?.step ? 'Continue' : 'Start'}: {next.title}</Button>}
      {LEVELS.map((level) => {
        const at = list.filter((l) => l.level === level);
        if (!at.length) return null;
        return (
          <section class="section" key={level}>
            <h3>{level}. {LEVEL_NAME[level]}, {levelBadge(level).toLowerCase()}</h3>
            <List>
              {at.map((l) => {
                const st = p.lessons[l.id];
                return (
                  <Row key={l.id} title={l.title} sub={st?.done ? (st.again ? `Completed. ${stepLine(l, st.again)}` : 'Completed') : stepLine(l, st?.step)}
                    lead={<Icon name={st?.done ? 'check' : 'learn'} />}
                    trail={next?.id === l.id ? <span class="chip good">Next</span> : l.extra ? null : <span class="chip">Core</span>}
                    onClick={() => go(`/lesson/${l.id}`)} />
                );
              })}
            </List>
          </section>
        );
      })}
    </Page>
  );
}
