import { Fragment } from 'react';
import { formatDE, todayISO, WEEKDAY_SHORT } from '../../domain/dates';
import { bmi, hasValues, KIND_TITLE, MEASURES, nextCheck, waistToHeight, type CheckSlot } from '../../domain/checkins';
import { nutritionGoals } from '../../domain/nutrition';
import { phaseFor, totalWeeks, weekNumber } from '../../domain/plan';
import { fmt } from '../../domain/progression';
import { dailySeries, weeklyAverages } from '../../domain/stats';
import type { Check, DayLog, Profile as P } from '../../domain/types';
import { db } from '../../data/db';
import { Card, NumField, Segments, TimeField } from '../components/basics';
import { BackupReminder } from '../components/Saving';

const n1 = (v: number) => fmt(Math.round(v * 10) / 10);

export function Profile({ profile, days, checks, onEditPlan, onBeforeAfter, onOpenCheck }: {
  profile: P; days: Map<string, DayLog>; checks: Map<string, Check>; onEditPlan: () => void; onBeforeAfter: () => void; onOpenCheck: (s: CheckSlot) => void;
}) {
  const today = todayISO();
  const upd = (p: Partial<P>) => db.profile.update('me', p);
  const weeks = weeklyAverages(dailySeries([...days.values()], (d) => d.weight));
  const now = weeks[weeks.length - 1]?.avg;
  const total = totalWeeks(profile);
  const week = weekNumber(profile, today);
  const phase = phaseFor(profile, today);
  const lost = now !== undefined ? profile.startWeight - now : 0;
  const pct = Math.max(0, Math.min(100, Math.round((lost / (profile.startWeight - profile.goalWeight || 1)) * 100)));
  const start = checks.get('start');
  const all = [...checks.values()].sort((a, b) => (a.date < b.date ? -1 : 1));
  const latestOf = (k: keyof Check) => [...all].reverse().find((c) => typeof c[k] === 'number')?.[k] as number | undefined;
  const next = nextCheck(profile, today, checks);
  const nut = nutritionGoals({ sex: profile.sex, age: profile.age, heightCm: profile.heightCm, weightKg: now ?? profile.startWeight, goalWeightKg: profile.goalWeight });
  const initials = (profile.name ?? 'Ich').split(/\s+/).map((x) => x[0]).join('').slice(0, 2).toUpperCase();

  return (
    <div className="page">
      <header className="profile-head">
        <div className="avatar">{initials}</div>
        <div>
          <h1 className="page-title">{profile.name || 'Mein Profil'}</h1>
          <div className="muted">
            {week >= 1 && week <= total ? `Woche ${week} von ${total}${phase ? ` · ${phase.name}` : ''}` : week < 1 ? `Start am ${formatDE(profile.week1, false)}` : 'Plan abgeschlossen'}
          </div>
        </div>
      </header>
      <p className="autosave-note">✓ Alles hier wird automatisch gespeichert, sobald du etwas änderst.</p>

      <section className="card goal-card">
        <div className="goal-nums">
          <div><span className="muted small">Start</span><b>{n1(profile.startWeight)} kg</b></div>
          <div className="center"><span className="muted small">Jetzt (Wochenschnitt)</span><b className="goal-now">{now !== undefined ? `${n1(now)} kg` : '–'}</b></div>
          <div className="right"><span className="muted small">Ziel</span><b>{n1(profile.goalWeight)} kg</b></div>
        </div>
        <div className="goal-bar" role="progressbar" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100} aria-label="Fortschritt zum Zielgewicht">
          <span style={{ width: `${pct}%` }} />
        </div>
        <div className="muted small">{now !== undefined ? `${pct} % geschafft · ${lost >= 0 ? '−' : '+'}${n1(Math.abs(lost))} kg seit Start · Ziel am ${formatDE(profile.goalDate)}` : `Trag morgens dein Gewicht auf der Tagesseite ein. Ziel am ${formatDE(profile.goalDate)}.`}</div>
      </section>

      <BackupReminder profile={profile} checks={all} />

      <button type="button" className="menu-item" onClick={onBeforeAfter}>
        <span className="menu-icon">⇆</span>
        <span><b>Vorher / Nachher</b><span className="muted small"> · Maße, Fotos, Fitness-Test, Vergleich</span></span>
        <span className="menu-arrow">›</span>
      </button>
      {next && (
        <button type="button" className="menu-item" onClick={() => onOpenCheck(next)}>
          <span className="menu-icon">✎</span>
          <span><b>{hasValues(checks.get(next.id)) ? '' : 'Nächste Messung: '}{KIND_TITLE[next.kind]}</b><span className="muted small"> · {formatDE(next.date)}</span></span>
          <span className="menu-arrow">›</span>
        </button>
      )}

      <Card title="Körper">
        <div className="kv">
          <span>BMI</span><b>{n1(bmi(profile.startWeight, profile.heightCm))}{now !== undefined && <> → {n1(bmi(now, profile.heightCm))}</>}</b>
          {start?.waist !== undefined && <><span>Taille ÷ Größe</span><b>{waistToHeight(start.waist, profile.heightCm).toFixed(2).replace('.', ',')}{latestOf('waist') !== start.waist && latestOf('waist') !== undefined && <> → {waistToHeight(latestOf('waist')!, profile.heightCm).toFixed(2).replace('.', ',')}</>} <span className="muted small">(gesund: unter 0,5)</span></b></>}
          {MEASURES.filter((m) => m.num).map((m) => {
            const s = start?.[m.key];
            const l = latestOf(m.key);
            if (s === undefined && l === undefined) return null;
            return (
              <Fragment key={m.key}>
                <span>{m.label}</span>
                <b>{s !== undefined ? `${n1(s)} cm` : '–'}{l !== undefined && l !== s && <> → {n1(l)} cm{s !== undefined && <span className="muted"> ({l > s ? '+' : '−'}{n1(Math.abs(l - s))})</span>}</>}</b>
              </Fragment>
            );
          })}
        </div>
        {!hasValues(start) && <p className="muted small">Deine Maße erscheinen hier nach der Start-Messung.</p>}
      </Card>

      <Card title="Über dich">
        <label className="field"><span className="field-label">Name</span>
          <span className="field-input"><input type="text" value={profile.name ?? ''} onChange={(e) => upd({ name: e.target.value || undefined })} /></span></label>
        <div className="field-label">Geschlecht</div>
        <Segments options={['m', 'w'] as ('m' | 'w')[]} value={profile.sex} onChange={(v) => v && upd({ sex: v })} render={(v) => (v === 'm' ? 'männlich' : 'weiblich')} />
        <div className="grid2">
          <NumField label="Alter" unit="Jahre" decimal={false} value={profile.age} onChange={(v) => v && upd({ age: v })} />
          <NumField label="Größe" unit="cm" decimal={false} value={profile.heightCm} onChange={(v) => v && upd({ heightCm: v })} />
        </div>
      </Card>

      <Card title="Ziel">
        <div className="grid2">
          <NumField label="Startgewicht" unit="kg" value={profile.startWeight} onChange={(v) => v && upd({ startWeight: v })} />
          <NumField label="Zielgewicht" unit="kg" value={profile.goalWeight} onChange={(v) => v && upd({ goalWeight: v })} />
        </div>
        <label className="field"><span className="field-label">Zieldatum</span>
          <span className="field-input"><input type="date" value={profile.goalDate} min={profile.week1} onChange={(e) => e.target.value && e.target.value > profile.week1 && upd({ goalDate: e.target.value })} /></span></label>
        <label className="field"><span className="field-label">Warum ich das mache</span>
          <textarea className="notes" rows={3} value={profile.why ?? ''} placeholder="Dein persönlicher Grund – liest du, wenn es schwer wird." onChange={(e) => upd({ why: e.target.value || undefined })} /></label>
      </Card>

      <Card title="Plan" right={<button type="button" className="chip" onClick={onEditPlan}>Ändern</button>}>
        <div className="kv">
          <span>Buchstart</span><b>{formatDE(profile.bookStart)}</b>
          <span>Woche 1</span><b>ab {formatDE(profile.week1)} · {total} Wochen</b>
          <span>Training</span><b>A {WEEKDAY_SHORT[profile.days.A]} · B {WEEKDAY_SHORT[profile.days.B]} · C {profile.days.C.map((d) => WEEKDAY_SHORT[d]).join('/')}</b>
        </div>
        <p className="muted small">Trainingstage und Starttermin änderst du über „Ändern“ – das ordnet den ganzen Plan neu.</p>
      </Card>

      <Card title="Rhythmus">
        <div className="grid2">
          <TimeField label="Aufstehen (Training)" value={profile.wakeTraining} onChange={(v) => v && upd({ wakeTraining: v })} />
          <TimeField label="Aufstehen (sonst)" value={profile.wakeOther} onChange={(v) => v && upd({ wakeOther: v })} />
        </div>
        <TimeField label="Ins Bett" value={profile.bedTime} onChange={(v) => v && upd({ bedTime: v })} />
      </Card>

      <Card title="Ernährung pro Tag">
        <div className="grid2">
          <NumField label="Kalorien" unit="kcal" value={profile.kcal} onChange={(v) => upd({ kcal: v })} decimal={false} />
          <NumField label="Eiweiß" unit="g" value={profile.protein} onChange={(v) => upd({ protein: v })} decimal={false} />
          <NumField label="Fett" unit="g" value={profile.fat} onChange={(v) => upd({ fat: v })} decimal={false} />
          <NumField label="Kohlenhydrate" unit="g" value={profile.carbs} onChange={(v) => upd({ carbs: v })} decimal={false} />
        </div>
        {nut.kcal !== profile.kcal && (
          <button type="button" className="btn-outline" onClick={() => upd({ kcal: nut.kcal, protein: nut.protein, fat: nut.fat, carbs: nut.carbs })}>
            Neu berechnen mit {now !== undefined ? 'aktuellem' : 'Start-'}Gewicht ({fmt(nut.kcal)} kcal)
          </button>
        )}
        <p className="muted small">Berechnet nach Mifflin-St Jeor × 1,45 − 450 kcal. Eiweiß 1,8 g pro kg Zielgewicht. Du kannst die Werte frei ändern.</p>
      </Card>
    </div>
  );
}
