import { useState } from 'react';
import { formatDE } from '../../domain/dates';
import { HEALTH_LABEL, HEALTH_UNIT, parseHealthText, type HealthKey, type HealthValues } from '../../domain/healthImport';
import type { DayLog } from '../../domain/types';
import { Check, Modal } from './basics';
import { HealthGuide } from '../screens/HealthGuide';

const ORDER: HealthKey[] = ['weight', 'steps', 'sleepH', 'kcal', 'proteinG'];
const fmt = (k: HealthKey, v: number | undefined) =>
  v === undefined ? '–' : `${k === 'steps' || k === 'kcal' ? v.toLocaleString('de-DE') : String(v).replace('.', ',')}${HEALTH_UNIT[k] ? ' ' + HEALTH_UNIT[k] : ''}`;

/** Knopf „Aus Health einfügen“: liest die Zwischenablage, zeigt eine Vorschau, übernimmt nach Bestätigung. */
export function HealthImport({ date, today, day, onApply }: { date: string; today: string; day: DayLog; onApply: (p: Partial<DayLog>) => void }) {
  const [open, setOpen] = useState(false);
  const [text, setText] = useState('');
  const [vals, setVals] = useState<HealthValues>({});
  const [pick, setPick] = useState<Partial<Record<HealthKey, boolean>>>({});
  const [manual, setManual] = useState(false);
  const [guide, setGuide] = useState(false);
  const [done, setDone] = useState<string>();

  function use(t: string) {
    setText(t);
    const v = parseHealthText(t);
    setVals(v);
    setPick(Object.fromEntries(ORDER.filter((k) => v[k] !== undefined).map((k) => [k, true])));
    return v;
  }

  async function start() {
    setDone(undefined);
    let t = '';
    try { t = (await navigator.clipboard?.readText?.()) ?? ''; } catch { t = ''; }
    const v = use(t);
    setManual(Object.keys(v).length === 0);
    setOpen(true);
  }

  function apply() {
    const p: Partial<DayLog> = {};
    for (const k of ORDER) if (pick[k] && vals[k] !== undefined) (p as Record<string, number>)[k] = vals[k]!;
    onApply(p);
    setDone(`${Object.keys(p).length} Werte übernommen.`);
    setOpen(false);
  }

  const found = ORDER.filter((k) => vals[k] !== undefined);
  const chosen = found.filter((k) => pick[k]);

  return (
    <>
      <div className="health-row">
        <button type="button" className="btn-outline health-btn" onClick={start}>❤ Aus Health einfügen</button>
        <button type="button" className="chip" onClick={() => setGuide(true)}>Anleitung</button>
      </div>
      {done && <p className="hint">{done}</p>}

      <Modal open={open} onClose={() => setOpen(false)} title="Aus Health einfügen">
        {date !== today && <p className="hint">Achtung: Du bist auf dem {formatDE(date)}. Die Werte vom Kurzbefehl sind meist von heute.</p>}
        {found.length > 0 ? (
          <>
            <p className="small">Gefunden – antippen, was übernommen werden soll:</p>
            <div className="health-list">
              {found.map((k) => (
                <Check key={k} checked={!!pick[k]} onChange={(c) => setPick({ ...pick, [k]: c })}>
                  <b>{HEALTH_LABEL[k]}: {fmt(k, vals[k])}</b>
                  {day[k] !== undefined && day[k] !== vals[k] && <span className="muted small"> · ersetzt {fmt(k, day[k])}</span>}
                </Check>
              ))}
            </div>
            {ORDER.filter((k) => vals[k] === undefined).length > 0 && (
              <p className="muted small">Nicht dabei: {ORDER.filter((k) => vals[k] === undefined).map((k) => HEALTH_LABEL[k]).join(', ')}</p>
            )}
            <button type="button" className="btn-red" disabled={!chosen.length} onClick={apply}>{chosen.length} Werte übernehmen</button>
          </>
        ) : (
          <p className="small"><b>In der Zwischenablage habe ich keine Werte gefunden.</b> Starte zuerst deinen Kurzbefehl „FLY Werte“ und komm dann hierher zurück.</p>
        )}
        {(manual || found.length === 0) ? (
          <label className="field">
            <span className="field-label">Oder hier einfügen (lange drücken → Einfügen)</span>
            <textarea rows={5} value={text} onChange={(e) => use(e.target.value)} placeholder={'Gewicht: 97,4\nSchritte: 8123\n…'} />
          </label>
        ) : (
          <button type="button" className="chip" onClick={() => setManual(true)}>Text selbst einfügen</button>
        )}
        <button type="button" className="btn-outline" onClick={() => setGuide(true)}>Wie richte ich den Kurzbefehl ein?</button>
      </Modal>

      <Modal open={guide} onClose={() => setGuide(false)} title="Kurzbefehl einrichten">
        <HealthGuide />
      </Modal>
    </>
  );
}
