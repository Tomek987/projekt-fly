import { describe, expect, it } from 'vitest';
import { EXERCISES, UNIT_PLAN } from '../content/exercises';
import { addDays, weekday } from './dates';
import { stepGoal, wakeShiftPlan, wakeShiftTarget } from './habits';
import { calorieAdvice, nutritionGoals } from './nutrition';
import { buildPhases, dayKind, nextUnitAfter, phaseFor, prescribe, totalWeeks, weekNumber } from './plan';
import { lastTime, suggestDecision, suggestToday } from './progression';
import type { ExerciseLog, Profile } from './types';

const profile: Profile = {
  id: 'me', sex: 'm', age: 39, heightCm: 183, startWeight: 100, goalWeight: 90,
  goalDate: '2027-07-01', bookStart: '2027-01-01', week1: '2027-01-04',
  days: { A: 2, B: 3, C: [5, 6] }, wakeTraining: '05:45', wakeOther: '06:45', bedTime: '22:00', createdAt: 0,
};

function log(date: string, exerciseId: string, sets: [number, number][], extra: Partial<ExerciseLog> = {}): ExerciseLog {
  const ex = EXERCISES[exerciseId];
  const l: ExerciseLog = {
    key: `${date}|${exerciseId}`, date, exerciseId, unit: 'A', week: weekNumber(profile, date),
    deload: !!phaseFor(profile, date)?.deload, sets: sets.map(([kg, reps]) => ({ kg, reps })), ...extra,
  };
  l.suggested = suggestDecision(ex, l);
  return l;
}

describe('Datum und Wochen', () => {
  it('04.01.2027 ist ein Montag, 05.01.2027 ein Dienstag', () => {
    expect(weekday('2027-01-04')).toBe(1);
    expect(weekday('2027-01-05')).toBe(2);
  });
  it('26 Wochen bis 01.07.2027', () => {
    expect(totalWeeks(profile)).toBe(26);
  });
  it('Phasen entsprechen dem Plan', () => {
    const ph = buildPhases(26);
    const name = (w: number) => ph[w - 1].key;
    expect([1, 2, 3].map(name)).toEqual(['einstieg', 'einstieg', 'einstieg']);
    expect([4, 8].map(name)).toEqual(['block', 'block']);
    expect([9, 13, 20].map(name)).toEqual(['deload', 'deload', 'deload']);
    expect([10, 12, 14, 19].map(name)).toEqual(['block', 'block', 'block', 'block']);
    expect([21, 26].map(name)).toEqual(['endspurt', 'endspurt']);
    expect(ph).toHaveLength(26);
  });
  it('Phasen funktionieren auch für andere Planlängen', () => {
    for (const n of [1, 4, 8, 12, 20, 30, 52]) {
      const ph = buildPhases(n);
      expect(ph).toHaveLength(n);
      expect(ph[n - 1].deload).toBe(false);
    }
  });
});

describe('Abnahme: 05.01.2027', () => {
  it('Dienstag · Woche 1 · Einstieg · Einheit A, 6 Übungen, 2 Sätze, Reserve 3', () => {
    const d = '2027-01-05';
    expect(dayKind(profile, d)).toBe('A');
    expect(weekNumber(profile, d)).toBe(1);
    const ph = phaseFor(profile, d)!;
    expect(ph.name).toBe('Einstieg');
    expect(UNIT_PLAN.A.exercises).toHaveLength(6);
    const pr = prescribe(EXERCISES.hipthrust, ph);
    expect(pr.sets).toBe(2);
    expect(pr.locked).toBe(1);
    expect(pr.lockedReason).toBe('ab Woche 4');
    expect(pr.rir).toBe('3');
  });
  it('01.–03.01. sind Vorbereitungstage, Montag 04.01. ist Ruhetag', () => {
    expect(dayKind(profile, '2027-01-01')).toBe('PREP');
    expect(dayKind(profile, '2027-01-03')).toBe('PREP');
    expect(dayKind(profile, '2027-01-04')).toBe('R');
    expect(dayKind(profile, '2027-01-10')).toBe('S');
  });
});

