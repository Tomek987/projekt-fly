import { addDays, minToTime, timeToMin, type ISODate } from './dates';

/** Schrittziel: Wochen 1–2 = 5.000, danach alle 2 Wochen +1.000, max. 10.000. */
export function stepGoal(week: number): number {
  if (week < 1) return 5000;
  return Math.min(10000, 5000 + 1000 * Math.floor((week - 1) / 2));
}

/**
 * Umstellungsplan: alle `everyDays` Tage `stepMin` Minuten früher aufstehen,
 * bis die Zielzeit erreicht ist. Der letzte Schritt wird auf die Zielzeit gekürzt.
 */
export function wakeShiftPlan(start: ISODate, startTime: string, target: string, stepMin = 30, everyDays = 2): { date: ISODate; time: string }[] {
  const out: { date: ISODate; time: string }[] = [];
  let t = timeToMin(startTime);
  const goal = timeToMin(target);
  let d = start;
  out.push({ date: d, time: minToTime(t) });
  let guard = 0;
  while (t > goal && guard++ < 200) {
    t = Math.max(goal, t - stepMin);
    d = addDays(d, everyDays);
    out.push({ date: d, time: minToTime(t) });
  }
  return out;
}

/** Zielzeit fürs Aufstehen an einem Datum laut Umstellungsplan (oder undefined, wenn außerhalb). */
export function wakeShiftTarget(plan: { date: ISODate; time: string }[], d: ISODate): string | undefined {
  if (plan.length === 0 || d < plan[0].date) return undefined;
  let cur: string | undefined;
  for (const p of plan) if (p.date <= d) cur = p.time;
  return cur;
}
