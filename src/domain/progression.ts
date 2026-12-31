import type { Decision, Exercise, ExerciseLog, SetEntry } from './types';

export function roundTo(x: number, step: number): number {
  if (!step) return Math.round(x * 2) / 2;
  return Math.round(x / step) * step;
}

function filled(sets: SetEntry[]): SetEntry[] {
  return sets.filter((s) => s.reps !== undefined && s.reps !== null && !Number.isNaN(s.reps));
}

/**
 * Doppelte Progression:
 *  - Technik nicht sauber oder ein Satz unter der unteren Zahl → ↓
 *  - alle Sätze ≥ obere Zahl → ↑
 *  - sonst → (gleiches Gewicht, mehr Wiederholungen)
 */
export function suggestDecision(ex: Pick<Exercise, 'repMin' | 'repMax'>, log: Pick<ExerciseLog, 'sets' | 'techniqueBad'>): Decision | undefined {
  const s = filled(log.sets);
  if (s.length === 0) return undefined;
  if (log.techniqueBad) return 'down';
  if (s.some((x) => (x.reps ?? 0) < ex.repMin)) return 'down';
  if (s.every((x) => (x.reps ?? 0) >= ex.repMax)) return 'up';
  return 'same';
}

export function effectiveDecision(log: ExerciseLog): Decision | undefined {
  return log.decision ?? log.suggested;
}

/** Arbeitsgewicht einer Einheit: schwerster Satz (bei Unterstützung: geringste Unterstützung). */
export function workingWeight(ex: Pick<Exercise, 'mode'>, log: Pick<ExerciseLog, 'sets'>): number | undefined {
  const kgs = log.sets.map((s) => s.kg).filter((k): k is number => typeof k === 'number' && !Number.isNaN(k));
  if (kgs.length === 0) return undefined;
  return ex.mode === 'assisted' ? Math.min(...kgs) : Math.max(...kgs);
}

export function hasData(log: ExerciseLog): boolean {
  // Nur Sätze mit Wiederholungen zählen als „gemacht“ (ein übernommenes Gewicht allein nicht).
  return log.sets.some((s) => s.reps !== undefined && s.reps !== null);
}

/** „Letztes Mal“: letzte tatsächlich gemachte Einheit derselben Übung vor `date`. */
export function lastTime(history: ExerciseLog[], date: string): ExerciseLog | undefined {
  return history
    .filter((l) => l.date < date && hasData(l))
    .sort((a, b) => (a.date < b.date ? 1 : -1))[0];
}

export interface Suggestion {
  kg?: number;
  /** Was soll heute bei den Wiederholungen passieren */
  decision?: Decision;
  /** Begründung in Klartext */
  note: string;
  basedOn?: ExerciseLog;
}

/**
 * Vorschlag für heute.
 * Basis ist die letzte normale (nicht-Deload) Einheit, damit nach einer
 * Deload-Woche wieder mit dem echten Arbeitsgewicht weitergemacht wird.
 */
export function suggestToday(ex: Exercise, history: ExerciseLog[], date: string, deloadToday: boolean): Suggestion {
  const past = history.filter((l) => l.date < date && hasData(l)).sort((a, b) => (a.date < b.date ? 1 : -1));
  const base = past.find((l) => !l.deload) ?? past[0];
  if (!base) {
    return { note: ex.mode === 'bodyweight' ? 'Saubere Technik, ruhiges Tempo.' : 'Erstes Mal: Startgewicht finden – Reserve 3 lassen.' };
  }
  const w = workingWeight(ex, base);
  const decision = effectiveDecision(base) ?? 'same';

  if (ex.mode === 'bodyweight' || w === undefined) {
    const notes: Record<Decision, string> = {
      up: 'Letztes Mal alles geschafft – heute langsamer oder schwerere Variante.',
      same: 'Gleiche Variante, versuch mehr saubere Wiederholungen.',
      down: 'Leichtere Variante, Technik sauber.',
    };
    return { decision, note: deloadToday ? 'Deload: locker, 2 Sätze.' : notes[decision], basedOn: base };
  }

  if (deloadToday) {
    const kg = ex.mode === 'assisted' ? w + roundTo(w * 0.4, ex.step || 2.5) : roundTo(w * 0.6, ex.step || 2.5);
    return { kg, decision: 'same', note: 'Deload: ca. 40 % leichter, 2 Sätze.', basedOn: base };
  }

  const step = ex.step || 2.5;
  const dir = ex.mode === 'assisted' ? -1 : 1;
  let kg = w;
  let note = 'Gleiches Gewicht – versuch mehr Wiederholungen.';
  const jump = decision === 'up' ? jumpFor(ex, past.filter((l) => !l.deload), w) : undefined;
  if (jump) {
    kg = Math.max(0, w + dir * jump.kg);
    note = ex.mode === 'assisted'
      ? `2× ↑ in Folge: ${jump.pct} % weniger Unterstützung (−${fmt(jump.kg)} kg).`
      : `2× ↑ in Folge: +${jump.pct} % (+${fmt(jump.kg)} kg).`;
  } else if (decision === 'up') {
    kg = Math.max(0, w + dir * step);
    note = ex.mode === 'assisted' ? `Weniger Unterstützung: −${fmt(step)} kg.` : `Mehr Gewicht: +${fmt(step)} kg.`;
  } else if (decision === 'down') {
    kg = Math.max(0, w - dir * step);
    note = ex.mode === 'assisted' ? `Mehr Unterstützung: +${fmt(step)} kg.` : `Etwas leichter: −${fmt(step)} kg.`;
  }
  return { kg, decision, note, basedOn: base };
}

/** Steigerung in Prozent nach der 2-für-2-Regel: Beine & Po +10 %, alles andere +5 %. */
export const JUMP_PCT = { lower: 10, upper: 5 } as const;

export function jumpPct(ex: Pick<Exercise, 'pattern'>): number {
  return ex.pattern === 'po' || ex.pattern === 'beine' ? JUMP_PCT.lower : JUMP_PCT.upper;
}

/** Wie oft in Folge zuletzt ↑ (normale Einheiten, neueste zuerst). */
export function upStreak(normalPastNewestFirst: ExerciseLog[]): number {
  let n = 0;
  for (const l of normalPastNewestFirst) {
    if (effectiveDecision(l) === 'up') n++;
    else break;
  }
  return n;
}

/**
 * 2-für-2-Regel: Zweimal in Folge ↑ (und beim letzten Mal nicht bis zum Anschlag, also Reserve nicht 0)
 * → größerer Sprung in Prozent statt einer kleinen Stufe. Danach zählt es neu (bei 4× ↑ wieder ein Sprung).
 * Der Sprung ist mindestens eine Stufe und wird auf die Stufe gerundet.
 */
export function jumpFor(ex: Exercise, normalPastNewestFirst: ExerciseLog[], w: number): { pct: number; kg: number } | undefined {
  if (ex.mode === 'bodyweight') return undefined;
  const streak = upStreak(normalPastNewestFirst);
  if (streak < 2 || streak % 2 !== 0) return undefined;
  if (normalPastNewestFirst[0]?.rir === 0) return undefined;
  const step = ex.step || 2.5;
  const pct = jumpPct(ex);
  const kg = Math.max(step, roundTo((w * pct) / 100, step));
  if (ex.mode === 'assisted' && kg >= w) return undefined;
  return { pct, kg };
}

export function fmt(n: number | undefined): string {
  if (n === undefined) return '–';
  return Number.isInteger(n) ? String(n) : n.toFixed(1).replace('.', ',');
}
