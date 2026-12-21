import { addDays, diffDays, mondayOf, timeToMin, type ISODate } from './dates';
import { stepGoal } from './habits';
import { totalWeeks, weekNumber } from './plan';
import { hasData, workingWeight } from './progression';
import type { DayLog, Exercise, ExerciseLog, Profile } from './types';

export interface Pt { date: ISODate; y: number }

export function dailySeries(days: DayLog[], pick: (d: DayLog) => number | undefined, from?: ISODate, to?: ISODate): Pt[] {
  return days
    .map((d) => ({ date: d.date, y: pick(d) }))
    .filter((p): p is Pt => typeof p.y === 'number' && !Number.isNaN(p.y) && (!from || p.date >= from) && (!to || p.date <= to))
    .sort((a, b) => (a.date < b.date ? -1 : 1));
}

export interface WeekAvg { monday: ISODate; avg: number; n: number }

/** Wochenschnitte (Mo–So). Datum des Punkts = Donnerstag der Woche (Wochenmitte). */
export function weeklyAverages(points: Pt[]): WeekAvg[] {
  const map = new Map<ISODate, number[]>();
  for (const p of points) {
    const m = mondayOf(p.date);
    if (!map.has(m)) map.set(m, []);
    map.get(m)!.push(p.y);
  }
  return [...map.entries()]
    .sort((a, b) => (a[0] < b[0] ? -1 : 1))
    .map(([monday, ys]) => ({ monday, avg: Math.round((ys.reduce((a, b) => a + b, 0) / ys.length) * 100) / 100, n: ys.length }));
}

export function midWeek(monday: ISODate): ISODate {
  return addDays(monday, 3);
}

/** Linearer Trend in kg pro Woche aus den letzten (bis zu) `last` Wochenschnitten. */
export function trendPerWeek(weeks: WeekAvg[], last = 4): number | undefined {
  const w = weeks.slice(-last);
  if (w.length < 2) return undefined;
  const xs = w.map((x) => diffDays(x.monday, w[0].monday) / 7);
  const ys = w.map((x) => x.avg);
  const mx = xs.reduce((a, b) => a + b, 0) / xs.length;
  const my = ys.reduce((a, b) => a + b, 0) / ys.length;
  let num = 0;
  let den = 0;
  for (let i = 0; i < xs.length; i++) {
    num += (xs[i] - mx) * (ys[i] - my);
    den += (xs[i] - mx) ** 2;
  }
  return den === 0 ? undefined : Math.round((num / den) * 100) / 100;
}

/** Wann wird das Ziel beim aktuellen Tempo erreicht? */
export function forecast(current: number, perWeek: number | undefined, goal: number, from: ISODate): ISODate | undefined {
  if (perWeek === undefined) return undefined;
  const diff = current - goal;
  if (diff <= 0) return from;
  if (perWeek >= 0) return undefined;
  const weeks = diff / -perWeek;
  if (weeks > 520) return undefined;
  return addDays(from, Math.round(weeks * 7));
}

/** Geplanter Verlauf: Startgewicht in Woche 1 → Zielgewicht am Zieldatum. */
export function planLine(p: Profile): Pt[] {
  return [{ date: p.week1, y: p.startWeight }, { date: p.goalDate, y: p.goalWeight }];
}

export function planValueAt(p: Profile, d: ISODate): number {
  const total = diffDays(p.goalDate, p.week1);
  const t = Math.max(0, Math.min(1, diffDays(d, p.week1) / total));
  return p.startWeight + (p.goalWeight - p.startWeight) * t;
}

export interface Session { date: ISODate; kg?: number; bestReps: number; volume: number; sets: string }

/** Kraftverlauf einer Übung: Arbeitsgewicht je Einheit, Volumen = Σ kg × Wdh. */
export function strengthSeries(ex: Exercise, logs: ExerciseLog[]): Session[] {
  return logs
    .filter((l) => l.exerciseId === ex.id && hasData(l))
    .sort((a, b) => (a.date < b.date ? -1 : 1))
    .map((l) => {
      const s = l.sets.filter((x) => x.reps !== undefined);
      return {
        date: l.date,
        kg: workingWeight(ex, l),
        bestReps: Math.max(...s.map((x) => x.reps ?? 0)),
        volume: Math.round(s.reduce((a, x) => a + (x.kg ?? 0) * (x.reps ?? 0), 0)),
        sets: s.map((x) => (x.kg !== undefined ? `${String(x.kg).replace('.', ',')}×${x.reps}` : `${x.reps}`)).join(' · '),
      };
    });
}

export interface WeekCount { monday: ISODate; week: number; count: number; goal: number }

/** Trainings pro Woche (Tage mit eingetragenen Sätzen), von Woche 1 bis `today`. */
export function trainingsPerWeek(p: Profile, logs: ExerciseLog[], today: ISODate): WeekCount[] {
  const dates = new Set(logs.filter(hasData).map((l) => l.date));
  const out: WeekCount[] = [];
  const last = Math.min(weekNumber(p, today), totalWeeks(p));
  for (let w = 1; w <= last; w++) {
    const monday = addDays(p.week1, (w - 1) * 7);
    let count = 0;
    for (let i = 0; i < 7; i++) if (dates.has(addDays(monday, i))) count++;
    out.push({ monday, week: w, count, goal: 3 });
  }
  return out;
}

/** Serie: wie viele Wochen in Folge alle Trainings gemacht (laufende Woche zählt mit, wenn schon erfüllt). */
export function fullWeekStreak(weeks: WeekCount[], today: ISODate): number {
  let streak = 0;
  for (let i = weeks.length - 1; i >= 0; i--) {
    const w = weeks[i];
    const running = diffDays(today, w.monday) < 6;
    if (w.count >= w.goal) streak++;
    else if (running && i === weeks.length - 1) continue;
    else break;
  }
  return streak;
}

export interface StepWeek { monday: ISODate; week: number; avg: number; goal: number }
export function stepsPerWeek(p: Profile, days: DayLog[]): StepWeek[] {
  return weeklyAverages(dailySeries(days, (d) => d.steps))
    .map((w) => ({ monday: w.monday, week: weekNumber(p, w.monday), avg: Math.round(w.avg), goal: stepGoal(weekNumber(p, w.monday)) }));
}

export function wakeSeries(days: DayLog[], from?: ISODate): Pt[] {
  return dailySeries(days, (d) => (d.wokeAt ? timeToMin(d.wokeAt) : undefined), from);
}

/** Startdatum für die Zeitraum-Auswahl */
export function rangeStart(range: '4w' | '3m' | 'all', today: ISODate, p: Profile): ISODate {
  const start = p.bookStart < p.week1 ? p.bookStart : p.week1;
  const r = range === '4w' ? addDays(today, -27) : range === '3m' ? addDays(today, -90) : start;
  return r < start ? start : r;
}
