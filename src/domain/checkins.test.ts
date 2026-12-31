import { describe, expect, it } from 'vitest';
import { EXERCISES } from '../content/exercises';
import { nextCheck, backupDue, bmi, checkPlan, delta, dueCheck, habitCompare, measureSeries, MEASURE, strengthCompare, waistToHeight, weightFor } from './checkins';
import { addDays } from './dates';
import type { Check, DayLog, ExerciseLog, Profile } from './types';

const p: Profile = {
  id: 'me', sex: 'm', age: 39, heightCm: 183, startWeight: 100, goalWeight: 90, goalDate: '2027-07-01', bookStart: '2027-01-01',
  week1: '2027-01-04', days: { A: 2, B: 3, C: [5, 6] }, wakeTraining: '05:45', wakeOther: '06:45', bedTime: '22:00', createdAt: Date.UTC(2027, 0, 1),
};

describe('Messplan', () => {
  const plan = checkPlan(p);
  it('Start am Sonntag vor Woche 1, Halbzeit Woche 13, Ende am Zieldatum', () => {
    expect(plan[0]).toMatchObject({ id: 'start', date: '2027-01-03' });
    expect(plan.find((s) => s.id === 'mid')!.date).toBe('2027-04-04');
    expect(plan[plan.length - 1]).toMatchObject({ id: 'end', date: '2027-07-01' });
  });
  it('alle 4 Wochen Maße, dazwischen alle 2 Wochen Bauch – nicht zu nah an großen Messungen', () => {
    const m = plan.filter((s) => s.kind === 'monthly').map((s) => s.week);
    const b = plan.filter((s) => s.kind === 'belly').map((s) => s.week);
    expect(m).toEqual([4, 8, 16, 20, 24]);
    expect(b).toEqual([2, 6, 10, 18, 22]);
    for (const s of plan) expect(s.date <= '2027-07-01').toBe(true);
  });
  it('fällige Karte: Start ab Buchstart, verschwindet nach dem Eintragen', () => {
    const none = new Map<string, Check>();
    expect(dueCheck(p, '2027-01-01', none)?.id).toBe('start');
    expect(dueCheck(p, '2027-01-08', none)?.id).toBe('start');
    expect(dueCheck(p, '2027-01-11', none)).toBeUndefined();
    const done = new Map<string, Check>([['start', { id: 'start', kind: 'start', date: '2027-01-03', belly: 110 }]]);
    expect(dueCheck(p, '2027-01-05', done)).toBeUndefined();
    expect(dueCheck(p, '2027-01-03', done)?.id).toBe('start'); // am Messtag bleibt sie sichtbar
    expect(dueCheck(p, '2027-01-17', none)?.kind).toBe('belly');
    expect(dueCheck(p, '2027-04-01', none)?.id).toBe('mid'); // 3 Tage vorher schon sichtbar
  });
  it('nächste offene Messung', () => {
    const done = new Map<string, Check>([['start', { id: 'start', kind: 'start', date: '2027-01-03', belly: 110 }]]);
    expect(nextCheck(p, '2027-01-03', new Map())?.id).toBe('start');
    expect(nextCheck(p, '2027-01-03', done)?.id).toBe('b-2027-01-17');
  });
});

describe('Werte und Vergleich', () => {
  it('BMI und Taille/Größe', () => {
    expect(bmi(100, 183)).toBe(29.9);
    expect(waistToHeight(100, 183)).toBe(0.55);
  });
  it('Veränderung mit Richtung', () => {
    expect(delta(MEASURE.belly, 110, 101)).toEqual({ diff: -9, improved: true });
    expect(delta(MEASURE.pushups, 12, 25)).toEqual({ diff: 13, improved: true });
    expect(delta(MEASURE.chest, 110, 108)).toEqual({ diff: -2 });
    expect(delta(MEASURE.belly, 110, undefined)).toBeUndefined();
  });
  it('Verlauf eines Maßes und Gewicht aus der Tagesseite', () => {
    const checks: Check[] = [
      { id: 'b-2027-01-17', kind: 'belly', date: '2027-01-17', belly: 108 },
      { id: 'start', kind: 'start', date: '2027-01-03', belly: 110, chest: 112 },
    ];
    expect(measureSeries(checks, 'belly').map((x) => x.y)).toEqual([110, 108]);
    const days = new Map<string, DayLog>([['2027-01-02', { date: '2027-01-02', weight: 100.4 }]]);
    expect(weightFor(checks[1], days)).toBe(100.4);
    expect(weightFor({ ...checks[1], weight: 99 }, days)).toBe(99);
  });
  it('Kraftvergleich ohne Deload, Unterstützung invertiert', () => {
    const L = (date: string, id: string, kg: number, deload = false): ExerciseLog => ({ key: date + id, date, exerciseId: id, unit: 'A', week: 1, deload, sets: [{ kg, reps: 10 }] });
    const logs = [L('2027-01-05', 'hipthrust', 50), L('2027-03-02', 'hipthrust', 40, true), L('2027-06-29', 'hipthrust', 85), L('2027-01-06', 'klimmzug-maschine', 40), L('2027-06-30', 'klimmzug-maschine', 25)];
    const r = strengthCompare([EXERCISES.hipthrust, EXERCISES['klimmzug-maschine']], logs);
    expect(r[0]).toMatchObject({ id: 'hipthrust', first: 50, last: 85, diff: 35, pct: 70 });
    expect(r[1]).toMatchObject({ id: 'klimmzug-maschine', diff: -15, pct: 38 });
  });
  it('Alltag: erste gegen letzte 2 Wochen, erst ab Woche 5', () => {
    const days: DayLog[] = Array.from({ length: 60 }, (_, i) => ({ date: addDays('2027-01-04', i), steps: i < 14 ? 5000 : 9000, wokeAt: i < 14 ? '06:30' : '05:45' }));
    const early = habitCompare(p, days, '2027-01-20');
    expect(early[0].first).toBe(5000);
    expect(early[0].last).toBeUndefined();
    const r = habitCompare(p, days, '2027-03-04');
    expect(r[0]).toMatchObject({ first: 5000, last: 9000 });
    expect(r[2]).toMatchObject({ first: 390, last: 345 });
  });
  it('Backup-Erinnerung nach Bedarf', () => {
    const day = 86_400_000;
    const t0 = p.createdAt;
    expect(backupDue(p, t0 + 3 * day, t0 + 2 * day)).toBe(false);
    expect(backupDue(p, t0 + 15 * day, t0 + 2 * day)).toBe(true);
    expect(backupDue({ ...p, lastBackupAt: t0 + 10 * day }, t0 + 30 * day, t0 + 5 * day)).toBe(false); // nichts Neues
    expect(backupDue({ ...p, lastBackupAt: t0 + 10 * day }, t0 + 12 * day, t0 + 11 * day, t0 + 11 * day)).toBe(true); // große Messung
  });
});
