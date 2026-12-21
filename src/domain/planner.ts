import { CATALOG, EXERCISES, UNIT_PLAN } from '../content/exercises';
import { META, type Issue } from '../content/plannerMeta';
import type { Exercise, Pattern, Unit } from './types';

export type Goal = 'abnehmen' | 'muskeln' | 'haltung' | 'kraft' | 'fit';
export type Focus = 'po' | 'beine' | 'ruecken' | 'brust' | 'schultern' | 'arme' | 'bauch';
export type Place = 'studio' | 'hanteln' | 'koerper';
export type Level = 'einsteiger' | 'fortgeschritten';
export type { Issue };

export interface PlannerInput {
  goal?: Goal;
  focus: Focus[];
  minutes?: number;
  place?: Place;
  level?: Level;
  issues: Issue[];
}

export const GOAL_LABEL: Record<Goal, string> = { abnehmen: 'Abnehmen', muskeln: 'Muskelaufbau', haltung: 'Bessere Haltung', kraft: 'Mehr Kraft', fit: 'Fit & gesund' };
export const FOCUS_LABEL: Record<Focus, string> = { po: 'Po', beine: 'Beine', ruecken: 'Rücken', brust: 'Brust', schultern: 'Schultern', arme: 'Arme', bauch: 'Bauch' };
export const PLACE_LABEL: Record<Place, string> = { studio: 'Fitnessstudio', hanteln: 'Nur Hanteln', koerper: 'Ohne Geräte' };
export const LEVEL_LABEL: Record<Level, string> = { einsteiger: 'Einsteiger / Wiedereinstieg', fortgeschritten: 'Fortgeschritten' };
export const ISSUE_LABEL: Record<Issue, string> = { knie: 'Knie', ruecken: 'Rücken', schulter: 'Schulter' };

// ───────────────────────── Freitext verstehen ─────────────────────────

const PAIN = /(schmerz|weh|zwick|problem|verletz|arthrose|meniskus|bandscheibe|op\b|operiert|empfindlich|kaputt|beschwerd|reizt|instabil)/;