describe('Steigerung', () => {
  it('3 × 12 bei Po-Heben mit 60 kg → nächste A-Einheit 65 kg', () => {
    const h = [log('2027-01-26', 'hipthrust', [[60, 12], [60, 12], [60, 12]])];
    expect(h[0].suggested).toBe('up');
    expect(suggestToday(EXERCISES.hipthrust, h, '2027-02-02', false).kg).toBe(65);
  });
  it('Oberkörper +2,5 kg', () => {
    const h = [log('2027-01-26', 'latzug', [[40, 12], [40, 12], [40, 13]])];
    expect(suggestToday(EXERCISES.latzug, h, '2027-02-02', false).kg).toBe(42.5);
  });
  it('im Zielbereich → gleiches Gewicht', () => {
    const h = [log('2027-01-26', 'hipthrust', [[60, 12], [60, 10], [60, 9]])];
    expect(h[0].suggested).toBe('same');
    expect(suggestToday(EXERCISES.hipthrust, h, '2027-02-02', false).kg).toBe(60);
  });
  it('unter der unteren Zahl oder Technik nicht sauber → weniger', () => {
    expect(suggestDecision(EXERCISES.hipthrust, { sets: [{ kg: 60, reps: 12 }, { kg: 60, reps: 7 }] })).toBe('down');
    expect(suggestDecision(EXERCISES.hipthrust, { sets: [{ kg: 60, reps: 12 }, { kg: 60, reps: 12 }], techniqueBad: true })).toBe('down');
    const h = [log('2027-01-26', 'hipthrust', [[60, 6], [60, 6]])];
    expect(suggestToday(EXERCISES.hipthrust, h, '2027-02-02', false).kg).toBe(55);
  });
  it('Nutzer kann den Vorschlag überschreiben', () => {
    const h = [log('2027-01-26', 'hipthrust', [[60, 12], [60, 12], [60, 12]], { decision: 'same' })];
    expect(suggestToday(EXERCISES.hipthrust, h, '2027-02-02', false).kg).toBe(60);
  });
  it('Klimmzug-Maschine: ↑ heißt weniger Unterstützung', () => {
    const h = [log('2027-01-29', 'klimmzug-maschine', [[30, 10], [30, 10], [30, 10]])];
    expect(suggestToday(EXERCISES['klimmzug-maschine'], h, '2027-02-05', false).kg).toBe(27.5);
  });
  it('Deload-Woche 9: ca. 60 % des letzten Gewichts, gerundet', () => {
    const d = '2027-03-02'; // Di in Woche 9
    expect(weekNumber(profile, d)).toBe(9);
    const ph = phaseFor(profile, d)!;
    expect(ph.deload).toBe(true);
    expect(prescribe(EXERCISES.hipthrust, ph).sets).toBe(2);
    const h = [log('2027-02-23', 'hipthrust', [[100, 12], [100, 12], [100, 12]])];
    expect(suggestToday(EXERCISES.hipthrust, h, d, true).kg).toBe(60);
    const h2 = [log('2027-02-23', 'hipthrust', [[60, 10], [60, 10], [60, 10]])];
    expect(suggestToday(EXERCISES.hipthrust, h2, d, true).kg).toBe(35); // 36 → 35
  });
  it('nach dem Deload geht es mit dem Arbeitsgewicht von vorher weiter', () => {
    const h = [
      log('2027-02-23', 'hipthrust', [[100, 12], [100, 12], [100, 12]]),
      log('2027-03-02', 'hipthrust', [[60, 12], [60, 12]]),
    ];
    expect(h[1].deload).toBe(true);
    expect(suggestToday(EXERCISES.hipthrust, h, '2027-03-09', false).kg).toBe(105);
  });
  it('verpasstes Training: „Letztes Mal“ ist die letzte tatsächlich gemachte Einheit', () => {
    const h = [
      log('2027-01-19', 'hipthrust', [[50, 12], [50, 12]]),
      { ...log('2027-01-26', 'hipthrust', []), sets: [] }, // verpasst / leer
    ];
    expect(lastTime(h, '2027-02-02')?.date).toBe('2027-01-19');
    expect(suggestToday(EXERCISES.hipthrust, h, '2027-02-02', false).kg).toBe(55);
  });
  it('Wiedereinstieg nach Krankheit und schlechter Schlaf', () => {
    const ph = phaseFor(profile, '2027-02-02')!;
    expect(prescribe(EXERCISES.hipthrust, ph).sets).toBe(3);
    expect(prescribe(EXERCISES.hipthrust, ph, { reentry: true }).sets).toBe(2);
    expect(prescribe(EXERCISES.hipthrust, ph, { badSleep: true }).rir).toBe('3');
  });
});

