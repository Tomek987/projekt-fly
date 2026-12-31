import { describe, expect, it } from 'vitest';
import { CATALOG, EXERCISES } from '../content/exercises';
import { platesPerSide } from './plates';
import { addToPlan, effectiveExercise, emptyKgOf, exercisesForDay, loadTypeOf, moveInPlan, planBalance, planFor, removeFromPlan, swapInPlan } from './planConfig';
import type { ExerciseLog } from './types';

describe('Scheiben-Rechner', () => {
  it('65 kg an der 20-kg-Stange = 20 + 2,5 pro Seite', () => {
    expect(platesPerSide(65, 20)).toEqual({ perSide: [20, 2.5], achieved: 65, missing: 0 });
  });
  it('100 kg = 25 + 15 pro Seite', () => {
    expect(platesPerSide(100, 20).perSide).toEqual([25, 15]);
  });
  it('1,25-kg-Scheiben werden genau gerechnet', () => {
    expect(platesPerSide(22.5, 20).perSide).toEqual([1.25]);
  });
  it('nicht genau machbar → Rest wird angezeigt', () => {
    const r = platesPerSide(66, 20);
    expect(r.achieved).toBe(65);
    expect(r.missing).toBe(1);
  });
  it('eigene Scheiben-Auswahl', () => {
    expect(platesPerSide(60, 20, [10, 5]).perSide).toEqual([10, 10]);
  });
  it('weniger als Leergewicht → keine Scheiben', () => {
    expect(platesPerSide(15, 20).perSide).toEqual([]);
  });
});

describe('Katalog und eigener Plan', () => {
  it('alle Katalog-IDs sind eindeutig und vollständig', () => {
    expect(new Set(CATALOG.map((e) => e.id)).size).toBe(CATALOG.length);
    for (const e of CATALOG) {
      expect(e.repMin).toBeLessThanOrEqual(e.repMax);
      expect(e.muscles.length).toBeGreaterThan(1);
    }
    expect(CATALOG.length).toBeGreaterThan(50);
  });
  it('ohne eigenen Plan gilt der Standard', () => {
    expect(planFor('A', [])).toEqual(['hipthrust', 'beinpresse', 'latzug', 'beinbeuger', 'rudern', 'deadbug']);
  });
  it('tauschen, ergänzen, entfernen, verschieben', () => {
    const a = planFor('A', []);
    const swapped = swapInPlan(a, 'beinpresse', 'hackenschmidt');
    expect(swapped[1]).toBe('hackenschmidt');
    expect(addToPlan(swapped, 'wadenheben')).toHaveLength(7);
    expect(removeFromPlan(swapped, 'deadbug')).toHaveLength(5);
    expect(moveInPlan(swapped, 'latzug', -1).slice(0, 3)).toEqual(['hipthrust', 'latzug', 'hackenschmidt']);
    expect(planFor('A', [{ unit: 'A', exercises: swapped }])[1]).toBe('hackenschmidt');
  });
  it('getauschte Übung bleibt an alten Tagen sichtbar', () => {
    const logs: ExerciseLog[] = [{ key: 'x', date: '2027-01-05', exerciseId: 'beinpresse', unit: 'A', week: 1, deload: false, sets: [{ kg: 80, reps: 12 }] }];
    const ov = [{ unit: 'A' as const, exercises: swapInPlan(planFor('A', []), 'beinpresse', 'hackenschmidt') }];
    expect(exercisesForDay('A', '2027-01-05', ov, logs)).toContain('beinpresse');
    expect(exercisesForDay('A', '2027-01-12', ov, logs)).not.toContain('beinpresse');
  });
  it('eigene Vorgaben überschreiben den Standard', () => {
    const e = effectiveExercise('hipthrust', { exerciseId: 'hipthrust', sets: 4, repMax: 15, step: 2.5 })!;
    expect([e.sets, e.repMin, e.repMax, e.step]).toEqual([4, 8, 15, 2.5]);
  });
  it('Gewichtsart: Langhantel = Stange 20 kg, Maschine = Steckgewicht', () => {
    expect(loadTypeOf(EXERCISES.hipthrust)).toBe('stange');
    expect(emptyKgOf(EXERCISES.hipthrust)).toBe(20);
    expect(loadTypeOf(EXERCISES.latzug)).toBe('steck');
    expect(emptyKgOf(EXERCISES.beinpresse, { exerciseId: 'beinpresse', loadType: 'scheiben', emptyKg: 40 })).toBe(40);
  });
  it('Standardplan: Ziehen : Drücken = 2 : 1, Po in allen Einheiten', () => {
    const b = planBalance([]);
    expect(b.pull / b.push).toBe(2);
    expect(b.poUnits).toEqual(['A', 'B', 'C']);
  });
});

describe('Muskel-Karte', () => {
  it('jede Übung (Katalog, Aufwärmen, Beweglichkeit) hat Muskeldaten', async () => {
    const { MUSCLE_USE } = await import('../content/muscles');
    const { WARMUP, MOBILITY } = await import('../content/exercises');
    const ids = [...CATALOG.map((e) => e.id), ...WARMUP.map((e) => e.id), ...MOBILITY.map((e) => e.id)].filter((id) => id !== 'aufwaermsatz');
    expect(ids.filter((id) => !MUSCLE_USE[id])).toEqual([]);
    for (const id of ids) expect(MUSCLE_USE[id].main.length + MUSCLE_USE[id].assist.length).toBeGreaterThan(0);
  });
});