/** Erkennt Ziel, Schwerpunkte, Zeit, Ort, Erfahrung und Beschwerden in einem freien Satz. */
export function parseWish(text: string): { input: Partial<PlannerInput>; found: string[] } {
  const t = text.toLowerCase().replace(/ß/g, 'ss');
  const parts = t.split(/[.,;!?\n]|\bund\b|\baber\b/).map((x) => x.trim()).filter(Boolean);
  const focus = new Set<Focus>();
  const issues = new Set<Issue>();
  const found: string[] = [];
  const input: Partial<PlannerInput> = {};

  for (const p of parts) {
    const pain = PAIN.test(p);
    if (/knie/.test(p)) issues.add('knie');
    if (/(rücken|ruecken|kreuz\b|lws|bandscheibe)/.test(p)) {
      if (pain) issues.add('ruecken');
      else focus.add('ruecken');
    }
    if (/schulter/.test(p)) {
      if (pain) issues.add('schulter');
      else focus.add('schultern');
    }
    if (/(\bpo\b|popo|gesäs|gesaess|hintern|glute|booty|runder po)/.test(p)) focus.add('po');
    if (/(bein|oberschenkel|wade)/.test(p) && !/beinpresse/.test(p)) focus.add('beine');
    if (/(brust|pecs)/.test(p)) focus.add('brust');
    if (/(\barm|bizeps|trizeps|oberarm)/.test(p)) focus.add('arme');
    if (/(bauch|core|sixpack|six pack|rumpf|taille)/.test(p)) focus.add('bauch');
  }

  const min = t.match(/(\d{2,3})\s*(min|minuten)/);
  const hours = t.match(/(\d+(?:[.,]\d+)?|eine|einer|anderthalb|eineinhalb)\s*(std|stunde)/);
  if (min) input.minutes = Number(min[1]);
  else if (hours) {
    const h = hours[1];
    input.minutes = h === 'eine' || h === 'einer' ? 60 : h === 'anderthalb' || h === 'eineinhalb' ? 90 : Math.round(Number(h.replace(',', '.')) * 60);
  } else if (/halbe stunde/.test(t)) input.minutes = 30;

  if (/(zu ?hause|daheim|ohne gerät|ohne geraet|ohne equipment|körpergewicht|koerpergewicht|wohnzimmer)/.test(t)) {
    input.place = /hantel/.test(t) ? 'hanteln' : 'koerper';
  } else if (/nur (kurz)?hantel/.test(t)) input.place = 'hanteln';
  else if (/(studio|gym|fitnesscenter|maschinen|geräte|geraete)/.test(t)) input.place = 'studio';

  if (/(abnehm|fett|gewicht verlier|schlank|kilos? weg|abspeck|diät|diaet)/.test(t)) input.goal = 'abnehmen';
  else if (/(haltung|rundrücken|rundruecken|gerade(r)? (stehen|sitzen)|schreibtisch|nacken)/.test(t)) input.goal = 'haltung';
  else if (/(kraft|stärker|staerker|schwerer heben)/.test(t)) input.goal = 'kraft';
  else if (/(muskel|aufbau|masse|definier|straff)/.test(t)) input.goal = 'muskeln';
  else if (/(fit|gesund|beweglich)/.test(t)) input.goal = 'fit';

  if (/(anfänger|anfaenger|einsteiger|lange nicht|lange pause|wiedereinst|neu im|noch nie|untrainiert)/.test(t)) input.level = 'einsteiger';
  else if (/(fortgeschritten|erfahren|jahre(n)? trainiert|schon lange|regelmässig|regelmaessig)/.test(t)) input.level = 'fortgeschritten';

  if (input.goal) found.push(`Ziel: ${GOAL_LABEL[input.goal]}`);
  if (focus.size) found.push(`Schwerpunkt: ${[...focus].map((f) => FOCUS_LABEL[f]).join(', ')}`);
  if (input.minutes) found.push(`Zeit: ${input.minutes} Min.`);
  if (input.place) found.push(`Ort: ${PLACE_LABEL[input.place]}`);
  if (input.level) found.push(`Erfahrung: ${LEVEL_LABEL[input.level]}`);
  if (issues.size) found.push(`Beschwerden: ${[...issues].map((i) => ISSUE_LABEL[i]).join(', ')}`);

  input.focus = [...focus];
  input.issues = [...issues];
  return { input, found };
}

// ───────────────────────── Plan berechnen ─────────────────────────

interface Slot { p: Pattern[]; tags: string[]; compound?: boolean; prio: number; focus: Focus; why: string }

