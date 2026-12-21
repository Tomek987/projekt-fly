import { useEffect, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { diffDays, formatDE, type ISODate } from '../../domain/dates';
import type { Pt } from '../../domain/stats';

function useWidth<T extends HTMLElement>(): [React.RefObject<T>, number] {
  const ref = useRef<T>(null);
  const [w, setW] = useState(340);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const ro = new ResizeObserver(() => setW(Math.max(260, Math.round(el.clientWidth))));
    ro.observe(el);
    setW(Math.max(260, Math.round(el.clientWidth)));
    return () => ro.disconnect();
  }, []);
  return [ref, w];
}

function niceTicks(min: number, max: number, count = 4): number[] {
  if (min === max) { min -= 1; max += 1; }
  const raw = (max - min) / count;
  const mag = 10 ** Math.floor(Math.log10(raw));
  const step = [1, 2, 2.5, 5, 10].map((m) => m * mag).find((s) => s >= raw) ?? raw;
  const start = Math.floor(min / step) * step;
  const out: number[] = [];
  for (let v = start; v <= max + step * 0.001; v += step) out.push(Math.round(v * 1000) / 1000);
  if (out[out.length - 1] < max) out.push(out[out.length - 1] + step);
  return out;
}

export interface LineSeries { id: string; label: string; kind: 'line' | 'dots'; tone: 'accent' | 'context'; points: Pt[]; fmt?: (p: Pt) => string; endFmt?: (p: Pt) => string }
export interface RefLine { label: string; points: Pt[] }

const M = { l: 42, r: 14, t: 14, b: 26 };

/** Linien-/Punktdiagramm mit Antippen-Tooltip (Fadenkreuz). Eine y-Achse. */
export function LineChart({ series, refs = [], from, to, yFmt, unit = '', height = 210, ariaLabel }: {
  series: LineSeries[]; refs?: RefLine[]; from: ISODate; to: ISODate; yFmt: (v: number) => string; unit?: string; height?: number; ariaLabel: string;
}) {
  const [wrap, width] = useWidth<HTMLDivElement>();
  const [hover, setHover] = useState<ISODate | null>(null);
  const span = Math.max(1, diffDays(to, from));
  const innerW = width - M.l - M.r;
  const innerH = height - M.t - M.b;
  const x = (d: ISODate) => M.l + (diffDays(d, from) / span) * innerW;

  // Referenzlinien auf den sichtbaren Zeitraum zuschneiden (linear interpolieren)
  const clippedRefs = useMemo(() => refs.map((r) => ({ ...r, points: clipLine(r.points, from, to) })), [refs, from, to]);
  const allY = [...series.flatMap((s) => s.points.map((p) => p.y)), ...clippedRefs.flatMap((r) => r.points.map((p) => p.y))];
  const lo = Math.min(...allY);
  const hi = Math.max(...allY);
  const ticks = niceTicks(lo - (hi - lo) * 0.05, hi + (hi - lo) * 0.05);
  const y0 = ticks[0];
  const y1 = ticks[ticks.length - 1];
  const y = (v: number) => M.t + innerH - ((v - y0) / (y1 - y0 || 1)) * innerH;

  const xTicks = useMemo(() => {
    const n = width < 360 ? 3 : 4;
    return Array.from({ length: n + 1 }, (_, i) => Math.round((span * i) / n)).map((o) => addDaysISO(from, o));
  }, [from, span, width]);

  const allDates = useMemo(() => [...new Set(series.flatMap((s) => s.points.map((p) => p.date)))].sort(), [series]);

  function pick(clientX: number, el: SVGRectElement) {
    const r = el.getBoundingClientRect();
    const px = clientX - r.left + M.l;
    let best: ISODate | null = null;
    let bd = Infinity;
    for (const d of allDates) {
      const dd = Math.abs(x(d) - px);
      if (dd < bd) { bd = dd; best = d; }
    }
    setHover(best);
  }

  const rows = hover
    ? [
        ...series.map((s) => {
          const tol = s.kind === 'dots' ? 0 : 3.5;
          const near = s.points.reduce<Pt | null>((b, p) => (Math.abs(diffDays(p.date, hover)) <= tol && (!b || Math.abs(diffDays(p.date, hover)) < Math.abs(diffDays(b.date, hover))) ? p : b), null);
          return near ? { key: s.id, tone: s.tone, kind: s.kind, label: s.label, value: s.fmt ? s.fmt(near) : yFmt(near.y) } : null;
        }),
        ...clippedRefs.map((r) => {
          const v = interp(r.points, hover);
          return v === undefined ? null : { key: r.label, tone: 'ref' as const, kind: 'ref' as const, label: r.label, value: yFmt(v) + unit };
        }),
      ].filter(Boolean) as { key: string; tone: string; kind: string; label: string; value: string }[]
    : [];

  const accent = series.find((s) => s.tone === 'accent' && s.kind === 'line');
  const last = accent?.points[accent.points.length - 1];
  const hx = hover ? x(hover) : 0;

  return (
    <div className="chart" ref={wrap}>
      <svg width={width} height={height} role="img" aria-label={ariaLabel}>
        {ticks.map((t) => (
          <g key={t}>
            <line x1={M.l} x2={width - M.r} y1={y(t)} y2={y(t)} className="grid" />
            <text x={M.l - 6} y={y(t)} className="tick" textAnchor="end" dominantBaseline="middle">{yFmt(t)}</text>
          </g>
        ))}
        {xTicks.map((d, i) => (
          <text key={d} x={x(d)} y={height - 6} className="tick" textAnchor={i === 0 ? 'start' : i === xTicks.length - 1 ? 'end' : 'middle'}>{formatDE(d, false)}</text>
        ))}
        {clippedRefs.map((r) => r.points.length > 1 && (
          <g key={r.label}>
            <polyline points={r.points.map((p) => `${x(p.date)},${y(p.y)}`).join(' ')} className="ref" />
          </g>
        ))}
        {series.filter((s) => s.kind === 'dots').map((s) => s.points.map((p) => (
          <circle key={s.id + p.date} cx={x(p.date)} cy={y(p.y)} r={hover === p.date ? 5.5 : 4} className={'dot ' + s.tone} />
        )))}
        {series.filter((s) => s.kind === 'line').map((s) => (
          <g key={s.id}>
            {s.points.length > 1 && <polyline points={s.points.map((p) => `${x(p.date)},${y(p.y)}`).join(' ')} className={'line ' + s.tone} />}
            {s.points.map((p) => <circle key={p.date} cx={x(p.date)} cy={y(p.y)} r={hover && Math.abs(diffDays(p.date, hover)) <= 3.5 ? 5.5 : s.points.length < 16 ? 4 : 0} className={'dot ' + s.tone} />)}
          </g>
        ))}
        {last && !hover && (
          <text x={Math.min(x(last.date), width - M.r)} y={y(last.y) - 10} className="end-label" textAnchor="end">{accent!.endFmt ? accent!.endFmt(last) : accent!.fmt ? accent!.fmt(last) : yFmt(last.y)}</text>
        )}
        {hover && <line x1={hx} x2={hx} y1={M.t} y2={M.t + innerH} className="cross" />}
        <rect
          x={M.l} y={M.t} width={innerW} height={innerH} fill="transparent" style={{ touchAction: 'pan-y' }}
          onPointerDown={(e) => pick(e.clientX, e.currentTarget)}
          onPointerMove={(e) => (e.pointerType === 'mouse' || e.buttons) && pick(e.clientX, e.currentTarget)}
          onPointerLeave={(e) => e.pointerType === 'mouse' && setHover(null)}
        />
      </svg>
      {hover && rows.length > 0 && (
        <div className="tooltip" style={{ left: Math.max(4, Math.min(width - 204, hx - 100)) }}>
          <div className="tt-date">{formatDE(hover)}</div>
          {rows.map((r) => (
            <div key={r.key} className="tt-row"><span className={'key ' + r.kind + ' ' + r.tone} /><span>{r.label}</span><b>{r.value}</b></div>
          ))}
        </div>
      )}
    </div>
  );
}

