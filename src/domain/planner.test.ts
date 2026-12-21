import { describe, expect, it } from 'vitest';
import { EXERCISES } from '../content/exercises';
import { META } from '../content/plannerMeta';
import { available, buildPlan, exercisesPerUnit, parseWish, type PlannerInput } from './planner';
import type { Unit } from './types';

const base: PlannerInput = { focus: [], issues: [] };
const ids = (p: ReturnType<typeof buildPlan>) => (['A', 'B', 'C'] as Unit[]).flatMap((u) => p.units[u].items.map((i) => i.id));

describe('Freitext verstehen', () => {
  it('Po, Rücken, 45 Minuten, Knie zwickt', () => {
    const r = parseWish('Ich will mehr Po und Rücken, habe nur 45 Minuten, mein Knie zwickt.');
    expect(r.input.focus).toEqual(expect.arrayContaining(['po', 'ruecken']));
    expect(r.input.minutes).toBe(45);
    expect(r.input.issues).toEqual(['knie']);
  });
  it('Rückenschmerzen sind eine Beschwerde, kein Schwerpunkt', () => {
    const r = parseWish('Abnehmen, aber mein Rücken tut oft weh');
    expect(r.input.issues).toContain('ruecken');
    expect(r.input.focus).not.toContain('ruecken');
    expect(r.input.goal).toBe('abnehmen');
  });
  it('zu Hause, eine Stunde, Anfänger, Arme und Bauch', () => {
    const r = parseWish('Training zu Hause ohne Geräte, eine Stunde, bin Anfänger, Arme und Bauch');
    expect(r.input.place).toBe('koerper');
    expect(r.input.minutes).toBe(60);
    expect(r.input.level).toBe('einsteiger');
    expect(r.input.focus).toEqual(expect.arrayContaining(['arme', 'bauch']));
  });
  it('1,5 Stunden, Kraft, Schulterprobleme', () => {
    const r = parseWish('Stärker werden, 1,5 Stunden Zeit, Schulter macht Probleme');
    expect(r.input.minutes).toBe(90);
    expect(r.input.goal).toBe('kraft');
    expect(r.input.issues).toEqual(['schulter']);
  });
});

describe('Plan berechnen', () => {
  it('jede Übung hat Planer-Wissen', () => {
    for (const id of Object.keys(EXERCISES)) expect(META[id], id).toBeDefined();
  });
  it('Anzahl Übungen passt zur Zeit', () => {
    expect([45, 60, 75, 90].map(exercisesPerUnit)).toEqual([3, 4, 6, 7]);
    const p = buildPlan({ ...base, minutes: 75 });
    for (const u of ['A', 'B', 'C'] as Unit[]) expect(p.units[u].items).toHaveLength(6);
  });
  it('Standard: Ziehen ≥ 2 × Drücken, Po in jeder Einheit, keine Doppelungen', () => {
    const p = buildPlan({ ...base, minutes: 75, focus: ['po'] });
    const all = ids(p).map((id) => EXERCISES[id]);
    expect(all.filter((e) => e.pattern === 'ziehen').length).toBeGreaterThanOrEqual(2 * all.filter((e) => e.pattern === 'druecken').length);
    for (const u of ['A', 'B', 'C'] as Unit[]) expect(p.units[u].items.some((i) => EXERCISES[i.id].pattern === 'po')).toBe(true);
    expect(new Set(ids(p)).size).toBe(ids(p).length);
  });
  it('Knieprobleme: keine knielastigen Übungen', () => {
    const p = buildPlan({ ...base, issues: ['knie'] });
    for (const id of ids(p)) expect(META[id].avoid ?? []).not.toContain('knie');
  });
  it('ohne Geräte nur Körpergewicht', () => {
    const p = buildPlan({ ...base, place: 'koerper', minutes: 60 });
    for (const id of ids(p)) expect(EXERCISES[id].equipment).toBe('koerper');
    for (const u of ['A', 'B', 'C'] as Unit[]) expect(p.units[u].items).toHaveLength(4);
  });
  it('nur Hanteln: keine Maschinen und kein Kabel', () => {
    const p = buildPlan({ ...base, place: 'hanteln' });
    for (const id of ids(p)) expect(['kurzhantel', 'langhantel', 'koerper']).toContain(EXERCISES[id].equipment);
  });
  it('Einsteiger bekommen keine Fortgeschrittenen-Übungen', () => {
    for (const e of available({ ...base, level: 'einsteiger' })) expect(META[e.id].adv).toBeFalsy();
  });
  it('Schwerpunkt Arme bringt Armübungen in den Plan', () => {
    const p = buildPlan({ ...base, focus: ['arme'], minutes: 75 });
    expect(ids(p).some((id) => EXERCISES[id].pattern === 'arme')).toBe(true);
  });
  it('Ziel Kraft setzt 5–8 Wiederholungen bei Grundübungen', () => {
    const p = buildPlan({ ...base, goal: 'kraft' });
    expect(Object.values(p.setOverrides).length).toBeGreaterThan(3);
    expect(Object.values(p.setOverrides)[0]).toEqual({ sets: 3, repMin: 5, repMax: 8 });
  });
  it('große Übungen zuerst, Bauch zum Schluss', () => {
    const p = buildPlan({ ...base });
    const a = p.units.A.items.map((i) => EXERCISES[i.id]);
    expect(META[a[0].id].compound).toBe(true);
    const coreIdx = a.findIndex((e) => e.pattern === 'rumpf');
    if (coreIdx >= 0) expect(coreIdx).toBe(a.length - 1);
  });
});
