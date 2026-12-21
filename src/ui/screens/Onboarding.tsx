import { useEffect, useState } from 'react';
import { addDays, diffDays, formatDE, mondayOf, todayISO, WEEKDAY_NAMES, WEEKDAY_SHORT, weekday } from '../../domain/dates';
import { nutritionGoals } from '../../domain/nutrition';
import { buildPhases, totalWeeks } from '../../domain/plan';
import type { Profile } from '../../domain/types';
import { db } from '../../data/db';
import { NumField, Segments, ThemedLogo, TimeField } from '../components/basics';
import { cls } from '../util';
import { HomeScreenHint } from '../components/HomeScreenHint';

const DRAFT_KEY = 'fly-onboarding-draft';

function loadDraft(): { step: number; d: Draft } | undefined {
  try {
    const raw = localStorage.getItem(DRAFT_KEY);
    return raw ? JSON.parse(raw) : undefined;
  } catch {
    return undefined;
  }
}

type Draft = Partial<Profile>;

function defaults(): Draft {
  const t = todayISO();
  const monday = addDays(mondayOf(t), 7);
  return {
    sex: 'm', bookStart: t, week1: monday, days: { A: 2, B: 3, C: [5, 6] },
    wakeTraining: '05:45', wakeOther: '06:45', bedTime: '22:00', wakeShiftStart: addDays(t, 1),
  };
}

const STEPS = ['Willkommen', 'Gesundheit', 'Über dich', 'Dein Ziel', 'Dein Plan', 'Rhythmus', 'Warum', 'Fertig'];

