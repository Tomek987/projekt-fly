import { useMemo, useState } from 'react';
import { EXERCISES } from '../../content/exercises';
import { formatDE, minToTime, todayISO } from '../../domain/dates';
import {
  bmi, checkPlan, delta, habitCompare, hasValues, isFull, KIND_TITLE, MEASURES, strengthCompare, waistToHeight, weightFor, type CheckSlot, type MeasureDef,
} from '../../domain/checkins';
import { planFor } from '../../domain/planConfig';
import { fmt } from '../../domain/progression';
import type { Check, DayLog, ExerciseLog, MeasureKey, Photo, PhotoView, PlanOverride, Profile } from '../../domain/types';
import { Card } from '../components/basics';
import { cls, fmtThousands } from '../util';
import { VIEW_LABEL } from './CheckForm';

const n1 = (v?: number) => (v === undefined ? '–' : fmt(Math.round(v * 10) / 10));
const signed = (v: number) => `${v > 0 ? '+' : v < 0 ? '−' : '±'}${fmt(Math.abs(v))}`;

export function BeforeAfter({ profile, checks, photos, days, logs, overrides, onOpen, onBack, backLabel }: {
  profile: Profile; checks: Map<string, Check>; photos: Photo[]; days: Map<string, DayLog>; logs: ExerciseLog[]; overrides: PlanOverride[];
  onOpen: (s: CheckSlot) => void; onBack: () => void; backLabel: string;
}) {
  const today = todayISO();
  const plan = checkPlan(profile);
  const big = plan.filter((s) => isFull(s.kind));
  const start = checks.get('start');
  const mid = checks.get('mid');
  const end = checks.get('end');
  const all = useMemo(() => [...checks.values()].sort((a, b) => (a.date < b.date ? -1 : 1)), [checks]);
  const endDone = hasValues(end);

  /** letzter Wert eines Maßes (Ende, sonst jüngste Messung) */
  function latest(key: MeasureKey): { v?: number; date?: string } {
    if (endDone && typeof end![key] === 'number') return { v: end![key] as number, date: end!.date };
    // nur Messungen nach der Halbzeit (sonst stünde hier dasselbe wie in der Spalte Halbzeit)
    const after = hasValues(mid) ? mid!.date : '';
    const c = [...all].reverse().find((x) => typeof x[key] === 'number' && x.id !== 'start' && x.id !== 'mid' && x.date > after);
    return c ? { v: c[key] as number, date: c.date } : {};
  }
  const w = (c?: Check) => weightFor(c, days);
  const latestWeightCheck = [...all].reverse().find((c) => c.id !== 'start' && c.id !== 'mid' && (!hasValues(mid) || c.date > mid!.date) && w(c) !== undefined);
  const wStart = w(start) ?? profile.startWeight;
  const wNow = endDone && w(end) !== undefined ? w(end) : latestWeightCheck ? w(latestWeightCheck) : undefined;

  type Row = { def: Pick<MeasureDef, 'label' | 'unit' | 'better'>; s?: number; m?: number; e?: number; fmtv?: (v?: number) => string };
  const rows: Record<string, Row[]> = {
    Körper: [
      { def: { label: 'Gewicht', unit: 'kg', better: 'down' }, s: wStart, m: w(mid), e: wNow },
      { def: { label: 'BMI', unit: '', better: 'down' }, s: bmi(wStart, profile.heightCm), m: w(mid) && bmi(w(mid)!, profile.heightCm), e: wNow && bmi(wNow, profile.heightCm) },
      ...MEASURES.filter((m) => m.group === 'body' && m.num).map((m) => ({ def: m, s: start?.[m.key], m: mid?.[m.key], e: latest(m.key).v })),
      { def: { label: 'Taille ÷ Größe', unit: '', better: 'down' }, s: start?.waist && waistToHeight(start.waist, profile.heightCm), m: mid?.waist && waistToHeight(mid.waist, profile.heightCm), e: latest('waist').v && waistToHeight(latest('waist').v!, profile.heightCm), fmtv: (v) => (v === undefined ? '–' : v.toFixed(2).replace('.', ',')) },
    ],
    Fitness: MEASURES.filter((m) => m.group === 'fitness').map((m) => ({ def: m, s: start?.[m.key], m: mid?.[m.key], e: end?.[m.key] })),
    Gefühl: MEASURES.filter((m) => m.group === 'feel').map((m) => ({ def: m, s: start?.[m.key], m: mid?.[m.key], e: end?.[m.key] })),
  };

  const exIds = useMemo(() => [...new Set((['A', 'B', 'C'] as const).flatMap((u) => planFor(u, overrides)))], [overrides]);
  const strength = strengthCompare(exIds.map((id) => EXERCISES[id]).filter(Boolean), logs);
  const habits = habitCompare(profile, [...days.values()], today);

  return (
    <div className="page">
      <div className="back-row"><button type="button" className="chip" onClick={onBack}>‹ {backLabel}</button></div>
      <h1 className="page-title">Vorher / Nachher</h1>
      <p className="autosave-note">Drei große Messtage zeigen dir, was sich in 6 Monaten verändert hat.</p>

      <div className="ms-checks">
        {big.map((s) => {
          const done = hasValues(checks.get(s.id));
          const due = !done && s.date <= today;
          return (
            <button key={s.id} type="button" className={cls('ms-check', done && 'done', due && 'due')} onClick={() => onOpen(s)}>
              <span className="bc-title">{s.kind === 'start' ? 'Start' : s.kind === 'mid' ? 'Halbzeit' : 'Ende'}</span>
              <span className="bc-date">{formatDE(s.date, false)}</span>
              <span className="bc-state">{done ? '✓ erledigt' : due ? '! jetzt messen' : 'geplant'}</span>
            </button>
          );
        })}
      </div>

      <section className="card">
        <div className="card-head"><h3>Vergleich</h3></div>
        {!hasValues(start) && <p className="hint">Mach zuerst die Start-Messung. Dann füllt sich diese Tabelle Schritt für Schritt.</p>}
        <div className="table-wrap no-max">
          <table className="table compare">
            <thead>
              <tr><th /><th>Start</th><th>Halbzeit</th><th>{endDone ? 'Ende' : 'Aktuell'}</th><th>± seit Start</th></tr>
            </thead>
            {Object.entries(rows).map(([group, rs]) => (
              <tbody key={group}>
                <tr className="grp"><td colSpan={5}>{group}</td></tr>
                {rs.map((r) => {
                  const d = delta(r.def, r.s, r.e ?? r.m);
                  const f = r.fmtv ?? n1;
                  return (
                    <tr key={r.def.label}>
                      <td className="lbl">{r.def.label}{r.def.unit && <span className="muted"> {r.def.unit}</span>}</td>
                      <td>{f(r.s)}</td><td>{f(r.m)}</td><td>{f(r.e)}</td>
                      <td className={cls('dl', d?.improved === true && 'good', d?.improved === false && 'bad')}>
                        {d ? <>{d.improved === true ? '✓ ' : d.improved === false ? '! ' : ''}{r.fmtv ? `${d.diff > 0 ? '+' : d.diff < 0 ? '−' : '±'}${Math.abs(d.diff).toFixed(2).replace('.', ',')}` : signed(Math.round(d.diff * 10) / 10)}</> : ''}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            ))}
            <tbody>
              <tr className="grp"><td colSpan={5}>Test-Hose{start?.pants ? ` · ${start.pants}` : ''}</td></tr>
              <tr><td className="lbl">passt</td><td>{start?.pantsFit ?? '–'}</td><td>{mid?.pantsFit ?? '–'}</td><td>{end?.pantsFit ?? '–'}</td><td /></tr>
            </tbody>
          </table>
        </div>
        <p className="muted small">✓ = besser geworden, ! = schlechter. Bei Brust, Arm, Po und Oberschenkel gibt es kein Richtig: Fett geht weg, Muskeln kommen dazu.</p>
      </section>

      <PhotoCompare photos={photos} checks={all} />

      <Card title="Kraft (automatisch)">
        {strength.length === 0 ? <p className="muted">Sobald du eine Übung mindestens zweimal mit Gewicht trainiert hast, siehst du hier deinen Zuwachs.</p> : (
          <table className="table compare">
            <thead><tr><th /><th>Anfang</th><th>Jetzt</th><th>±</th></tr></thead>
            <tbody>
              {strength.map((s) => (
                <tr key={s.id}>
                  <td className="lbl">{EXERCISES[s.id].name}{EXERCISES[s.id].mode === 'assisted' && <span className="muted"> (Hilfe)</span>}</td>
                  <td>{fmt(s.first)} kg</td><td>{fmt(s.last)} kg</td>
                  <td className={cls('dl', s.pct > 0 && 'good')}>{s.pct > 0 ? '✓ ' : ''}{s.pct > 0 ? '+' : ''}{s.pct} %</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
        <p className="muted small">Erstes gegen letztes Arbeitsgewicht, ohne Deload-Wochen. Bei Übungen mit Unterstützung heißt weniger Hilfe: stärker.</p>
      </Card>

      <Card title="Alltag (automatisch)">
        <table className="table compare">
          <thead><tr><th /><th>Erste 2 Wo.</th><th>Letzte 2 Wo.</th><th>±</th></tr></thead>
          <tbody>
            {habits.map((h) => {
              const d = delta({ better: h.better }, h.first, h.last);
              const f = (v?: number) => (v === undefined ? '–' : h.time ? minToTime(Math.round(v)) : h.label.startsWith('Schritte') ? fmtThousands(Math.round(v)) : fmt(v));
              return (
                <tr key={h.label}>
                  <td className="lbl">{h.label}{h.unit && !h.time && <span className="muted"> {h.unit}</span>}</td>
                  <td>{f(h.first)}</td><td>{f(h.last)}</td>
                  <td className={cls('dl', d?.improved === true && 'good', d?.improved === false && 'bad')}>
                    {d ? (d.improved === true ? '✓ ' : d.improved === false ? '! ' : '') + (h.time ? `${d.diff > 0 ? '+' : '−'}${Math.abs(Math.round(d.diff))} Min.` : signed(h.label.startsWith('Schritte') ? Math.round(d.diff) : d.diff)) : ''}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
        <p className="muted small">Aus deinen Tagesseiten. Der Vergleich startet ab Woche 5.</p>
      </Card>

      <Card title="Alle Messungen">
        <ul className="check-list">
          {plan.map((s) => {
            const done = hasValues(checks.get(s.id));
            return (
              <li key={s.id}>
                <button type="button" className={cls('check-row', done && 'done', !done && s.date < today && 'missed')} onClick={() => onOpen(s)}>
                  <span className="cr-date">{formatDE(s.date, false)}</span>
                  <span className="cr-title">{KIND_TITLE[s.kind]}</span>
                  <span className="cr-state">{done ? '✓' : s.date < today ? 'nachtragen' : ''}</span>
                </button>
              </li>
            );
          })}
        </ul>
        <p className="muted small">Alle 4 Wochen: Maße und Fotos. Alle 2 Wochen dazwischen: nur Bauch. Jeweils sonntags.</p>
      </Card>
    </div>
  );
}

function PhotoCompare({ photos, checks }: { photos: Photo[]; checks: Check[] }) {
  const [view, setView] = useState<PhotoView>('front');
  const list = photos.filter((p) => p.view === view).sort((a, b) => (a.date < b.date ? -1 : 1));
  const [li, setLi] = useState<string>();
  const [ri, setRi] = useState<string>();
  const left = list.find((p) => p.key === li) ?? list[0];
  const right = list.find((p) => p.key === ri) ?? list[list.length - 1];
  const name = (p: Photo) => `${formatDE(p.date, false)} · ${KIND_TITLE[checks.find((c) => c.id === p.checkId)?.kind ?? 'monthly'].replace('-Messung', '').replace('-Check', '')}`;
  return (
    <Card title="Fotos vergleichen">
      <div className="range-row">
        {(['front', 'side', 'back'] as PhotoView[]).map((v) => (
          <button key={v} type="button" className={cls('fchip', view === v && 'on')} onClick={() => { setView(v); setLi(undefined); setRi(undefined); }}>{VIEW_LABEL[v]}</button>
        ))}
      </div>
      {list.length === 0 ? <p className="muted">Noch keine Fotos. Sie kommen bei der Start-Messung und dann alle 4 Wochen dazu.</p> : (
        <div className="photo-compare">
          {[{ p: left, set: setLi, label: 'Vorher' }, { p: right, set: setRi, label: 'Nachher' }].map((x) => (
            <div key={x.label} className="pc-col">
              <img src={x.p.data} alt={x.label} />
              <select value={x.p.key} onChange={(e) => x.set(e.target.value)} aria-label={x.label}>
                {list.map((p) => <option key={p.key} value={p.key}>{name(p)}</option>)}
              </select>
            </div>
          ))}
        </div>
      )}
    </Card>
  );
}