const TEMPLATES: Record<Unit, { title: string; slots: Slot[] }> = {
  A: {
    title: 'Po & Beine + Rücken',
    slots: [
      { p: ['po'], tags: ['bruecke', 'hinge'], compound: true, prio: 10, focus: 'po', why: 'Große Po-Übung – der wichtigste Muskel für Kraft und Kalorienverbrauch' },
      { p: ['beine'], tags: ['knie-dominant'], compound: true, prio: 9, focus: 'beine', why: 'Grundübung für die Beine' },
      { p: ['ziehen'], tags: ['vertikal'], compound: true, prio: 9, focus: 'ruecken', why: 'Ziehen von oben – breiter Rücken' },
      { p: ['ziehen'], tags: ['horizontal'], compound: true, prio: 8, focus: 'ruecken', why: 'Rudern – Rücken und Haltung' },
      { p: ['beine'], tags: ['beuger'], prio: 6, focus: 'beine', why: 'Oberschenkel-Rückseite, schützt die Knie' },
      { p: ['rumpf'], tags: ['stabil'], prio: 5, focus: 'bauch', why: 'Rumpf stabil – entlastet den Rücken' },
      { p: ['po'], tags: ['seitlich', 'streckung'], prio: 4, focus: 'po', why: 'Po gezielt nachlegen' },
      { p: ['beine'], tags: ['wade', 'strecker', 'innen'], prio: 2, focus: 'beine', why: 'Ergänzung Beine' },
    ],
  },
  B: {
    title: 'Oberkörper & Haltung',
    slots: [
      { p: ['druecken'], tags: ['brust'], compound: true, prio: 10, focus: 'brust', why: 'Grundübung Drücken – Brust, Schulter, Trizeps' },
      { p: ['ziehen'], tags: ['horizontal'], compound: true, prio: 10, focus: 'ruecken', why: 'Rudern als Gegenstück zum Drücken' },
      { p: ['ziehen'], tags: ['hinten', 'haltung'], prio: 8, focus: 'ruecken', why: 'Hintere Schulter – zieht die Schultern zurück (Haltung)' },
      { p: ['druecken'], tags: ['schulter'], compound: true, prio: 7, focus: 'schultern', why: 'Schultern' },
      { p: ['po'], tags: ['seitlich', 'streckung', 'bruecke'], prio: 6, focus: 'po', why: 'Leichte Po-Arbeit – so trainierst du den Po 3× pro Woche' },
      { p: ['rumpf'], tags: ['anti-rotation', 'stabil', 'rotation'], prio: 5, focus: 'bauch', why: 'Rumpf gegen Verdrehen stabil' },
      { p: ['arme'], tags: ['bizeps'], prio: 2, focus: 'arme', why: 'Bizeps' },
      { p: ['arme'], tags: ['trizeps'], prio: 2, focus: 'arme', why: 'Trizeps' },
    ],
  },
  C: {
    title: 'Ganzkörper',
    slots: [
      { p: ['po'], tags: ['hinge'], compound: true, prio: 10, focus: 'po', why: 'Hüftbeuge – Po und Oberschenkel-Rückseite' },
      { p: ['po', 'beine'], tags: ['einbeinig'], compound: true, prio: 9, focus: 'po', why: 'Einbeinig – gleicht Seitenunterschiede aus' },
      { p: ['ziehen'], tags: ['vertikal'], compound: true, prio: 9, focus: 'ruecken', why: 'Ziehen von oben' },
      { p: ['druecken'], tags: ['brust'], compound: true, prio: 8, focus: 'brust', why: 'Drücken' },
      { p: ['ziehen'], tags: ['hinten', 'haltung'], prio: 7, focus: 'ruecken', why: 'Haltung: hintere Schulter und oberer Rücken' },
      { p: ['po'], tags: ['streckung', 'bruecke', 'seitlich'], prio: 5, focus: 'po', why: 'Zweiter Po-Reiz' },
      { p: ['rumpf'], tags: ['stabil', 'beugen'], prio: 4, focus: 'bauch', why: 'Bauch' },
      { p: ['arme'], tags: ['bizeps', 'trizeps'], prio: 2, focus: 'arme', why: 'Arme' },
      { p: ['druecken'], tags: ['schulter'], prio: 2, focus: 'schultern', why: 'Schultern' },
    ],
  },
};

export interface PlanItem { id: string; why: string }
export interface PlanResult {
  units: Record<Unit, { title: string; items: PlanItem[] }>;
  perUnit: number;
  strengthMin: number;
  notes: string[];
  /** Vorgaben je Übung (nur bei Ziel „Kraft“ geändert) */
  setOverrides: Record<string, { sets: number; repMin: number; repMax: number }>;
}

export function exercisesPerUnit(minutes = 75): number {
  const strength = minutes - 25; // 10 Min. Aufwärmen + 15 Min. Stepper
  return Math.max(3, Math.min(7, Math.round(strength / 8.5)));
}

export function available(input: PlannerInput): Exercise[] {
  const place = input.place ?? 'studio';
  return CATALOG.filter((e) => {
    const m = META[e.id] ?? { tags: [] };
    if (place === 'hanteln' && !(['kurzhantel', 'langhantel', 'koerper'].includes(e.equipment) && !m.gym)) return false;
    if (place === 'koerper' && !(e.equipment === 'koerper' && !m.gym)) return false;
    if (m.avoid?.some((i) => input.issues.includes(i))) return false;
    if (input.level === 'einsteiger' && m.adv) return false;
    return true;
  });
}

