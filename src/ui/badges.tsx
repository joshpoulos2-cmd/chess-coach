import { CLASS_NAME } from '../core/classify';
import type { MoveClass } from '../core/types';

/** Our own marks, told apart by shape as well as colour. 24 by 24 units. */
const COLOR: Record<MoveClass, string> = {
  brilliant: '#0f9d9a', great: '#3d6fd6', best: '#4c9a2a', excellent: '#62a84a', good: '#6f8f86', book: '#97785a',
  inaccuracy: '#c7a21b', mistake: '#d9772b', miss: '#8a5cc2', blunder: '#c93a30',
};
const SHAPE: Record<MoveClass, string> = {
  brilliant: 'M12 4l2.2 5.8L20 12l-5.800 2.200L12 20l-2.200-5.800L4 12l5.800-2.200z', // four point spark
  great: 'M6 13l6-6 6 6M6 18l6-6 6 6', // two chevrons up
  best: 'M5 17V8l4 3.500L12 6l3 5.500L19 8v9z', // crown
  excellent: 'M6 15l6-6 6 6', // chevron up
  good: 'M7 12h10', // level bar
  book: 'M8 5h8v14l-4-3-4 3z', // bookmark
  inaccuracy: 'M5 13c2.300-4 4.700-4 7 0s4.700 4 7 0', // wave
  mistake: 'M6 9l6 6 6-6', // chevron down
  miss: 'M12 5a7 7 0 1 0 7 7M12 12l6-6', // open target
  blunder: 'M6 6l6 6 6-6M6 12l6 6 6-6', // two chevrons down
};
const FILLED: MoveClass[] = ['brilliant', 'best', 'book'];

export function ClassGlyph({ cls }: { cls: MoveClass }) {
  const solid = FILLED.includes(cls);
  return (
    <>
      <circle cx="12" cy="12" r="11" fill={COLOR[cls]} stroke="#fff" stroke-width="1.6" />
      <path d={SHAPE[cls]} fill={solid ? '#fff' : 'none'} stroke="#fff" stroke-width={solid ? 1 : 2.4} stroke-linecap="round" stroke-linejoin="round" />
    </>
  );
}

export function ClassIcon({ cls, size = 18 }: { cls: MoveClass; size?: number }) {
  return (
    <svg class="class-icon" width={size} height={size} viewBox="0 0 24 24" role="img" aria-label={CLASS_NAME[cls]}>
      <ClassGlyph cls={cls} />
    </svg>
  );
}
