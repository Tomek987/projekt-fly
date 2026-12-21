import { EXERCISES, UNIT_PLAN } from '../content/exercises';
import type { Exercise, ExerciseLog, ExerciseSettings, LoadType, PlanOverride, Unit } from './types';

/** Übung mit persönlichen Vorgaben (Sätze, Wiederholungen, Schritt) */
export function effectiveExercise(id: string, settings?: ExerciseSettings): Exercise | undefined {
  const base = EXERCISES[id];
  if (!base) return undefined;
  if (!settings) return base;
  return {
    ...base,
    sets: settings.sets ?? base.sets,
    repMin: settings.repMin ?? base.repMin,
    repMax: Math.max(settings.repMin ?? base.repMin, settings.repMax ?? base.repMax),
    step: settings.step ?? base.step,
  };
}

export function defaultLoadType(ex: Exercise): LoadType {
  if (ex.mode === 'bodyweight') return 'keins';
  switch (ex.equipment) {
    case 'langhantel': return 'stange';
    case 'kurzhantel': return 'kurzhantel';
    case 'koerper': return 'keins';
    default: return 'steck';
  }
}

export function loadTypeOf(ex: Exercise, s?: ExerciseSettings): LoadType {
  return s?.loadType ?? defaultLoadType(ex);
}

export function emptyKgOf(ex: Exercise, s?: ExerciseSettings): number {
  if (s?.emptyKg !== undefined) return s.emptyKg;
  return loadTypeOf(ex, s) === 'stange' ? 20 : 0;
}

/** Übungen einer Einheit: eigener Plan oder Standard. */
export function planFor(unit: Unit, overrides: PlanOverride[]): string[] {
  const o = overrides.find((x) => x.unit === unit);
  return (o?.exercises ?? UNIT_PLAN[unit].exercises).filter((id) => EXERCISES[id]);
}

/** Übungen, die an einem Tag gezeigt werden: Plan + alles, was an dem Tag schon eingetragen wurde. */
export function exercisesForDay(unit: Unit, date: string, overrides: PlanOverride[], logs: ExerciseLog[]): string[] {
  const ids = [...planFor(unit, overrides)];
  for (const l of logs) {
    if (l.date === date && l.unit === unit && !ids.includes(l.exerciseId) && EXERCISES[l.exerciseId] && l.sets.some((s) => s.reps !== undefined)) {
      ids.push(l.exerciseId);
    }
  }
  return ids;
}

/** In welcher Einheit steckt die Übung gerade? */
export function unitsContaining(id: string, overrides: PlanOverride[]): Unit[] {
  return (['A', 'B', 'C'] as Unit[]).filter((u) => planFor(u, overrides).includes(id));
}

export function swapInPlan(list: string[], oldId: string, newId: string): string[] {
  if (list.includes(newId)) return list.filter((x) => x !== oldId).map((x) => x);
  return list.map((x) => (x === oldId ? newId : x));
}

export function addToPlan(list: string[], id: string): string[] {
  return list.includes(id) ? list : [...list, id];
}

export function removeFromPlan(list: string[], id: string): string[] {
  return list.filter((x) => x !== id);
}

export function moveInPlan(list: string[], id: string, dir: -1 | 1): string[] {
  const i = list.indexOf(id);
  const j = i + dir;
  if (i < 0 || j < 0 || j >= list.length) return list;
  const out = [...list];
  [out[i], out[j]] = [out[j], out[i]];
  return out;
}

/** Ziehen : Drücken und Po pro Einheit – für den Prinzipien-Check im Plan. */
export function planBalance(overrides: PlanOverride[]): { pull: number; push: number; poUnits: Unit[] } {
  const units: Unit[] = ['A', 'B', 'C'];
  const all = units.flatMap((u) => planFor(u, overrides).map((id) => EXERCISES[id]));
  return {
    pull: all.filter((e) => e.pattern === 'ziehen').length,
    push: all.filter((e) => e.pattern === 'druecken').length,
    poUnits: units.filter((u) => planFor(u, overrides).some((id) => EXERCISES[id].pattern === 'po')),
  };
}