export interface Bar { key: string; label: string; value: number; ref?: number; tip: string[]; muted?: boolean }

/** Säulendiagramm (≤ 24 px breit, oben abgerundet) mit optionaler Ziel-Linie je Säule. */
export function ColumnChart({ bars, yFmt, refLabel, height = 180, ariaLabel }: { bars: Bar[]; yFmt: (v: number) => string; refLabel?: string; height?: number; ariaLabel: string }) {
  const [wrap, width] = useWidth<HTMLDivElement>();
  const [hover, setHover] = useState<number | null>(null);
  useEffect(() => setHover(null), [bars.length]);
  const innerW = width - M.l - M.r;
  const innerH = height - M.t - M.b;
  const max = Math.max(1, ...bars.map((b) => Math.max(b.value, b.ref ?? 0)));
  const ticks = niceTicks(0, max, 3);
  const top = ticks[ticks.length - 1];
  const y = (v: number) => M.t + innerH - (v / top) * innerH;
  const slot = innerW / Math.max(1, bars.length);
  const bw = Math.max(4, Math.min(24, slot * 0.7));
  const every = Math.ceil(bars.length / Math.floor(innerW / 34));

  return (
    <div className="chart" ref={wrap}>
      <svg width={width} height={height} role="img" aria-label={ariaLabel}>
        {ticks.map((t) => (
          <g key={t}>
            <line x1={M.l} x2={width - M.r} y1={y(t)} y2={y(t)} className="grid" />
            <text x={M.l - 6} y={y(t)} className="tick" textAnchor="end" dominantBaseline="middle">{yFmt(t)}</text>
          </g>
        ))}
        {bars.map((b, i) => {
          const cx = M.l + slot * i + slot / 2;
          const h = Math.max(0, y(0) - y(b.value));
          const r = Math.min(4, h, bw / 2);
          const x0 = cx - bw / 2;
          const yt = y(b.value);
          return (
            <g key={b.key}>
              {h > 0 && (
                <path d={`M${x0},${y(0)} V${yt + r} Q${x0},${yt} ${x0 + r},${yt} H${x0 + bw - r} Q${x0 + bw},${yt} ${x0 + bw},${yt + r} V${y(0)} Z`}
                  className={'bar' + (b.muted ? ' muted' : '') + (hover === i ? ' on' : '')} />
              )}
              {i % every === 0 && <text x={cx} y={height - 6} className="tick" textAnchor="middle">{b.label}</text>}
              <rect x={cx - slot / 2} y={M.t} width={slot} height={innerH} fill="transparent" onPointerDown={() => setHover(hover === i ? null : i)} onPointerEnter={(e) => e.pointerType === 'mouse' && setHover(i)} onPointerLeave={(e) => e.pointerType === 'mouse' && setHover(null)} />
            </g>
          );
        })}
        {bars.some((b) => b.ref !== undefined) && (
          <polyline className="ref" pointerEvents="none"
            points={bars.flatMap((b, i) => b.ref === undefined ? [] : [`${M.l + slot * i},${y(b.ref)}`, `${M.l + slot * (i + 1)},${y(b.ref)}`]).join(' ')} />
        )}
      </svg>
      {hover !== null && bars[hover] && (
        <div className="tooltip" style={{ left: Math.max(4, Math.min(width - 204, M.l + slot * hover + slot / 2 - 100)) }}>
          {bars[hover].tip.map((t, k) => <div key={k} className={k === 0 ? 'tt-date' : 'tt-row plain'}>{t}</div>)}
          {bars[hover].ref !== undefined && refLabel && <div className="tt-row plain"><span className="key ref" />{refLabel}: {yFmt(bars[hover].ref!)}</div>}
        </div>
      )}
    </div>
  );
}