describe('Einheit C flexibel (Fr oder Sa)', () => {
  const fri = '2027-01-08';
  const sat = '2027-01-09';
  it('ohne Training sind Fr und Sa beide C', () => {
    expect(dayKind(profile, fri)).toBe('C');
    expect(dayKind(profile, sat)).toBe('C');
  });
  it('nach C am Freitag ist Samstag Ruhetag', () => {
    const ctx = { hasC: (d: string) => d === fri, skipC: () => false };
    expect(dayKind(profile, fri, ctx)).toBe('C');
    expect(dayKind(profile, sat, ctx)).toBe('R');
  });
  it('„Morgen: Einheit X“', () => {
    expect(nextUnitAfter(profile, '2027-01-04')).toEqual({ date: '2027-01-05', unit: 'A' });
    expect(nextUnitAfter(profile, '2027-01-07')).toEqual({ date: '2027-01-08', unit: 'C' });
  });
});

describe('Gewohnheiten', () => {
  it('Schrittziel', () => {
    expect([1, 2, 3, 4, 5, 11, 12, 20].map(stepGoal)).toEqual([5000, 5000, 6000, 6000, 7000, 10000, 10000, 10000]);
  });
  it('Umstellungsplan 21.12. 9:00 → 04.01. 5:45', () => {
    const plan = wakeShiftPlan('2026-12-21', '09:00', '05:45');
    expect(plan.map((p) => `${p.date} ${p.time}`)).toEqual([
      '2026-12-21 09:00', '2026-12-23 08:30', '2026-12-25 08:00', '2026-12-27 07:30',
      '2026-12-29 07:00', '2026-12-31 06:30', '2027-01-02 06:00', '2027-01-04 05:45',
    ]);
    expect(wakeShiftTarget(plan, '2026-12-22')).toBe('09:00');
    expect(wakeShiftTarget(plan, '2027-01-03')).toBe('06:00');
    expect(wakeShiftTarget(plan, '2026-12-20')).toBeUndefined();
  });
});

describe('Ernährung', () => {
  it('Beispielprofil ≈ 2.400 kcal, 75 g Fett', () => {
    const g = nutritionGoals({ sex: 'm', age: 39, heightCm: 183, weightKg: 100, goalWeightKg: 90 });
    expect(g.kcal).toBe(2400);
    expect(g.protein).toBe(162);
    expect(g.fat).toBe(75);
  });
  it('Kalorien-Anpassung', () => {
    expect(calorieAdvice([99, 98.5])).toBeUndefined();
    expect(calorieAdvice([99, 98.9, 98.8])?.delta).toBe(-150);
    expect(calorieAdvice([99, 98, 97.1])?.delta).toBe(150);
    expect(calorieAdvice([99, 98.5, 98.1])).toBeUndefined();
  });
});

