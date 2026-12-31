import { useMemo, useState } from 'react';
import { EQUIPMENT_LABEL, EXERCISES, MOBILITY, TIPS, UNIT_PLAN, WARMUP } from '../../content/exercises';
import { effectiveExercise, exercisesForDay } from '../../domain/planConfig';
import { GymMode } from '../components/GymMode';
import { SwapPicker } from './Catalog';
import { addDays, diffDays, formatDE, WEEKDAY_NAMES, type ISODate } from '../../domain/dates';
import { stepGoal, wakeShiftPlan, wakeShiftTarget } from '../../domain/habits';
import { dayKind, nextUnitAfter, phaseFor, prescribe, totalWeeks, unitForKind, weekNumber, type CContext } from '../../domain/plan';
import { hasData } from '../../domain/progression';
import type { DayLog, Exercise, ExerciseLog, ExerciseSettings, MobilityExercise, PlanOverride, Profile, Unit } from '../../domain/types';
import { patchDay } from '../../data/db';
import { dueCheck, hasValues, KIND_PARTS, KIND_TITLE, type CheckSlot } from '../../domain/checkins';
import type { Check as CheckT } from '../../domain/types';
import { Card, Check, Modal, NumField, Segments, Sketch, ThemedLogo, TimeField } from '../components/basics';
import { MuscleMap } from '../components/MuscleMap';
import { HealthImport } from '../components/HealthImport';
import { MUSCLE_USE } from '../../content/muscles';
import { ExerciseCard, repText } from '../components/ExerciseCard';
import { cls, fmtThousands } from '../util';

export const KIND_LABEL: Record<string, string> = { A: 'Einheit A', B: 'Einheit B', C: 'Einheit C', R: 'Ruhetag', S: 'Sonntag · Ruhetag', PREP: 'Vorbereitung', OFF: '' };

export function makeCtx(logs: ExerciseLog[], days: Map<string, DayLog>): CContext {
  const cDates = new Set(logs.filter((l) => l.unit === 'C' && hasData(l)).map((l) => l.date));
  return { hasC: (d) => cDates.has(d), skipC: (d) => !!days.get(d)?.skipC };
}

/** Wiedereinstieg: bis 7 Tage nach dem letzten als „krank“ markierten Tag. */
function isReentry(date: ISODate, days: Map<string, DayLog>): boolean {
  if (days.get(date)?.sick) return false;
  for (let i = 1; i <= 7; i++) if (days.get(addDays(date, -i))?.sick) return true;
  return false;
}

