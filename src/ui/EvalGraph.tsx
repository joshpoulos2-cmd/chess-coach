import { winPercent } from '../core/review';
import type { Evaluation } from '../core/types';

export function EvalGraph({ evals, at, onPick }: { evals: Evaluation[]; at: number; onPick: (i: number) => void }) {
  const n = Math.max(1, evals.length - 1);
  const pts = evals.map((e, i) => `${(i / n) * 300},${46 - (winPercent(e.cp) / 100) * 46}`).join(' ');
  return (
    <svg class="graph" viewBox="0 0 300 46" preserveAspectRatio="none" role="img" aria-label="Evaluation through the game"
      onClick={(e) => {
        const r = e.currentTarget.getBoundingClientRect();
        onPick(Math.round(((e.clientX - r.left) / r.width) * n));
      }}>
      <polygon points={`0,46 ${pts} 300,46`} fill="var(--text)" opacity="0.22" />
      <polyline points={pts} fill="none" stroke="var(--text)" stroke-width="1.5" vector-effect="non-scaling-stroke" />
      <line x1="0" x2="300" y1="23" y2="23" stroke="var(--muted)" opacity="0.5" vector-effect="non-scaling-stroke" />
      <line x1={(at / n) * 300} x2={(at / n) * 300} y1="0" y2="46" stroke="var(--accent)" stroke-width="2" vector-effect="non-scaling-stroke" />
    </svg>
  );
}
