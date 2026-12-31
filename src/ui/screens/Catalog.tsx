import { useMemo, useState } from 'react';
import { CATALOG, EQUIPMENT_LABEL, EXERCISES, PATTERN_LABEL, UNIT_PLAN } from '../../content/exercises';
import { addToPlan, effectiveExercise, moveInPlan, planBalance, planFor, removeFromPlan, swapInPlan, unitsContaining } from '../../domain/planConfig';
import type { Equipment, Exercise, ExerciseSettings, Pattern, PlanOverride, Unit } from '../../domain/types';
import { db } from '../../data/db';
import { Card, Modal, Sketch } from '../components/basics';
import { MuscleMap } from '../components/MuscleMap';
import { MUSCLE_USE } from '../../content/muscles';
import { repText } from '../components/ExerciseCard';
import { SettingsSheet } from '../components/SettingsSheet';
import { cls } from '../util';

const UNITS: Unit[] = ['A', 'B', 'C'];
const PATTERNS = Object.keys(PATTERN_LABEL) as Pattern[];
const EQUIP = Object.keys(EQUIPMENT_LABEL) as Equipment[];

export async function savePlan(unit: Unit, exercises: string[]) {
  await db.plan.put({ unit, exercises });
}

/** Liste mit Filtern – für den Katalog und für „Tauschen“. */
export function CatalogList({ onPick, initialPattern, overrides, highlight }: {
  onPick: (ex: Exercise) => void; initialPattern?: Pattern; overrides: PlanOverride[]; highlight?: string;
}) {
  const [pattern, setPattern] = useState<Pattern | undefined>(initialPattern);
  const [equip, setEquip] = useState<Equipment | undefined>();
  const [q, setQ] = useState('');
  const list = useMemo(() => {
    const t = q.trim().toLowerCase();
    return CATALOG.filter((e) => (!pattern || e.pattern === pattern) && (!equip || e.equipment === equip)
      && (!t || `${e.name} ${e.gymName} ${e.muscles}`.toLowerCase().includes(t)));
  }, [pattern, equip, q]);

  return (
    <div>
      <input className="search" type="search" placeholder="Suchen, z. B. Po, Kabel, Latzug …" value={q} onChange={(e) => setQ(e.target.value)} />
      <div className="filter-row">
        {PATTERNS.map((p) => (
          <button key={p} type="button" className={cls('fchip', pattern === p && 'on')} onClick={() => setPattern(pattern === p ? undefined : p)}>{PATTERN_LABEL[p]}</button>
        ))}
      </div>
      <div className="filter-row">
        {EQUIP.map((p) => (
          <button key={p} type="button" className={cls('fchip', 'light', equip === p && 'on')} onClick={() => setEquip(equip === p ? undefined : p)}>{EQUIPMENT_LABEL[p]}</button>
        ))}
      </div>
      <p className="muted small">{list.length} Übungen</p>
      <div className="cat-list">
        {list.map((e) => {
          const inUnits = unitsContaining(e.id, overrides);
          return (
            <button key={e.id} type="button" className={cls('cat-item', e.id === highlight && 'current')} onClick={() => onPick(e)}>
              <Sketch name={e.sketch} size={60} />
              <span className="cat-text">
                <b>{e.name}</b>
                <span className="gym">{e.gymName}</span>
                <span className="cat-meta">{PATTERN_LABEL[e.pattern]} · {EQUIPMENT_LABEL[e.equipment]}</span>
              </span>
              {inUnits.length > 0 && <span className="in-plan">{inUnits.join(' ')}</span>}
            </button>
          );
        })}
      </div>
    </div>
  );
}