export function DayPage({
  profile, date, setDate, days, logs, today, overrides, settings, checks, onOpenCheck,
}: {
  profile: Profile; date: ISODate; setDate: (d: ISODate) => void; days: Map<string, DayLog>; logs: ExerciseLog[]; today: ISODate;
  overrides: PlanOverride[]; settings: Map<string, ExerciseSettings>; checks: Map<string, CheckT>; onOpenCheck: (s: CheckSlot) => void;
}) {
  const [info, setInfo] = useState<Exercise | MobilityExercise | null>(null);
  const [gym, setGym] = useState(false);
  const [swap, setSwap] = useState<Exercise | null>(null);
  const ctx = useMemo(() => makeCtx(logs, days), [logs, days]);
  const kind = dayKind(profile, date, ctx);
  const unit = unitForKind(kind);
  const week = weekNumber(profile, date);
  const phase = phaseFor(profile, date);
  const day: DayLog = days.get(date) ?? { date };
  const patch = (p: Partial<DayLog>) => patchDay(date, p);
  const flags = { reentry: isReentry(date, days), badSleep: !!day.badSleep };
  const next = nextUnitAfter(profile, date, ctx);
  const tomorrowUnit = next && next.date === addDays(date, 1) ? next.unit : undefined;
  const shiftPlan = profile.wakeNow && profile.wakeShiftStart ? wakeShiftPlan(profile.wakeShiftStart, profile.wakeNow, profile.wakeTraining) : [];
  const shiftTarget = wakeShiftTarget(shiftPlan, date);
  const inShift = shiftTarget !== undefined && date <= shiftPlan[shiftPlan.length - 1].date && diffDays(date, profile.week1) < 0;
  const wakeTarget = inShift ? shiftTarget : unit ? profile.wakeTraining : profile.wakeOther;
  const total = totalWeeks(profile);
  const tip = TIPS[Math.abs(diffDays(date, '2027-01-01')) % TIPS.length];

  const subtitle = [
    WEEKDAY_NAMES[new Date(date + 'T12:00:00').getDay()],
    week > 0 && week <= total ? `Woche ${week}` : undefined,
    phase?.name,
    KIND_LABEL[kind] || undefined,
  ].filter(Boolean).join(' · ');

  // C an einem flexiblen Tag: „heute doch Ruhetag“ anbieten, wenn noch nichts eingetragen ist
  const cFlexible = kind === 'C' && profile.days.C.length > 1 && !ctx.hasC(date);
  const canSkipToRest = (kind === 'R' || kind === 'S') && day.skipC;

  const dayIds = unit ? exercisesForDay(unit, date, overrides, logs) : [];
  function renderCard(id: string, variant?: 'gym') {
    if (!unit || !phase) return null;
    const base = EXERCISES[id];
    const ex = effectiveExercise(id, settings.get(id))!;
    return (
      <ExerciseCard
        key={id} ex={ex} base={base} settings={settings.get(id)} plates={profile.plates} unit={unit} date={date} week={week} phase={phase}
        pr={prescribe(ex, phase, flags)} history={logs.filter((l) => l.exerciseId === id)} log={logs.find((l) => l.key === `${date}|${id}`)}
        pauseSec={75} onShowInfo={setInfo} onSwap={setSwap} variant={variant}
      />
    );
  }

  return (
    <div className="page">
      <header className="day-head">
        <div className="day-head-top">
          <ThemedLogo height={22} />
          {date !== today && <button type="button" className="chip" onClick={() => setDate(today)}>Heute</button>}
        </div>
        <div className="day-nav">
          <button type="button" className="nav-arrow" onClick={() => setDate(addDays(date, -1))} aria-label="Vorheriger Tag">‹</button>
          <div className="day-title">
            <h1>{formatDE(date)}</h1>
            <div className="day-sub">{subtitle}</div>
          </div>
          <button type="button" className="nav-arrow" onClick={() => setDate(addDays(date, 1))} aria-label="Nächster Tag">›</button>
        </div>
        {unit && <div className="unit-banner"><span className="unit-letter">{unit}</span>{UNIT_PLAN[unit].title}</div>}
        {phase?.deload && <div className="info red">Deload-Woche: 2 Sätze, ca. 40 % weniger Gewicht. Erholung ist Training.</div>}
        {flags.reentry && unit && <div className="info">Wiedereinstieg nach Krankheit: diese Woche nur 2 Sätze.</div>}
      </header>

      <CheckCard slot={dueCheck(profile, date, checks)} done={(id) => hasValues(checks.get(id))} date={date} onOpen={onOpenCheck} />

      {kind === 'OFF' && diffDays(date, profile.bookStart) < 0 && (
        <Card title="Noch vor dem Start">
          <p>Dein Buch beginnt am <b>{formatDE(profile.bookStart)}</b>, das erste Training ist in Woche 1 ab {formatDE(profile.week1)}.</p>
          <p className="big-count">noch {diffDays(profile.bookStart, date)} Tage</p>
        </Card>
      )}
      {kind === 'OFF' && diffDays(date, profile.goalDate) > 0 && (
        <Card title="Zieldatum erreicht">
          <p>Dein Plan lief bis zum {formatDE(profile.goalDate)}. Stark, dass du bis hierher geflogen bist!</p>
        </Card>
      )}

      {inShift && (
        <Card title="Umstellung Aufstehzeit">
          <p>Heute aufstehen um <b className="red-text">{shiftTarget}</b>. Alle 2 Tage 30 Min. früher – bis {profile.wakeTraining}.</p>
        </Card>
      )}

      {kind === 'PREP' && (
        <Card title="Vorbereitungstag">
          <ul className="plain">
            <li>Trainingssachen, Schloss und Wasserflasche bereitlegen.</li>
            <li>Gym-Weg und Öffnungszeiten checken, Geräte anschauen.</li>
            <li>Eiweiß-Frühstück für den ersten Trainingstag einplanen.</li>
            <li>Startgewicht und Maße notieren.</li>
          </ul>
        </Card>
      )}

      {unit && phase && (
        <>
          {cFlexible && (
            <button type="button" className="btn-outline" onClick={() => patch({ skipC: true })}>
              Heute Ruhetag – Einheit C an einem anderen Tag
            </button>
          )}

          {!day.sick && (
            <>
              <Card title="1 · Aufwärmen (10 Min.)">
                {WARMUP.map((w0) => {
                  // Aufwärmsätze: Zeichnung der ersten Übung des Tages
                  const first = dayIds[0] ? EXERCISES[dayIds[0]] : undefined;
                  const w = w0.id === 'aufwaermsatz' && first ? { ...w0, sketch: first.sketch, description: `${first.name}: ${w0.description}` } : w0;
                  const done = !!day.warmup?.[w.id];
                  return (
                    <div key={w.id} className={cls('mob', done && 'done')}>
                      <Sketch name={w.sketch} size={72} onClick={() => setInfo(w)} alt={`${w.name} – Details`} />
                      <div className="mob-text">
                        <div className="mob-name">{w.name} <span className="dose">{w.dose}</span></div>
                        <div className="gym">{w.gymName}</div>
                        <div className="mob-desc">{w.description}</div>
                      </div>
                      <label className={cls('mob-check', done && 'on')}>
                        <input type="checkbox" checked={done} onChange={(e) => patch({ warmup: { ...day.warmup, [w.id]: e.target.checked } })} />
                        <span>{done ? '✓' : ''}</span>
                      </label>
                    </div>
                  );
                })}
              </Card>

              <h2 className="section-title">2 · Krafttraining</h2>
              <p className="section-hint">Pausen 1,5–2,5 Min. · Tipp auf die Zeichnung für Details</p>
              <button type="button" className="btn-red gym-start" onClick={() => setGym(true)}>▶ Gym-Modus starten</button>
              {dayIds.map((id) => renderCard(id))}

              <Card title="3 · Stepper (15 Min.)">
                <ul className="plain small">
                  <li>locker bis mittel – Sprechen muss möglich sein</li>
                  <li><b>nicht auf die Griffe stützen</b></li>
                  {unit === 'A' && <li className="red-text">Heute nach dem Beintag: niedrigere Stufe</li>}
                </ul>
                <div className="row2">
                  <NumField label="Stufe" value={day.stepperLevel} onChange={(v) => patch({ stepperLevel: v })} decimal={false} className="big" />
                  <Check checked={!!day.stepperDone} onChange={(v) => patch({ stepperDone: v })}>15 Min. geschafft</Check>
                </div>
              </Card>
            </>
          )}
        </>
      )}

      {(kind === 'R' || kind === 'S' || kind === 'PREP') && (
        <Card title="Morgen-Mobility (ca. 8 Min.)">
          {MOBILITY.map((m) => (
            <div key={m.id} className={cls('mob', day.mobility?.[m.id] && 'done')}>
              <Sketch name={m.sketch} size={72} onClick={() => setInfo(m)} alt={`${m.name} – Details`} />
              <div className="mob-text">
                <div className="mob-name">{m.name} <span className="dose">{m.dose}</span></div>
                <div className="gym">{m.gymName}</div>
                <div className="mob-desc">{m.description}</div>
              </div>
              <label className={cls('mob-check', day.mobility?.[m.id] && 'on')}>
                <input type="checkbox" checked={!!day.mobility?.[m.id]} onChange={(e) => patch({ mobility: { ...day.mobility, [m.id]: e.target.checked } })} />
                <span>{day.mobility?.[m.id] ? '✓' : ''}</span>
              </label>
            </div>
          ))}
          <TimeField label="Geschafft um" value={day.mobilityDoneAt} onChange={(v) => patch({ mobilityDoneAt: v })} />
          {canSkipToRest && (
            <button type="button" className="btn-outline" onClick={() => patch({ skipC: false })}>Doch heute Einheit C trainieren</button>
          )}
        </Card>
      )}

      {kind !== 'OFF' && (
        <Card title="Tages-Tracking">
          <HealthImport date={date} today={today} day={day} onApply={patch} />
          <div className="grid2">
            <TimeField label="Aufgestanden um" hint={wakeTarget ? `Ziel ${wakeTarget}` : undefined} value={day.wokeAt} onChange={(v) => patch({ wokeAt: v })} />
            <NumField label="Gewicht morgens" unit="kg" value={day.weight} onChange={(v) => patch({ weight: v })} />
            <NumField label={`Schritte · Ziel ${fmtThousands(stepGoal(week))}`} value={day.steps} onChange={(v) => patch({ steps: v })} decimal={false} />
            <NumField label="Schlaf" unit="h" value={day.sleepH} onChange={(v) => patch({ sleepH: v })} />
          </div>
          {unit && (
            <div className="grid2">
              <NumField label="kcal (optional)" value={day.kcal} onChange={(v) => patch({ kcal: v })} decimal={false} />
              <NumField label="Eiweiß (optional)" unit="g" value={day.proteinG} onChange={(v) => patch({ proteinG: v })} decimal={false} />
            </div>
          )}
          {!unit && (
            <>
              <div className="field-label">Energie</div>
              <Segments options={[1, 2, 3, 4, 5]} value={day.energy} onChange={(v) => patch({ energy: v })} />
              <Check checked={!!day.proteinOk} onChange={(v) => patch({ proteinOk: v })}>Eiweiß-Ziel erreicht{profile.protein ? ` (${profile.protein} g)` : ''}</Check>
              <Check checked={!!day.bedOk} onChange={(v) => patch({ bedOk: v })}>Im Bett um {profile.bedTime}</Check>
              <div className="grid2">
                <NumField label="kcal (optional)" value={day.kcal} onChange={(v) => patch({ kcal: v })} decimal={false} />
                <NumField label="Eiweiß (optional)" unit="g" value={day.proteinG} onChange={(v) => patch({ proteinG: v })} decimal={false} />
              </div>
              <label className="field">
                <span className="field-label">Notizen</span>
                <textarea rows={3} value={day.notes ?? ''} onChange={(e) => patch({ notes: e.target.value })} />
              </label>
            </>
          )}
        </Card>
      )}

      {kind === 'S' && (
        <Card title="Cardio (optional)">
          <Segments options={['Stepper', 'Spaziergang', 'Rad']} value={day.cardioType} onChange={(v) => patch({ cardioType: v })} />
          <NumField label="Dauer" unit="Min." value={day.cardioMin} onChange={(v) => patch({ cardioMin: v })} decimal={false} />
          <p className="muted small">Der Sonntags-Check-in mit Wochenschnitt, Maßen und Fotos kommt im nächsten Schritt (Etappe 3).</p>
        </Card>
      )}

      {kind !== 'OFF' && !unit && (
        <Card title="Fokus des Tages" className="tip">
          <p className="tip-text">{tip}</p>
        </Card>
      )}

      {tomorrowUnit && kind !== 'OFF' && (
        <Card title={`Morgen: Einheit ${tomorrowUnit}`}>
          <p className="muted">{UNIT_PLAN[tomorrowUnit].title} · Aufstehen {profile.wakeTraining}</p>
          <Check checked={!!day.bagPacked} onChange={(v) => patch({ bagPacked: v })}>Sporttasche gepackt</Check>
          <Check checked={!!day.breakfastReady} onChange={(v) => patch({ breakfastReady: v })}>Frühstück vorbereitet</Check>
        </Card>
      )}

      {gym && unit && (
        <GymMode
          titles={dayIds.map((id) => EXERCISES[id].name)}
          render={(i) => renderCard(dayIds[i], 'gym')}
          onClose={() => setGym(false)}
          done={
            <div className="gym-done">
              <div className="big-check">✓</div>
              <h2>Krafttraining geschafft!</h2>
              <p>Jetzt noch <b>15 Min. Stepper</b> – locker bis mittel, nicht auf die Griffe stützen{unit === 'A' ? ', heute niedrigere Stufe' : ''}.</p>
              <button type="button" className="btn-red" onClick={() => setGym(false)}>Zurück zur Tagesseite</button>
            </div>
          }
        />
      )}
      {swap && unit && <SwapPicker unit={unit} current={swap} overrides={overrides} onClose={() => setSwap(null)} />}
      {info && <InfoModal item={info} onClose={() => setInfo(null)} />}
    </div>
  );
}

