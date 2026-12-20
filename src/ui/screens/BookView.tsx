import { useMemo, useState } from 'react';
import { addDays, MONTH_NAMES, mondayOf, type ISODate } from '../../domain/dates';
import { dayKind, phaseFor, weekNumber } from '../../domain/plan';
import { hasData } from '../../domain/progression';
import type { DayLog, ExerciseLog, Profile } from '../../domain/types';
import { makeCtx } from './DayPage';
import { cls } from '../util';

const SHORT: Record<string, string> = { A: 'A', B: 'B', C: 'C', R: 'R', S: 'S', PREP: 'V', OFF: '' };

export function BookView({ profile, days, logs, today, onOpen }: {
  profile: Profile; days: Map<string, DayLog>; logs: ExerciseLog[]; today: ISODate; onOpen: (d: ISODate) => void;
}) {
  const start = today < profile.bookStart ? profile.bookStart : today;
  const [ym, setYm] = useState(() => start.slice(0, 7));
  const ctx = useMemo(() => makeCtx(logs, days), [logs, days]);
  const logDates = useMemo(() => new Set(logs.filter(hasData).map((l) => l.date)), [logs]);
  const [y, m] = ym.split('-').map(Number);
  const first = `${ym}-01`;
  const gridStart = mondayOf(first);
  const weeks: ISODate[][] = [];
  for (let w = 0; w < 6; w++) {
    const row = Array.from({ length: 7 }, (_, i) => addDays(gridStart, w * 7 + i));
    if (w > 0 && !row.some((d) => d.startsWith(ym))) break;
    weeks.push(row);
  }
  const shift = (n: number) => {
    const d = new Date(Date.UTC(y, m - 1 + n, 1));
    setYm(`${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, '0')}`);
  };
  const band = (d: ISODate) => (d >= profile.bookStart ? (d <= addDays(profile.bookStart, 89) ? 1 : 2) : 0);

  return (
    <div className="page">
      <h1 className="page-title">Buch</h1>
      <div className="month-nav">
        <button type="button" className="nav-arrow" onClick={() => shift(-1)} aria-label="Vorheriger Monat">‹</button>
        <h2>{MONTH_NAMES[m - 1]} {y}</h2>
        <button type="button" className="nav-arrow" onClick={() => shift(1)} aria-label="Nächster Monat">›</button>
      </div>
      <div className="cal">
        <div className="cal-row head"><span className="wk">Wo</span>{['Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa', 'So'].map((d) => <span key={d}>{d}</span>)}</div>
        {weeks.map((row) => {
          const wk = weekNumber(profile, row[0]);
          const ph = phaseFor(profile, row[0]);
          return (
            <div key={row[0]} className={cls('cal-row', ph?.deload && 'deload')}>
              <span className="wk">{wk > 0 && ph ? wk : ''}</span>
              {row.map((d) => {
                const k = dayKind(profile, d, ctx);
                const inMonth = d.startsWith(ym);
                const done = logDates.has(d) || !!days.get(d)?.weight || !!days.get(d)?.mobilityDoneAt;
                return (
                  <button key={d} type="button" className={cls('cal-day', !inMonth && 'out', d === today && 'today', `k-${k}`)} onClick={() => onOpen(d)}>
                    <span className="num">{Number(d.slice(8))}</span>
                    <span className="kind">{SHORT[k]}</span>
                    {done && <span className="dot" />}
                  </button>
                );
              })}
            </div>
          );
        })}
      </div>
      <div className="legend-mini">
        <span><b>A B C</b> Training</span><span><b>R</b> Ruhetag</span><span><b>S</b> Sonntag</span><span><b>V</b> Vorbereitung</span>
        <span><i className="dl" /> Deload-Woche</span><span><i className="dt" /> eingetragen</span>
      </div>
      {band(first) > 0 && <p className="muted small center">Band {band(first)}</p>}
    </div>
  );
}
