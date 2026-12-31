import { useMemo, useState } from 'react';
import type { Phase, Prescription } from '../../domain/plan';
import { fmt, lastTime, suggestDecision, suggestToday } from '../../domain/progression';
import type { Decision, Exercise, ExerciseLog, ExerciseSettings, SetEntry, Unit } from '../../domain/types';
import { PlateInfo } from './Plates';
import { SettingsSheet } from './SettingsSheet';
import { formatDE } from '../../domain/dates';
import { db } from '../../data/db';
import { Check, Modal, NumField, Sketch } from './basics';
import { useTimer } from './Timer';
import { cls } from '../util';

const ARROW: Record<Decision, string> = { up: '↑', same: '→', down: '↓' };
const ARROW_TEXT: Record<Decision, string> = { up: 'mehr Gewicht', same: 'gleich, mehr Wdh.', down: 'weniger Gewicht' };

export function repText(ex: Exercise, sets: number): string {
  const reps = ex.repMin === ex.repMax ? `${ex.repMin}` : `${ex.repMin}–${ex.repMax}`;
  return `${sets} × ${reps}${ex.repUnit ? ` ${ex.repUnit}` : ''}${ex.perSide ? ` / ${ex.perSide}` : ''}`;
}

function setsText(ex: Exercise, sets: SetEntry[]): string {
  return sets
    .filter((s) => s.reps !== undefined || s.kg !== undefined)
    .map((s) => (ex.mode === 'bodyweight' || s.kg === undefined ? `${s.reps ?? '–'}` : `${fmt(s.kg)}×${s.reps ?? '–'}`))
    .join(' · ');
}