it('Prinzip: Ziehen zu Drücken = 2 : 1, Po 3× pro Woche', () => {
  const all = Object.values(UNIT_PLAN).flatMap((u) => u.exercises.map((id) => EXERCISES[id]));
  const pull = all.filter((e) => e.pattern === 'ziehen').length;
  const push = all.filter((e) => e.pattern === 'druecken').length;
  expect(pull / push).toBe(2);
  for (const u of Object.values(UNIT_PLAN)) expect(u.exercises.some((id) => EXERCISES[id].pattern === 'po')).toBe(true);
  expect(addDays('2027-01-01', 3)).toBe('2027-01-04');
});

describe('2-für-2-Regel: 2× ↑ in Folge → Sprung in Prozent', async () => {
  const { suggestToday, jumpFor } = await import('./progression');
  const { EXERCISES } = await import('../content/exercises');
  const L = (date: string, id: string, kg: number, decision?: 'up' | 'same' | 'down', extra: Partial<import('./types').ExerciseLog> = {}): import('./types').ExerciseLog =>
    ({ key: date + id, date, exerciseId: id, unit: 'A', week: 1, deload: false, sets: [{ kg, reps: 12 }], decision, ...extra });
  it('1× ↑ → eine kleine Stufe', () => {
    const s = suggestToday(EXERCISES.beinpresse, [L('2027-01-05', 'beinpresse', 100, 'up')], '2027-01-12', false);
    expect(s.kg).toBe(105);
  });
  it('2× ↑ Beine → +10 %', () => {
    const h = [L('2027-01-05', 'beinpresse', 100, 'up'), L('2027-01-12', 'beinpresse', 105, 'up')];
    const s = suggestToday(EXERCISES.beinpresse, h, '2027-01-19', false);
    expect(s.kg).toBe(115); // 105 + 10,5 → auf 5er-Stufe gerundet = 10
    expect(s.note).toContain('+10 %');
  });
  it('2× ↑ Oberkörper → +5 %, mindestens eine Stufe', () => {
    const h = [L('2027-01-05', 'latzug', 40, 'up'), L('2027-01-12', 'latzug', 42.5, 'up')];
    expect(suggestToday(EXERCISES.latzug, h, '2027-01-19', false).kg).toBe(45); // 5 % von 42,5 = 2,1 → 2,5
    const big = [L('2027-01-05', 'latzug', 80, 'up'), L('2027-01-12', 'latzug', 80, 'up')];
    expect(suggestToday(EXERCISES.latzug, big, '2027-01-19', false).kg).toBe(85); // 5 % von 80 = 4 → auf 2,5er-Stufe gerundet = 5
  });
  it('kein Sprung bei Reserve 0, bei 3× ↑ nur eine Stufe, Deload zählt nicht mit', () => {
    const r0 = [L('2027-01-05', 'beinpresse', 100, 'up'), L('2027-01-12', 'beinpresse', 105, 'up', { rir: 0 })];
    expect(suggestToday(EXERCISES.beinpresse, r0, '2027-01-19', false).kg).toBe(110);
    const three = [L('2027-01-05', 'beinpresse', 100, 'up'), L('2027-01-12', 'beinpresse', 105, 'up'), L('2027-01-19', 'beinpresse', 115, 'up')];
    expect(suggestToday(EXERCISES.beinpresse, three, '2027-01-26', false).kg).toBe(120);
    const withDeload = [L('2027-01-05', 'beinpresse', 100, 'up'), L('2027-01-12', 'beinpresse', 60, 'same', { deload: true }), L('2027-01-19', 'beinpresse', 105, 'up')];
    expect(suggestToday(EXERCISES.beinpresse, withDeload, '2027-01-26', false).kg).toBe(115);
  });
  it('Unterstützung: Sprung nach unten', () => {
    const h = [L('2027-01-05', 'klimmzug-maschine', 40, 'up'), L('2027-01-12', 'klimmzug-maschine', 37.5, 'up')];
    const s = suggestToday(EXERCISES['klimmzug-maschine'], h, '2027-01-19', false);
    expect(s.kg).toBe(35);
    expect(jumpFor(EXERCISES['klimmzug-maschine'], [...h].reverse(), 2.5)).toBeUndefined();
  });
});