export function Onboarding({ existing, onDone }: { existing?: Profile; onDone: () => void }) {
  // Zwischenstand merken, damit nichts verloren geht, wenn die App mittendrin geschlossen wird
  const [step, setStep] = useState(() => (existing ? 2 : loadDraft()?.step ?? 0));
  const [d, setD] = useState<Draft>(() => existing ?? { ...defaults(), ...loadDraft()?.d });
  useEffect(() => {
    if (existing) return;
    try {
      localStorage.setItem(DRAFT_KEY, JSON.stringify({ step, d }));
    } catch {
      /* Speicher nicht verfügbar */
    }
  }, [step, d, existing]);
  const set = (p: Draft) => setD((x) => ({ ...x, ...p }));

  const bodyOk = !!(d.sex && d.age && d.heightCm && d.startWeight);
  const goalOk = !!(d.goalWeight && d.goalDate && d.startWeight && d.goalWeight < d.startWeight + 30);
  const planOk = !!(d.bookStart && d.week1 && d.goalDate && diffDays(d.goalDate, d.week1) >= 6 && d.days && d.days.C.length > 0);
  const canNext = [true, true, bodyOk, goalOk, planOk, !!(d.wakeTraining && d.wakeOther && d.bedTime), true, true][step];

  const weeks = d.week1 && d.goalDate ? totalWeeks({ week1: d.week1, goalDate: d.goalDate }) : 0;
  const perWeek = d.startWeight && d.goalWeight && weeks ? (d.startWeight - d.goalWeight) / weeks : 0;
  const nut = bodyOk && d.goalWeight ? nutritionGoals({ sex: d.sex!, age: d.age!, heightCm: d.heightCm!, weightKg: d.startWeight!, goalWeightKg: d.goalWeight }) : undefined;

  async function finish() {
    const p: Profile = {
      ...(d as Profile),
      id: 'me',
      healthNoteSeen: true,
      kcal: d.kcal ?? nut?.kcal,
      protein: d.protein ?? nut?.protein,
      fat: d.fat ?? nut?.fat,
      carbs: d.carbs ?? nut?.carbs,
      createdAt: existing?.createdAt ?? Date.now(),
    };
    await db.profile.put(p);
    const saved = await db.profile.get('me');
    if (!saved) {
      alert('Speichern hat nicht geklappt. Bist du im privaten Modus von Safari? Dann bitte normal öffnen.');
      return;
    }
    try {
      localStorage.removeItem(DRAFT_KEY);
    } catch {
      /* egal */
    }
    onDone();
  }

  const C = d.days?.C ?? [];
  const usedAB = [d.days?.A, d.days?.B];

  return (
    <div className="onb">
      <div className="onb-progress">{STEPS.map((s, i) => <span key={s} className={cls(i <= step && 'on')} />)}</div>
      <div className="onb-body">
        {step === 0 && (
          <div className="welcome">
            <ThemedLogo height={72} />
            <h1 className="caps">Projekt Fliegen</h1>
            <p>Dein Trainings- und Gewohnheitsbuch. Jeder Tag eine Seite: Gerät, Skizze, Zahl eintragen, fertig.</p>
            <p className="muted">Alles bleibt auf deinem iPhone. Kein Konto, keine Cloud – funktioniert auch offline.</p>
            <HomeScreenHint />
          </div>
        )}
        {step === 1 && (
          <div>
            <h2>Kurzer Gesundheits-Check</h2>
            <p>Wenn du nach längerer Pause wieder einsteigst, mehr Gewicht mitbringst oder 35 Jahre oder älter bist, ist ein kurzer Check beim Hausarzt sinnvoll – vor allem der <b>Blutdruck</b>.</p>
            <p className="muted">Das ist eine Empfehlung, keine Pflicht. Die App stellt keine Diagnosen.</p>
          </div>
        )}
        {step === 2 && (
          <div>
            <h2>Über dich</h2>
            <label className="field"><span className="field-label">Name (optional, nur fürs Deckblatt)</span>
              <span className="field-input"><input type="text" value={d.name ?? ''} onChange={(e) => set({ name: e.target.value || undefined })} /></span></label>
            <div className="field-label">Geschlecht (für die Kalorienberechnung)</div>
            <Segments options={['m', 'w'] as ('m' | 'w')[]} value={d.sex} onChange={(v) => set({ sex: v ?? d.sex })} render={(v) => (v === 'm' ? 'männlich' : 'weiblich')} />
            <div className="grid2">
              <NumField label="Alter" unit="Jahre" value={d.age} onChange={(v) => set({ age: v })} decimal={false} />
              <NumField label="Größe" unit="cm" value={d.heightCm} onChange={(v) => set({ heightCm: v })} decimal={false} />
            </div>
            <NumField label="Startgewicht" unit="kg" value={d.startWeight} onChange={(v) => set({ startWeight: v })} className="big" />
          </div>
        )}
        {step === 3 && (
          <div>
            <h2>Dein Ziel</h2>
            <NumField label="Zielgewicht" unit="kg" value={d.goalWeight} onChange={(v) => set({ goalWeight: v })} className="big" />
            <label className="field"><span className="field-label">Zieldatum</span>
              <span className="field-input"><input type="date" value={d.goalDate ?? ''} onChange={(e) => set({ goalDate: e.target.value || undefined })} /></span></label>
            {goalOk && weeks > 0 && (
              <div className="summary-box">
                <div><b>{weeks} Wochen</b> ab Trainingsstart</div>
                <div><b>{perWeek.toFixed(2).replace('.', ',')} kg</b> pro Woche</div>
                {perWeek > (d.startWeight ?? 100) * 0.01 && <div className="red-text">Das ist sehr schnell. Gesund sind etwa 0,5–1 % des Körpergewichts pro Woche.</div>}
              </div>
            )}
          </div>
        )}
        {step === 4 && (
          <div>
            <h2>Dein Plan</h2>
            <label className="field"><span className="field-label">Buchstart (erster Tag im Buch)</span>
              <span className="field-input"><input type="date" value={d.bookStart ?? ''} onChange={(e) => set({ bookStart: e.target.value || undefined })} /></span></label>
            <label className="field"><span className="field-label">Trainingsstart – Woche 1 beginnt am Montag</span>
              <span className="field-input"><input type="date" value={d.week1 ?? ''} onChange={(e) => e.target.value && set({ week1: mondayOf(e.target.value) })} /></span></label>
            {d.week1 && <p className="muted small">Woche 1 beginnt am {WEEKDAY_NAMES[weekday(d.week1)]}, {formatDE(d.week1)}.</p>}
            <div className="field-label">Einheit A</div>
            <DayPicker value={d.days?.A} onChange={(v) => set({ days: { ...d.days!, A: v } })} disabled={[d.days?.B, ...C]} />
            <div className="field-label">Einheit B</div>
            <DayPicker value={d.days?.B} onChange={(v) => set({ days: { ...d.days!, B: v } })} disabled={[d.days?.A, ...C]} />
            <div className="field-label">Einheit C – ein oder zwei Tage (flexibel)</div>
            <div className="segments">
              {[1, 2, 3, 4, 5, 6, 0].map((wd) => (
                <button key={wd} type="button" disabled={usedAB.includes(wd)} className={cls('seg', C.includes(wd) && 'on')}
                  onClick={() => set({ days: { ...d.days!, C: C.includes(wd) ? C.filter((x) => x !== wd) : [...C, wd].slice(-2) } })}>
                  {WEEKDAY_SHORT[wd]}
                </button>
              ))}
            </div>
            <p className="muted small">Bei zwei C-Tagen zeigt die App beide als „C möglich“. Sobald du an einem trainierst, wird der andere zum Ruhetag.</p>
            {weeks > 0 && <p className="small">Plan: <b>{weeks} Wochen</b>, davon {buildPhases(weeks).filter((p) => p.deload).length} Deload-Wochen.</p>}
          </div>
        )}
        {step === 5 && (
          <div>
            <h2>Dein Rhythmus</h2>
            <div className="grid2">
              <TimeField label="Aufstehen Trainingstag" value={d.wakeTraining} onChange={(v) => set({ wakeTraining: v })} />
              <TimeField label="Aufstehen andere Tage" value={d.wakeOther} onChange={(v) => set({ wakeOther: v })} />
            </div>
            <TimeField label="Ins Bett" value={d.bedTime} onChange={(v) => set({ bedTime: v })} />
            <h3>Umstellung (optional)</h3>
            <p className="small">Wann stehst du im Moment auf? Die App plant dann: alle 2 Tage 30 Min. früher, bis {d.wakeTraining}.</p>
            <div className="grid2">
              <TimeField label="Aufstehen jetzt" value={d.wakeNow} onChange={(v) => set({ wakeNow: v })} />
              <label className="field"><span className="field-label">Umstellung ab</span>
                <span className="field-input"><input type="date" value={d.wakeShiftStart ?? ''} onChange={(e) => set({ wakeShiftStart: e.target.value || undefined })} /></span></label>
            </div>
          </div>
        )}
        {step === 6 && (
          <div>
            <h2>Warum machst du das?</h2>
            <p className="muted">Schreib es für dich auf. An schweren Tagen liest du es wieder.</p>
            <textarea rows={6} value={d.why ?? ''} onChange={(e) => set({ why: e.target.value })} placeholder="Ich mache das, weil …" />
          </div>
        )}
        {step === 7 && (
          <div>
            <h2>Dein Buch ist bereit</h2>
            <div className="summary-box">
              <div>Start <b>{d.startWeight} kg</b> → Ziel <b>{d.goalWeight} kg</b> am <b>{d.goalDate && formatDE(d.goalDate)}</b></div>
              <div>{weeks} Wochen · {perWeek.toFixed(2).replace('.', ',')} kg pro Woche</div>
              <div>Training: A {WEEKDAY_SHORT[d.days!.A]} · B {WEEKDAY_SHORT[d.days!.B]} · C {C.map((x) => WEEKDAY_SHORT[x]).join(' oder ')}</div>
              {nut && (
                <div>Ernährung: <b>{(d.kcal ?? nut.kcal).toLocaleString('de-DE')} kcal</b> · Eiweiß {d.protein ?? nut.protein} g · Fett {d.fat ?? nut.fat} g · KH {d.carbs ?? nut.carbs} g</div>
              )}
            </div>
            {existing && nut && (d.kcal !== nut.kcal || d.protein !== nut.protein) && (
              <button type="button" className="btn-outline" onClick={() => set({ kcal: nut.kcal, protein: nut.protein, fat: nut.fat, carbs: nut.carbs })}>
                Ernährung neu berechnen ({nut.kcal.toLocaleString('de-DE')} kcal, {nut.protein} g Eiweiß)
              </button>
            )}
            <p className="muted small">Alles lässt sich später unter „Mehr“ ändern.</p>
          </div>
        )}
      </div>
      <div className="onb-actions">
        {step > 0 && <button type="button" className="btn-outline" onClick={() => setStep(step - 1)}>Zurück</button>}
        {existing && step < 7 && <button type="button" className="btn-outline" onClick={onDone}>Abbrechen</button>}
        {step < 7 ? (
          <button type="button" className="btn-red" disabled={!canNext} onClick={() => setStep(step + 1)}>
            {step === 0 ? "Los geht's" : step === 1 ? 'Verstanden' : 'Weiter'}
          </button>
        ) : (
          <button type="button" className="btn-red" onClick={finish}>{existing ? 'Speichern' : 'Buch anlegen'}</button>
        )}
      </div>
    </div>
  );
}

function DayPicker({ value, onChange, disabled }: { value?: number; onChange: (v: number) => void; disabled: (number | undefined)[] }) {
  return (
    <div className="segments">
      {[1, 2, 3, 4, 5, 6, 0].map((wd) => (
        <button key={wd} type="button" disabled={disabled.includes(wd)} className={cls('seg', value === wd && 'on')} onClick={() => onChange(wd)}>
          {WEEKDAY_SHORT[wd]}
        </button>
      ))}
    </div>
  );
}