/** Legende (ab 2 Reihen) */
export function Legend({ items }: { items: { kind: 'line' | 'dots' | 'ref' | 'bar'; tone?: string; label: string }[] }) {
  return (
    <div className="legend">
      {items.map((i) => <span key={i.label}><span className={'key ' + i.kind + ' ' + (i.tone ?? '')} />{i.label}</span>)}
    </div>
  );
}

/** Karte mit Diagramm + umschaltbarer Tabelle */
export function ChartCard({ title, sub, children, table, empty }: { title: string; sub?: string; children: ReactNode; table: { head: string[]; rows: (string | number)[][] }; empty?: string }) {
  const [asTable, setAsTable] = useState(false);
  return (
    <section className="card chart-card">
      <div className="card-head">
        <h3>{title}</h3>
        {!empty && <button type="button" className="chip small-chip" onClick={() => setAsTable(!asTable)}>{asTable ? 'Diagramm' : 'Tabelle'}</button>}
      </div>
      {sub && <p className="muted small">{sub}</p>}
      {empty ? <p className="empty">{empty}</p> : asTable ? (
        <div className="table-wrap">
          <table className="table data">
            <thead><tr>{table.head.map((h) => <th key={h}>{h}</th>)}</tr></thead>
            <tbody>{table.rows.map((r, i) => <tr key={i}>{r.map((c, k) => <td key={k}>{c}</td>)}</tr>)}</tbody>
          </table>
        </div>
      ) : children}
    </section>
  );
}

export function StatTile({ label, value, sub, tone }: { label: string; value: string; sub?: string; tone?: 'good' | 'bad' }) {
  return (
    <div className="stat-tile">
      <div className="st-label">{label}</div>
      <div className="st-value">{value}</div>
      {sub && <div className={'st-sub ' + (tone ?? '')}>{sub}</div>}
    </div>
  );
}

// ── Hilfen ──
function addDaysISO(d: ISODate, n: number): ISODate {
  const [Y, Mo, D] = d.split('-').map(Number);
  const t = new Date(Date.UTC(Y, Mo - 1, D + n));
  return t.toISOString().slice(0, 10);
}
function interp(pts: Pt[], d: ISODate): number | undefined {
  for (let i = 0; i < pts.length - 1; i++) {
    const a = pts[i];
    const b = pts[i + 1];
    if (d >= a.date && d <= b.date) {
      const t = diffDays(d, a.date) / Math.max(1, diffDays(b.date, a.date));
      return a.y + (b.y - a.y) * t;
    }
  }
  return undefined;
}
function clipLine(pts: Pt[], from: ISODate, to: ISODate): Pt[] {
  if (pts.length < 2) return pts;
  const s = pts[0].date > from ? pts[0].date : from;
  const e = pts[pts.length - 1].date < to ? pts[pts.length - 1].date : to;
  if (s > e) return [];
  const a = interp(pts, s);
  const b = interp(pts, e);
  return a === undefined || b === undefined ? [] : [{ date: s, y: a }, { date: e, y: b }];
}