function slotPrio(s: Slot, input: PlannerInput): number {
  let p = s.prio;
  if (input.focus.includes(s.focus)) p += 4;
  if (input.goal === 'haltung' && (s.tags.includes('hinten') || s.tags.includes('horizontal'))) p += 3;
  if ((input.goal === 'kraft' || input.goal === 'abnehmen') && s.compound) p += 1.5;
  return p;
}

function score(e: Exercise, s: Slot, input: PlannerInput, used: Set<string>, unit: Unit): number {
  const m = META[e.id] ?? { tags: [] };
  let sc = 0;
  if (m.tags.some((t) => s.tags.includes(t))) sc += 5;
  if (s.compound && m.compound) sc += 2;
  if (!s.compound && !m.compound) sc += 1;
  if ((input.issues.length > 0 || input.level === 'einsteiger') && m.joint) sc += 2;
  if (input.goal === 'kraft' && e.equipment === 'langhantel') sc += 1.5;
  if ((input.place ?? 'studio') === 'studio' && e.equipment === 'koerper' && e.mode === 'bodyweight') sc -= 1.5;
  if (UNIT_PLAN[unit].exercises.includes(e.id)) sc += 1;
  if (used.has(e.id)) sc -= 6;
  return sc;
}

/** Erstellt drei Einheiten (A, B, C) aus dem Katalog. */
export function buildPlan(input: PlannerInput): PlanResult {
  const n = exercisesPerUnit(input.minutes);
  const pool = available(input);
  const used = new Set<string>();
  const notes: string[] = [];
  const units = {} as PlanResult['units'];

  // 1) Slots auswählen (nach Priorität)
  const chosen: Record<Unit, Slot[]> = { A: [], B: [], C: [] };
  for (const u of ['A', 'B', 'C'] as Unit[]) {
    const slots = TEMPLATES[u].slots
      .map((s, i) => ({ s, i, p: slotPrio(s, input) }))
      .filter(({ s }) => pool.some((e) => s.p.includes(e.pattern)))
      .sort((a, b) => b.p - a.p || Number(input.focus.includes(b.s.focus)) - Number(input.focus.includes(a.s.focus)) || a.i - b.i);
    chosen[u] = slots.slice(0, n).map((x) => x.s);
  }

  // 2) Haltung: Ziehen mindestens doppelt so oft wie Drücken (wenn möglich)
  const count = (pat: Pattern) => (['A', 'B', 'C'] as Unit[]).reduce((a, u) => a + chosen[u].filter((s) => s.p.includes(pat)).length, 0);
  for (let guard = 0; guard < 6 && count('ziehen') < 2 * count('druecken'); guard++) {
    let done = false;
    for (const u of ['B', 'C', 'A'] as Unit[]) {
      const push = [...chosen[u]].reverse().find((s) => s.p.includes('druecken') && !input.focus.includes(s.focus) && !(s.tags.includes('brust') && chosen[u].filter((x) => x.p.includes('druecken')).length === 1 && u === 'B'));
      if (!push) continue;
      const alt = TEMPLATES[u].slots.filter((s) => !chosen[u].includes(s) && !s.p.includes('druecken') && pool.some((e) => s.p.includes(e.pattern)))
        .sort((a, b) => (b.p.includes('ziehen') ? 1 : 0) - (a.p.includes('ziehen') ? 1 : 0) || slotPrio(b, input) - slotPrio(a, input))[0];
      if (!alt) continue;
      chosen[u] = chosen[u].map((s) => (s === push ? alt : s));
      done = true;
      break;
    }
    if (!done) break;
  }

  // 3) Übungen für die Slots wählen
  for (const u of ['A', 'B', 'C'] as Unit[]) {
    const items: (PlanItem & { compound: boolean; core: boolean; prio: number })[] = [];
    // Erst die gewählten Slots, dann (falls etwas nicht passt) die nächstbesten als Ersatz
    const backup = TEMPLATES[u].slots.filter((s) => !chosen[u].includes(s)).sort((a, b) => slotPrio(b, input) - slotPrio(a, input));
    for (const s of [...chosen[u], ...backup]) {
      if (items.length >= n) break;
      const cands = pool.filter((e) => s.p.includes(e.pattern) && !items.some((i) => i.id === e.id));
      if (!cands.length) continue;
      const best = cands.map((e, i) => ({ e, i, sc: score(e, s, input, used, u) })).sort((a, b) => b.sc - a.sc || a.i - b.i)[0].e;
      used.add(best.id);
      const m = META[best.id] ?? { tags: [] };
      let why = s.why;
      if (input.focus.includes(s.focus)) why += ' · dein Schwerpunkt';
      if (input.issues.length && m.joint) why += ' · gelenkschonend';
      items.push({ id: best.id, why, compound: !!m.compound, core: best.pattern === 'rumpf', prio: slotPrio(s, input) });
    }
    // Reihenfolge: große Übungen zuerst, Bauch zum Schluss
    items.sort((a, b) => Number(a.core) - Number(b.core) || Number(b.compound) - Number(a.compound) || b.prio - a.prio);
    units[u] = { title: TEMPLATES[u].title, items: items.map(({ id, why }) => ({ id, why })) };
  }

  // 4) Vorgaben je nach Ziel
  const setOverrides: PlanResult['setOverrides'] = {};
  if (input.goal === 'kraft') {
    for (const u of ['A', 'B', 'C'] as Unit[]) {
      for (const it of units[u].items) {
        const e = EXERCISES[it.id];
        if (META[it.id]?.compound && e.mode !== 'bodyweight') setOverrides[it.id] = { sets: 3, repMin: 5, repMax: 8 };
      }
    }
    notes.push('Ziel Kraft: große Übungen mit 5–8 Wiederholungen und etwas längeren Pausen (2–3 Min.).');
  }
  if (input.goal === 'abnehmen') notes.push('Abnehmen passiert vor allem über die Ernährung – das Krafttraining sorgt dafür, dass du Fett statt Muskeln verlierst.');
  if (input.goal === 'haltung') notes.push('Für die Haltung ist mehr Ziehen als Drücken eingeplant, dazu die Morgen-Mobility an Ruhetagen.');
  if (input.issues.length) notes.push(`Wegen ${input.issues.map((i) => ISSUE_LABEL[i]).join(' / ')} sind belastende Übungen weggelassen. Bei Schmerzen bitte ärztlich abklären.`);
  if (input.level === 'einsteiger') notes.push('Für den Einstieg bevorzugt Maschinen – die führen die Bewegung und sind sicherer.');
  if ((input.place ?? 'studio') === 'koerper') notes.push('Ohne Geräte ist Rückentraining schwierig. Ein Widerstandsband (ca. 15 €) macht Rudern zu Hause möglich.');

  return { units, perUnit: n, strengthMin: Math.max(0, (input.minutes ?? 75) - 25), notes, setOverrides };
}

/** Kurzbegründung, welche Muskeln wie oft pro Woche dran sind */
export function weeklyCoverage(plan: PlanResult): { label: string; times: number }[] {
  const all = (['A', 'B', 'C'] as Unit[]).flatMap((u) => plan.units[u].items.map((i) => EXERCISES[i.id]));
  const map: [string, (e: Exercise) => boolean][] = [
    ['Po', (e) => e.pattern === 'po'], ['Beine', (e) => e.pattern === 'beine'], ['Rücken', (e) => e.pattern === 'ziehen'],
    ['Brust & Schultern', (e) => e.pattern === 'druecken'], ['Arme', (e) => e.pattern === 'arme'], ['Bauch', (e) => e.pattern === 'rumpf'],
  ];
  return map.map(([label, f]) => ({ label, times: all.filter(f).length })).filter((x) => x.times > 0);
}