export function ExerciseCard({
  ex, base, settings, plates, unit, date, week, phase, pr, history, log, pauseSec, onShowInfo, onSwap, variant,
}: {
  ex: Exercise; base: Exercise; settings?: ExerciseSettings; plates?: number[];
  unit: Unit; date: string; week: number; phase: Phase; pr: Prescription;
  history: ExerciseLog[]; log?: ExerciseLog; pauseSec: number; onShowInfo: (ex: Exercise) => void;
  onSwap?: (ex: Exercise) => void; variant?: 'gym';
}) {
  const timer = useTimer();
  const [painInfo, setPainInfo] = useState(false);
  const [showSettings, setShowSettings] = useState(false);
  const machine = (settings?.machine ?? []).filter((m) => m.name || m.value);
  const last = useMemo(() => lastTime(history, date), [history, date]);
  const sug = useMemo(() => suggestToday(ex, history, date, phase.deload), [ex, history, date, phase.deload]);
  const totalRows = pr.sets + pr.locked;
  const sets: SetEntry[] = Array.from({ length: totalRows }, (_, i) => log?.sets[i] ?? {});
  const withKg = ex.mode !== 'bodyweight';

  async function save(patch: Partial<ExerciseLog>) {
    const base: ExerciseLog = log ?? { key: `${date}|${ex.id}`, date, exerciseId: ex.id, unit, week, deload: phase.deload, sets: [] };
    const next: ExerciseLog = { ...base, ...patch, unit, week, deload: phase.deload };
    next.suggested = suggestDecision(ex, next);
    await db.logs.put(next);
  }

  function setSet(i: number, patch: SetEntry) {
    const ns = sets.map((s, k) => (k === i ? { ...s, ...patch } : s));
    // Wiederholungen eingetragen, aber kein Gewicht → Vorschlag übernehmen
    if (withKg && patch.reps !== undefined && ns[i].kg === undefined && sug.kg !== undefined) ns[i].kg = sug.kg;
    save({ sets: trimSets(ns) });
  }

  function takeSuggestion() {
    if (sug.kg === undefined) return;
    const ns = sets.map((s, i) => (i < pr.sets && s.kg === undefined ? { ...s, kg: sug.kg } : s));
    save({ sets: trimSets(ns) });
  }

  const current = log?.decision ?? log?.suggested;
  // Vorschau: Mit welchem Gewicht geht es nächstes Mal weiter?
  const preview = useMemo(() => {
    if (!log || !withKg || phase.deload || !log.sets.some((x) => x.reps !== undefined)) return undefined;
    const h = [...history.filter((l) => l.key !== log.key), log];
    return suggestToday(ex, h, '9999-12-31', false);
  }, [log, history, ex, withKg, phase.deload]);

  return (
    <article className={cls('ex-card', variant === 'gym' && 'gym-card')}>
      <div className="ex-top">
        <Sketch name={ex.sketch} size={variant === 'gym' ? 120 : 92} onClick={() => onShowInfo(ex)} alt={`${ex.name} – Details`} />
        <div className="ex-title">
          <h3>{ex.name}</h3>
          <div className="gym">{ex.gymName}</div>
          <div className="target">
            <strong>{repText(ex, pr.sets)}</strong>
            <span className="rir-pill">Reserve {pr.rir}</span>
            {pr.deload && <span className="deload-pill">Deload</span>}
          </div>
        </div>
      </div>

      <button type="button" className="machine-line" onClick={() => setShowSettings(true)}>
        <span className="gear">⚙</span>
        {machine.length > 0 ? (
          <span>{machine.map((m) => <span key={m.name} className="mset"><span className="muted">{m.name}</span> <b>{m.value || '–'}</b></span>)}</span>
        ) : (
          <span className="muted">Geräte-Einstellungen notieren</span>
        )}
      </button>
      {settings?.note && <div className="ex-note">{settings.note}</div>}

      <div className="last">
        <span className="last-label">Letztes Mal</span>
        {last ? (
          <span>
            {formatDE(last.date, false)} · {setsText(ex, last.sets)}
            {(last.decision ?? last.suggested) && <b className="arrow"> {ARROW[(last.decision ?? last.suggested)!]}</b>}
          </span>
        ) : (
          <span className="muted">noch nichts eingetragen</span>
        )}
      </div>

      <div className="suggest">
        <div>
          {withKg && sug.kg !== undefined ? <span className="sug-kg">Heute: {fmt(sug.kg)} kg</span> : <span className="sug-kg">Heute</span>}
          <span className="sug-note">{sug.note}</span>
        </div>
        {withKg && sug.kg !== undefined && (
          <button type="button" className="btn-red small" onClick={takeSuggestion}>Übernehmen</button>
        )}
      </div>
      {withKg && <PlateInfo ex={base} settings={settings} kg={sets.find((x) => x.kg !== undefined)?.kg ?? sug.kg} plates={plates} />}

      <div className={cls('sets', !withKg && 'bw')}>
        <div className="set-row head">
          <span>Satz</span>
          {withKg && <span>{ex.mode === 'assisted' ? 'Hilfe kg' : 'kg'}</span>}
          <span>{ex.repUnit ?? 'Wdh.'}</span>
          <span />
        </div>
        {sets.map((s, i) => {
          const locked = i >= pr.sets;
          return (
            <div key={i} className={cls('set-row', locked && 'locked')}>
              <span className="set-no">{i + 1}</span>
              {withKg && (
                <NumField value={s.kg} onChange={(v) => setSet(i, { kg: v })} placeholder={sug.kg !== undefined ? fmt(sug.kg) : 'kg'} disabled={locked} className="big" />
              )}
              <NumField value={s.reps} onChange={(v) => setSet(i, { reps: v })} placeholder={`${ex.repMin}–${ex.repMax}`} decimal={false} disabled={locked} className="big" />
              {locked ? (
                <span className="locked-note">{pr.lockedReason}</span>
              ) : (
                <button type="button" className="pause-btn" onClick={() => timer.start(pauseSec, `Pause nach Satz ${i + 1} · ${ex.name}`)} aria-label="Pause starten">
                  ⏱
                </button>
              )}
            </div>
          );
        })}
      </div>

      <div className="ex-row">
        <span className="row-label">Reserve</span>
        <div className="circles">
          {[3, 2, 1, 0].map((r) => (
            <button key={r} type="button" className={cls('circle', log?.rir === r && 'on')} onClick={() => save({ rir: log?.rir === r ? undefined : r })}>
              {r}
            </button>
          ))}
        </div>
      </div>

      <div className="ex-row">
        <span className="row-label">Nächstes Mal</span>
        <div className="boxes">
          {(['up', 'same', 'down'] as Decision[]).map((d) => (
            <button
              key={d}
              type="button"
              className={cls('dbox', current === d && 'on', log?.suggested === d && 'sug')}
              onClick={() => save({ decision: log?.decision === d || (log?.decision === undefined && log?.suggested === d) ? undefined : d })}
              aria-label={ARROW_TEXT[d]}
            >
              {ARROW[d]}
            </button>
          ))}
        </div>
      </div>
      {current && (
        <div className="decision-note">
          {ARROW[current]} {ARROW_TEXT[current]}
          {log?.decision && log.decision !== log.suggested ? ' (von dir gewählt)' : ' (Vorschlag)'}
          {preview?.kg !== undefined && <div className="next-kg">Nächstes Mal: <b>{fmt(preview.kg)} kg</b>{preview.note.startsWith('2×') && <> · <b className="red-text">{preview.note}</b></>}</div>}
        </div>
      )}

      <div className="ex-flags">
        <Check checked={!!log?.techniqueBad} onChange={(v) => save({ techniqueBad: v })}>Technik nicht sauber</Check>
        <Check checked={!!log?.pain} onChange={(v) => { save({ pain: v }); if (v) setPainInfo(true); }}>Schmerz</Check>
      </div>
      {log?.pain && (
        <div className="warn" onClick={() => setPainInfo(true)}>
          Schmerz markiert: Übung heute auslassen oder tauschen. Hält der Schmerz an, lass es ärztlich abklären.
        </div>
      )}
      <div className="ex-actions">
        <button type="button" className="mini-btn" onClick={() => setShowSettings(true)}>⚙ Einstellungen</button>
        {onSwap && <button type="button" className="mini-btn" onClick={() => onSwap(ex)}>⇄ Tauschen</button>}
      </div>
      <SettingsSheet ex={ex} base={base} settings={settings} open={showSettings} onClose={() => setShowSettings(false)} />
      <Modal open={painInfo} onClose={() => setPainInfo(false)} title="Bei Schmerzen">
        <p>Schmerz ist ein Stoppsignal – nicht durchziehen.</p>
        <ul>
          <li>Übung für heute weglassen oder mit sehr leichtem Gewicht und kleinerem Bewegungsweg testen.</li>
          <li>Eine gelenkschonendere Alternative wählen (z. B. Maschine statt freie Hantel).</li>
          <li>Wenn der Schmerz bleibt, stärker wird oder ausstrahlt: ärztlich abklären lassen.</li>
        </ul>
        <p className="muted">Die App stellt keine Diagnosen.</p>
      </Modal>
    </article>
  );
}

function trimSets(sets: SetEntry[]): SetEntry[] {
  const out = sets.map((s) => ({ kg: s.kg, reps: s.reps }));
  while (out.length && out[out.length - 1].kg === undefined && out[out.length - 1].reps === undefined) out.pop();
  return out;
}
