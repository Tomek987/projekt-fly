import { describe, expect, it } from 'vitest';
import { EXERCISES } from '../content/exercises';
import { addDays } from './dates';
import { dailySeries, forecast, fullWeekStreak, planValueAt, strengthSeries, stepsPerWeek, trainingsPerWeek, trendPerWeek, weeklyAverages } from './stats';
import type { DayLog, ExerciseLog, Profile } from './types';

const p: Profile = {
  id: 'me', sex: 'm', age: 39, heightCm: 183, startWeight: 100, goalWeight: 90, goalDate: '2027-07-01', bookStart: '2027-01-01',
  week1: '2027-01-04', days: { A: 2, B: 3, C: [5, 6] }, wakeTraining: '05:45', wakeOther: '06:45', bedTime: '22:00', createdAt: 0,
};

// 3 Wochen, jeden Tag 0,06 kg weniger
const days: DayLog[] = Array.from({ length: 21 }, (_, i) => ({ date: addDays('2027-01-04', i), weight: Math.round((100 - i * 0.06) * 10) / 10, steps: 5000 + i * 100 }));

describe('Gewicht', () => {
  it('Wochenschnitt aus Tageswerten', () => {
    const w = weeklyAverages(dailySeries(days, (d) => d.weight));
    expect(w).toHaveLength(3);
    expect(w[0].monday).toBe('2027-01-04');
    expect(w[0].n).toBe(7);
    expect(w[0].avg).toBeCloseTo(99.82, 1);
  });
  it('Trend ≈ −0,42 kg pro Woche, Prognose vor dem Zieldatum', () => {
    const w = weeklyAverages(dailySeries(days, (d) => d.weight));
    const t = trendPerWeek(w)!;
    expect(t).toBeCloseTo(-0.42, 1);
    const f = forecast(w[2].avg, t, 90, '2027-01-24')!;
    expect(f > '2027-05-01' && f < '2027-07-15').toBe(true);
  });
  it('keine Prognose, wenn das Gewicht steigt', () => {
    expect(forecast(100, 0.3, 90, '2027-02-01')).toBeUndefined();
    expect(trendPerWeek([{ monday: '2027-01-04', avg: 100, n: 3 }])).toBeUndefined();
  });
  it('Plan-Linie: Start in Woche 1, Ziel am Zieldatum', () => {
    expect(planValueAt(p, '2027-01-04')).toBe(100);
    expect(planValueAt(p, '2027-07-01')).toBe(90);
    expect(planValueAt(p, '2027-04-03')).toBeCloseTo(95, 1); // genau die Hälfte der Zeit
  });
});

describe('Training', () => {
  const logs: ExerciseLog[] = [
    { key: 'a', date: '2027-01-05', exerciseId: 'hipthrust', unit: 'A', week: 1, deload: false, sets: [{ kg: 50, reps: 12 }, { kg: 50, reps: 10 }] },
    { key: 'b', date: '2027-01-06', exerciseId: 'latzug', unit: 'B', week: 1, deload: false, sets: [{ kg: 40, reps: 10 }] },
    { key: 'c', date: '2027-01-08', exerciseId: 'kreuzheben', unit: 'C', week: 1, deload: false, sets: [{ kg: 40, reps: 10 }] },
    { key: 'd', date: '2027-01-12', exerciseId: 'hipthrust', unit: 'A', week: 2, deload: false, sets: [{ kg: 55, reps: 12 }, { kg: 55, reps: 12 }] },
    { key: 'e', date: '2027-01-13', exerciseId: 'latzug', unit: 'B', week: 2, deload: false, sets: [{ kg: 55 }] },
  ];
  it('Kraftverlauf pro Übung mit Volumen', () => {
    const s = strengthSeries(EXERCISES.hipthrust, logs);
    expect(s.map((x) => x.kg)).toEqual([50, 55]);
    expect(s[0].volume).toBe(1100);
    expect(s[1].sets).toBe('55×12 · 55×12');
  });
  it('Trainings pro Woche und Serie', () => {
    const w = trainingsPerWeek(p, logs, '2027-01-14');
    expect(w.map((x) => x.count)).toEqual([3, 1]); // 13.01. hat nur Gewicht, keine Wdh. → zählt nicht
    expect(fullWeekStreak(w, '2027-01-14')).toBe(1); // laufende Woche zählt noch nicht gegen die Serie
    expect(fullWeekStreak(w, '2027-01-18')).toBe(0);
  });
  it('Schritte pro Woche mit Schrittziel', () => {
    const s = stepsPerWeek(p, days);
    expect(s.map((x) => x.goal)).toEqual([5000, 5000, 6000]);
    expect(s[0].avg).toBe(5300);
  });
});
