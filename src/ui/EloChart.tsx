import { useStore } from '../app';
export interface Point { t: number; elo: number }

const day = (t: number) => new Date(t).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' });

export function EloChart({ points: rated }: { points: Point[] }) {
  // Setting your ratings is drawn as a dashed line, so the step is not read as a loss.
  const resets = (useStore().data.profile.resets ?? []).filter((r) => rated[0] && r.t > rated[0].t);
  const points: (Point & { set?: boolean })[] = [...rated, ...resets.map((r) => ({ t: r.t, elo: r.to, set: true }))].sort((a, b) => a.t - b.t);
  if (points.length < 2) return <p class="muted small">Your chart appears after a few rated results.</p>;
  const step = Math.ceil(points.length / 120);
  const pts = points.filter((p, i) => p.set || i % step === 0 || i === points.length - 1);
  const values = pts.map((p) => p.elo);
  const lo = Math.floor((Math.min(...values) - 20) / 50) * 50;
  const hi = Math.ceil((Math.max(...values) + 20) / 50) * 50;
  const x = (i: number) => 36 + (i / (pts.length - 1)) * 298;
  const y = (v: number) => 8 + (1 - (v - lo) / (hi - lo)) * 112;
  const line = pts.map((p, i) => `${x(i).toFixed(1)},${y(p.elo).toFixed(1)}`).join(' ');
  return (
    <>
    <svg class="chart" viewBox="0 0 340 142" role="img" aria-label={`Elo from ${values[0]} to ${values.at(-1)}`}>
      {[hi, (hi + lo) / 2, lo].map((v) => (
        <g key={v}>
          <line x1="36" x2="334" y1={y(v)} y2={y(v)} stroke="var(--line)" />
          <text x="0" y={y(v) + 4}>{Math.round(v)}</text>
        </g>
      ))}
      {pts.map((p, i) => p.set && <line key={p.t} x1={x(i)} x2={x(i)} y1="8" y2="120" stroke="var(--muted)" stroke-dasharray="4 3" />)}
      <polygon points={`36,120 ${line} 334,120`} fill="var(--accent)" opacity="0.12" />
      <polyline points={line} fill="none" stroke="var(--accent)" stroke-width="2.5" stroke-linejoin="round" stroke-linecap="round" />
      <circle cx={x(pts.length - 1)} cy={y(values.at(-1)!)} r="4" fill="var(--accent)" />
      <text x="36" y="138">{day(pts[0]!.t)}</text>
      <text x="334" y="138" text-anchor="end">{day(pts.at(-1)!.t)}</text>
    </svg>
    {pts.some((p) => p.set) && <p class="muted small">Dashed line: you set your ratings there. It is not a loss.</p>}
    </>
  );
}