function InfoModal({ item, onClose }: { item: Exercise | MobilityExercise | null; onClose: () => void }) {
  if (!item) return null;
  const isTraining = 'repMin' in item;
  return (
    <Modal open onClose={onClose} title={item.name}>
      <div className="info-sketch"><Sketch name={item.sketch} size={240} /></div>
      {MUSCLE_USE[item.id] && <MuscleMap use={MUSCLE_USE[item.id]} />}
      <div className="gym center">{item.gymName}</div>
      {isTraining ? (
        <>
          <p className="center"><b>{repText(item, item.sets)}</b> · Steigerung {item.step ? `${String(item.step).replace('.', ',')} kg` : 'über Wiederholungen'}</p>
          <p><b>Trainiert:</b> {item.muscles} · {EQUIPMENT_LABEL[item.equipment]}</p>
          <p><b>Darauf achten:</b> {item.cue}</p>
          {item.mode === 'assisted' && <p className="hint">Bei der Klimmzug-Maschine trägst du das Gegengewicht ein. Weniger kg = schwerer = Fortschritt.</p>}
        </>
      ) : (
        <>
          <p className="center"><b>{item.dose}</b></p>
          <p>{item.description}</p>
        </>
      )}
      <p className="muted small">Mehr Übungen und Tauschen: Reiter „Übungen“.</p>
    </Modal>
  );
}