/** Detailansicht mit „In Einheit tauschen / ergänzen“ */
function ExerciseDetail({ ex, overrides, settings, onClose }: { ex: Exercise; overrides: PlanOverride[]; settings: Map<string, ExerciseSettings>; onClose: () => void }) {
  const [unit, setUnit] = useState<Unit | undefined>();
  const [msg, setMsg] = useState<string>();
  const [showSettings, setShowSettings] = useState(false);
  const inUnits = unitsContaining(ex.id, overrides);
  const eff = effectiveExercise(ex.id, settings.get(ex.id))!;

  async function swap(u: Unit, oldId: string) {
    await savePlan(u, swapInPlan(planFor(u, overrides), oldId, ex.id));
    setMsg(`Getauscht: ${EXERCISES[oldId].name} → ${ex.name} (Einheit ${u})`);
    setUnit(undefined);
  }
  async function add(u: Unit) {
    await savePlan(u, addToPlan(planFor(u, overrides), ex.id));
    setMsg(`Zu Einheit ${u} hinzugefügt.`);
    setUnit(undefined);
  }

  return (
    <Modal open onClose={onClose} title={ex.name}>
      <div className="info-sketch"><Sketch name={ex.sketch} size={200} /></div>
      {MUSCLE_USE[ex.id] && <MuscleMap use={MUSCLE_USE[ex.id]} />}
      <div className="gym center">{ex.gymName}</div>
      <p className="center"><b>{repText(eff, eff.sets)}</b> · {PATTERN_LABEL[ex.pattern]} · {EQUIPMENT_LABEL[ex.equipment]}</p>
      <p><b>Trainiert:</b> {ex.muscles}</p>
      <p><b>Darauf achten:</b> {ex.cue}</p>
      {inUnits.length > 0 && <p className="hint">Schon in deinem Plan: Einheit {inUnits.join(', ')}</p>}
      {msg && <p className="hint">{msg}</p>}

      <h3 className="sheet-h">In dein Training</h3>
      <div className="segments">
        {UNITS.map((u) => (
          <button key={u} type="button" className={cls('seg', unit === u && 'on')} onClick={() => setUnit(unit === u ? undefined : u)}>Einheit {u}</button>
        ))}
      </div>
      {unit && (
        <div className="swap-box">
          <p className="small"><b>Tauschen gegen</b> – rot markiert = gleicher Effekt ({PATTERN_LABEL[ex.pattern]}):</p>
          {planFor(unit, overrides).filter((id) => id !== ex.id).map((id) => {
            const o = EXERCISES[id];
            const same = o.pattern === ex.pattern;
            return (
              <button key={id} type="button" className={cls('swap-item', same && 'same')} onClick={() => swap(unit, id)}>
                <Sketch name={o.sketch} size={44} />
                <span><b>{o.name}</b><span className="gym">{PATTERN_LABEL[o.pattern]}</span></span>
                <span className="swap-arrow">⇄</span>
              </button>
            );
          })}
          {!planFor(unit, overrides).includes(ex.id) && (
            <button type="button" className="btn-outline" onClick={() => add(unit)}>
              + Zusätzlich in Einheit {unit} ({planFor(unit, overrides).length + 1}. Übung)
            </button>
          )}
          {planFor(unit, overrides).length >= 7 && <p className="muted small">Tipp: Mehr als 7 Übungen sprengen schnell deine 75 Minuten. Lieber tauschen.</p>}
        </div>
      )}
      <button type="button" className="btn-outline" onClick={() => setShowSettings(true)}>⚙ Einstellungen & Vorgaben</button>
      <SettingsSheet ex={eff} base={ex} settings={settings.get(ex.id)} open={showSettings} onClose={() => setShowSettings(false)} />
    </Modal>
  );
}

