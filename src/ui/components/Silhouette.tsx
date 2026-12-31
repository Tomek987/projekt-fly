import type { MeasureKey } from '../../domain/types';

/** Körper-Silhouette mit den 6 nummerierten Messpunkten (Ansicht von vorne). */
const POINTS: { key: MeasureKey; n: number; y: number; x1: number; x2: number; side: 'l' | 'r' }[] = [
  { key: 'chest', n: 1, y: 88, x1: 60, x2: 140, side: 'r' },
  { key: 'arm', n: 2, y: 100, x1: 38, x2: 58, side: 'l' },
  { key: 'waist', n: 3, y: 122, x1: 66, x2: 134, side: 'r' },
  { key: 'belly', n: 4, y: 140, x1: 66, x2: 134, side: 'r' },
  { key: 'hip', n: 5, y: 163, x1: 62, x2: 138, side: 'r' },
  { key: 'thigh', n: 6, y: 200, x1: 68, x2: 99, side: 'l' },
];

export function Silhouette({ active, done, onPick, size = 190 }: { active?: MeasureKey; done?: Partial<Record<MeasureKey, boolean>>; onPick?: (k: MeasureKey) => void; size?: number }) {
  const limb = (d: string, w: number) => (
    <>
      <path d={d} className="sil-outline" strokeWidth={w + 3} />
      <path d={d} className="sil-fill" strokeWidth={w} />
    </>
  );
  return (
    <svg viewBox="0 0 200 300" width={size} height={size * 1.5} className="silhouette" role="img" aria-label="Körper mit Messpunkten 1 bis 6">
      {limb('M62,66 Q50,80 47,105 L43,155', 15)}
      {limb('M138,66 Q150,80 153,105 L157,155', 15)}
      {limb('M84,170 L83,230 L82,285', 26)}
      {limb('M116,170 L117,230 L118,285', 26)}
      <path className="sil-body" d="M80,55 L120,55 Q140,58 142,72 L139,108 Q131,122 131,130 Q137,148 137,166 L132,178 L68,178 L63,166 Q63,148 69,130 Q69,122 61,108 L58,72 Q60,58 80,55 Z" />
      <rect x="92" y="44" width="16" height="14" className="sil-body" />
      <circle cx="100" cy="30" r="17" className="sil-body" />
      {POINTS.map((p) => {
        const on = active === p.key;
        const cx = p.side === 'r' ? 180 : 20;
        const lineEnd = p.side === 'r' ? p.x2 : p.x1;
        return (
          <g key={p.key} className={'sil-pt' + (on ? ' on' : '') + (done?.[p.key] ? ' done' : '')} onClick={() => onPick?.(p.key)}>
            <line x1={p.x1} x2={p.x2} y1={p.y} y2={p.y} className="sil-tape" />
            <line x1={lineEnd} x2={cx} y1={p.y} y2={p.y} className="sil-lead" />
            <circle cx={cx} cy={p.y} r={on ? 12 : 10} className="sil-num" />
            <text x={cx} y={p.y + 0.5} textAnchor="middle" dominantBaseline="middle" className="sil-txt">{done?.[p.key] && !on ? '✓' : p.n}</text>
          </g>
        );
      })}
    </svg>
  );
}
