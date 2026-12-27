import endgames from '#endgames';
import { useState } from 'preact/hooks';
import { go, useStore } from '../app';
import { roadmap } from '../core/roadmap';
import { Row } from '../ui/common';
import { pausedAt } from '../core/paused';
import { Icon } from '../ui/icons';
import { Level, LEVELS } from '../ui/level';
import { goalText } from './Endgame';

const GROUPS: [string, string][] = [
  ['mates', 'Basic mates'], ['pawns', 'Pawns'], ['rooks', 'Rooks'], ['minor', 'Bishops and knights'],
  ['queens', 'Queens'], ['practical', 'Practical'],
];
let kept = 'all';

export function Endgames() {
  const { data } = useStore();
  const p = data.profile;
  const current = roadmap(data).current.n;
  const [group, setGroup] = useState(kept);
  const shown = group === 'all' ? endgames : endgames.filter((e) => e.group === group);
  return (
    <>
      <select class="style-filter" aria-label="Type of endgame" value={group} onChange={(e) => setGroup((kept = e.currentTarget.value))}>
        <option value="all">All {endgames.length} endgames</option>
        {GROUPS.map(([id, name]) => <option key={id} value={id}>{name}</option>)}
      </select>
      {LEVELS.map((level) => {
        const list = shown.filter((e) => e.level === level);
        if (!list.length) return null;
        return (
          <Level key={`${group}${level}`} kind={`endgame-${group}-`} level={level}
            current={list.length === shown.length ? level : current}
            summary={`${list.filter((e) => p.endgames[e.id]?.passed).length} of ${list.length} passed`}>
            {list.map((e) => {
              const st = p.endgames[e.id];
              return (
                <Row key={e.id} title={e.title}
                  sub={pausedAt(p, `end:${e.id}`) ? `Continue, ${pausedAt(p, `end:${e.id}`)!.moves.length} moves played` : st?.passed ? `Passed, best ${st.best} ${st.best === 1 ? 'move' : 'moves'}` : goalText(e)}
                  lead={<Icon name={st?.passed ? 'check' : 'target'} />}
                  onClick={() => go(`/endgame/${e.id}`)} />
              );
            })}
          </Level>
        );
      })}
    </>
  );
}