/** Mein Plan: Reihenfolge ändern, entfernen, Standard wiederherstellen */
function PlanEditor({ overrides, onOpen }: { overrides: PlanOverride[]; onOpen: (ex: Exercise) => void }) {
  const [unit, setUnit] = useState<Unit>('A');
  const list = planFor(unit, overrides);
  const custom = overrides.some((o) => o.unit === unit);
  const bal = planBalance(overrides);

  return (
    <Card title="Mein Trainingsplan">
      <div className="segments">
        {UNITS.map((u) => (
          <button key={u} type="button" className={cls('seg', unit === u && 'on')} onClick={() => setUnit(u)}>{u}</button>
        ))}
      </div>
      <p className="muted small">{UNIT_PLAN[unit].title}{custom ? ' · angepasst' : ''}</p>
      {list.map((id, i) => {
        const e = EXERCISES[id];
        return (
          <div key={id} className="plan-row">
            <span className="plan-no">{i + 1}</span>
            <button type="button" className="plan-name" onClick={() => onOpen(e)}>
              <b>{e.name}</b><span className="gym">{e.gymName}</span>
            </button>
            <button type="button" className="icon-btn" aria-label="Nach oben" disabled={i === 0} onClick={() => savePlan(unit, moveInPlan(list, id, -1))}>↑</button>
            <button type="button" className="icon-btn" aria-label="Nach unten" disabled={i === list.length - 1} onClick={() => savePlan(unit, moveInPlan(list, id, 1))}>↓</button>
            <button type="button" className="icon-btn" aria-label="Entfernen" disabled={list.length <= 1} onClick={() => confirm(`${e.name} aus Einheit ${unit} entfernen?`) && savePlan(unit, removeFromPlan(list, id))}>✕</button>
          </div>
        );
      })}
      <div className="balance">
        <span className={bal.pull >= bal.push * 2 ? 'ok' : 'warn-t'}>Ziehen : Drücken = {bal.pull} : {bal.push} {bal.pull >= bal.push * 2 ? '✓' : '(Ziel 2 : 1 für die Haltung)'}</span>
        <span className={bal.poUnits.length === 3 ? 'ok' : 'warn-t'}>Po in {bal.poUnits.length ? bal.poUnits.join(', ') : 'keiner Einheit'} {bal.poUnits.length === 3 ? '✓' : '(Ziel: 3× pro Woche)'}</span>
      </div>
      {custom && (
        <button type="button" className="btn-outline" onClick={() => confirm(`Einheit ${unit} auf den Standardplan zurücksetzen?`) && db.plan.delete(unit)}>
          Einheit {unit} auf Standard zurücksetzen
        </button>
      )}
      <p className="muted small">Neue Übungen wählst du unten im Katalog aus. Deine bisherigen Einträge bleiben erhalten.</p>
    </Card>
  );
}

export function Catalog({ overrides, settings }: { overrides: PlanOverride[]; settings: Map<string, ExerciseSettings> }) {
  const [open, setOpen] = useState<Exercise | null>(null);
  return (
    <div className="page">
      <h1 className="page-title">Übungen</h1>
      <PlanEditor overrides={overrides} onOpen={setOpen} />
      <h2 className="section-title">Katalog</h2>
      <p className="section-hint">Geräte, Kabel, Kurz- und Langhantel, Körpergewicht – antippen zum Tauschen oder Ergänzen.</p>
      <CatalogList onPick={setOpen} overrides={overrides} />
      {open && <ExerciseDetail ex={open} overrides={overrides} settings={settings} onClose={() => setOpen(null)} />}
    </div>
  );
}

/** Fenster „Übung tauschen“ direkt von der Tagesseite aus */
export function SwapPicker({ unit, current, overrides, onClose }: { unit: Unit; current: Exercise; overrides: PlanOverride[]; onClose: () => void }) {
  return (
    <Modal open onClose={onClose} title={`${current.name} tauschen`}>
      <p className="small">Gefiltert auf <b>{PATTERN_LABEL[current.pattern]}</b> – also Übungen mit gleichem Effekt. Filter antippen, um alle zu sehen.</p>
      <CatalogList
        initialPattern={current.pattern}
        overrides={overrides}
        highlight={current.id}
        onPick={async (ex) => {
          if (ex.id === current.id) return;
          if (!confirm(`${current.name} in Einheit ${unit} durch ${ex.name} ersetzen?`)) return;
          await savePlan(unit, swapInPlan(planFor(unit, overrides), current.id, ex.id));
          onClose();
        }}
      />
    </Modal>
  );
}