export type { Unit };

function CheckCard({ slot, done, date, onOpen }: { slot?: CheckSlot; done: (id: string) => boolean; date: ISODate; onOpen: (s: CheckSlot) => void }) {
  if (!slot) return null;
  const isDone = done(slot.id);
  const parts = KIND_PARTS[slot.kind];
  const what = parts.bellyOnly
    ? 'Nur den Bauchumfang messen – dauert 1 Minute.'
    : parts.fitness
      ? 'Gewicht, 6 Maße, 3 Fotos, kurzer Fitness-Test und wie du dich fühlst. Dauert etwa 20 Minuten.'
      : 'Gewicht, 6 Maße und 3 Fotos. Dauert etwa 10 Minuten.';
  const when = slot.date === date ? 'Heute' : slot.date > date ? `Am ${formatDE(slot.date)}` : `Seit ${formatDE(slot.date)} fällig`;
  return (
    <section className={cls('card check-card', isDone && 'done')}>
      <div className="card-head"><h3>{isDone ? '✓ ' : ''}{KIND_TITLE[slot.kind]}</h3></div>
      {isDone ? <p className="small">Erledigt – stark! Du kannst die Werte jederzeit ansehen oder ändern.</p> : (
        <>
          <p className="small"><b>{when}:</b> {what}</p>
          {slot.kind === 'start' && <p className="small muted">Am besten vor dem ersten Training, morgens nüchtern. Du brauchst ein Maßband.</p>}
        </>
      )}
      <button type="button" className={isDone ? 'btn-outline' : 'btn-red'} onClick={() => onOpen(slot)}>{isDone ? 'Ansehen' : 'Messung eintragen'}</button>
    </section>
  );
}
