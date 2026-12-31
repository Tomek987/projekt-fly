import { addDays, diffDays, type ISODate } from './dates';
import { totalWeeks } from './plan';
import { average } from './nutrition';
import { hasData, workingWeight } from './progression';
import type { Check, CheckKind, DayLog, Exercise, ExerciseLog, MeasureKey, Profile } from './types';

export interface CheckSlot { id: string; kind: CheckKind; date: ISODate; week: number }

export const KIND_TITLE: Record<CheckKind, string> = {
  start: 'Start-Messung', mid: 'Halbzeit-Messung', end: 'End-Messung', monthly: 'Monats-Check', belly: 'Bauch-Check',
};

/** Was wird bei welcher Messung abgefragt? */
export const KIND_PARTS: Record<CheckKind, { body: boolean; photos: boolean; fitness: boolean; feel: boolean; bellyOnly?: boolean }> = {
  start: { body: true, photos: true, fitness: true, feel: true },
  mid: { body: true, photos: true, fitness: true, feel: true },
  end: { body: true, photos: true, fitness: true, feel: true },
  monthly: { body: true, photos: true, fitness: false, feel: false },
  belly: { body: false, photos: false, fitness: false, feel: false, bellyOnly: true },
};

export const isFull = (k: CheckKind) => k === 'start' || k === 'mid' || k === 'end';

/** Sonntag (Ende) der Woche n */
const sundayOf = (p: Profile, week: number) => addDays(p.week1, week * 7 - 1);

/**
 * Messplan:
 * - Start: Sonntag vor Woche 1 (frühestens am Buchstart)
 * - Halbzeit: Sonntag der mittleren Woche
 * - Ende: am Zieldatum
 * - Monats-Check (Maße + Fotos): Sonntag jeder 4. Woche
 * - Bauch-Check: Sonntag jeder 2. Woche dazwischen
 * Zwischen-Checks, die weniger als 10 Tage neben einer großen Messung liegen, fallen weg.
 */
export function checkPlan(p: Profile): CheckSlot[] {
  const total = totalWeeks(p);
  const startDate = addDays(p.week1, -1) < p.bookStart ? p.bookStart : addDays(p.week1, -1);
  const midWeek = Math.round(total / 2);
  const full: CheckSlot[] = [
    { id: 'start', kind: 'start', date: startDate, week: 0 },
    { id: 'mid', kind: 'mid', date: sundayOf(p, midWeek), week: midWeek },
    { id: 'end', kind: 'end', date: p.goalDate, week: total },
  ];
  const near = (d: ISODate) => full.some((f) => Math.abs(diffDays(d, f.date)) < 10);
  const extra: CheckSlot[] = [];
  for (let w = 2; w <= total; w += 2) {
    const date = sundayOf(p, w);
    if (date >= p.goalDate || near(date)) continue;
    const kind: CheckKind = w % 4 === 0 ? 'monthly' : 'belly';
    extra.push({ id: `${kind === 'monthly' ? 'm' : 'b'}-${date}`, kind, date, week: w });
  }
  return [...full, ...extra].sort((a, b) => (a.date < b.date ? -1 : 1));
}

export function hasValues(c: Check | undefined): boolean {
  if (!c) return false;
  return MEASURES.some((m) => typeof c[m.key] === 'number') || !!c.pantsFit;
}

/** Welcher Check soll an diesem Tag als Karte erscheinen? (fällig und noch nicht gemacht) */
export function dueCheck(p: Profile, date: ISODate, checks: Map<string, Check>): CheckSlot | undefined {
  return checkPlan(p).find((s) => {
    if (hasValues(checks.get(s.id)) && date !== s.date) return false;
    const before = s.kind === 'start' ? Math.max(0, diffDays(s.date, p.bookStart)) : isFull(s.kind) ? 3 : 0;
    const after = isFull(s.kind) ? 6 : 2;
    const off = diffDays(date, s.date);
    return off >= -before && off <= after;
  });
}

export function nextCheck(p: Profile, today: ISODate, checks: Map<string, Check>): CheckSlot | undefined {
  return checkPlan(p).find((s) => !hasValues(checks.get(s.id)) && (s.date >= today || diffDays(today, s.date) <= (isFull(s.kind) ? 6 : 2)));
}

// ── Messwerte ──
export type Group = 'body' | 'fitness' | 'feel';
export interface MeasureDef { key: MeasureKey; label: string; unit: string; group: Group; better?: 'up' | 'down'; how: string; decimal?: boolean; num?: number }

export const MEASURES: MeasureDef[] = [
  { key: 'weight', label: 'Gewicht', unit: 'kg', group: 'body', better: 'down', how: 'Morgens, nüchtern, nach der Toilette.', decimal: true },
  { key: 'chest', label: 'Brust', unit: 'cm', group: 'body', how: 'Auf Höhe der Brustwarzen, beim Ausatmen.', decimal: true, num: 1 },
  { key: 'arm', label: 'Oberarm', unit: 'cm', group: 'body', how: 'Rechts, dickste Stelle, Arm hängt locker.', decimal: true, num: 2 },
  { key: 'waist', label: 'Taille', unit: 'cm', group: 'body', better: 'down', how: 'Schmalste Stelle, über dem Nabel.', decimal: true, num: 3 },
  { key: 'belly', label: 'Bauch', unit: 'cm', group: 'body', better: 'down', how: 'Genau auf Nabelhöhe, Bauch entspannt.', decimal: true, num: 4 },
  { key: 'hip', label: 'Po / Hüfte', unit: 'cm', group: 'body', how: 'Breiteste Stelle des Pos.', decimal: true, num: 5 },
  { key: 'thigh', label: 'Oberschenkel', unit: 'cm', group: 'body', how: 'Rechts, dickste Stelle direkt unter dem Po.', decimal: true, num: 6 },
  { key: 'pushups', label: 'Liegestütze', unit: 'Wdh.', group: 'fitness', better: 'up', how: 'Saubere Liegestütze am Stück, bis nichts mehr geht. Auch auf Knien möglich – dann jedes Mal gleich.' },
  { key: 'plank', label: 'Unterarmstütz', unit: 'Sek.', group: 'fitness', better: 'up', how: 'Plank auf den Unterarmen, Körper gerade wie ein Brett. Zeit stoppen, bis die Hüfte absackt.' },
  { key: 'wallsit', label: 'Wandsitzen', unit: 'Sek.', group: 'fitness', better: 'up', how: 'Rücken an die Wand, Knie im rechten Winkel wie auf einem Stuhl. Zeit stoppen.' },
  { key: 'reach', label: 'Finger-Boden-Abstand', unit: 'cm', group: 'fitness', better: 'down', how: 'Beine gestreckt, langsam nach vorne beugen. Abstand Fingerspitzen bis Boden messen. Berührst du den Boden: 0.', decimal: true },
  { key: 'pulse', label: 'Ruhepuls', unit: '/min', group: 'fitness', better: 'down', how: 'Morgens im Bett vor dem Aufstehen: 30 Sekunden Puls zählen und mal 2 nehmen (oder Uhr/Handy).' },
  { key: 'rBack', label: 'Rücken', unit: '/10', group: 'feel', better: 'up', how: '10 = keine Beschwerden' },
  { key: 'rPosture', label: 'Haltung', unit: '/10', group: 'feel', better: 'up', how: '10 = aufrecht und stolz' },
  { key: 'rEnergy', label: 'Energie', unit: '/10', group: 'feel', better: 'up', how: '10 = voller Energie' },
  { key: 'rSelf', label: 'Selbstbild', unit: '/10', group: 'feel', better: 'up', how: '10 = ich fühle mich richtig wohl' },
];
export const MEASURE: Record<MeasureKey, MeasureDef> = Object.fromEntries(MEASURES.map((m) => [m.key, m])) as Record<MeasureKey, MeasureDef>;
export const BODY_KEYS = MEASURES.filter((m) => m.group === 'body' && m.num).map((m) => m.key);

export function bmi(weightKg: number, heightCm: number): number {
  return Math.round((weightKg / (heightCm / 100) ** 2) * 10) / 10;
}

/** Taille-zu-Größe-Verhältnis (unter 0,5 gilt als gesund) */
export function waistToHeight(waistCm: number, heightCm: number): number {
  return Math.round((waistCm / heightCm) * 100) / 100;
}

export interface Delta { diff: number; improved?: boolean }
export function delta(def: Pick<MeasureDef, 'better'>, from?: number, to?: number): Delta | undefined {
  if (from === undefined || to === undefined) return undefined;
  const diff = Math.round((to - from) * 100) / 100;
  if (!def.better || diff === 0) return { diff };
  return { diff, improved: def.better === 'up' ? diff > 0 : diff < 0 };
}

/** Verlauf eines Maßes über alle Messungen (nach Datum) */
export function measureSeries(checks: Check[], key: MeasureKey): { date: ISODate; y: number; id: string }[] {
  return checks
    .filter((c) => typeof c[key] === 'number')
    .sort((a, b) => (a.date < b.date ? -1 : 1))
    .map((c) => ({ date: c.date, y: c[key] as number, id: c.id }));
}

/** Gewicht für eine Messung: eingetragener Wert, sonst Tageswert an dem Tag (oder bis 3 Tage davor). */
export function weightFor(c: Check | undefined, days: Map<string, DayLog>): number | undefined {
  if (!c) return undefined;
  if (typeof c.weight === 'number') return c.weight;
  for (let i = 0; i <= 3; i++) {
    const w = days.get(addDays(c.date, -i))?.weight;
    if (typeof w === 'number') return w;
  }
  return undefined;
}

// ── Automatische Vergleiche ──
export interface StrengthCompare { id: string; first: number; last: number; firstDate: ISODate; lastDate: ISODate; diff: number; pct: number }

/** Kraft: erstes und letztes Arbeitsgewicht (ohne Deload) pro Übung. Unterstützte Übungen: weniger = stärker. */
export function strengthCompare(exs: Exercise[], logs: ExerciseLog[]): StrengthCompare[] {
  const out: StrengthCompare[] = [];
  for (const ex of exs) {
    if (ex.mode === 'bodyweight') continue;
    const l = logs.filter((x) => x.exerciseId === ex.id && !x.deload && hasData(x)).sort((a, b) => (a.date < b.date ? -1 : 1));
    const pts = l.map((x) => ({ date: x.date, kg: workingWeight(ex, x) })).filter((x): x is { date: ISODate; kg: number } => typeof x.kg === 'number');
    if (pts.length < 2) continue;
    const a = pts[0];
    const b = pts[pts.length - 1];
    const diff = Math.round((b.kg - a.kg) * 10) / 10;
    out.push({ id: ex.id, first: a.kg, last: b.kg, firstDate: a.date, lastDate: b.date, diff, pct: a.kg ? Math.round(((ex.mode === 'assisted' ? -diff : diff) / a.kg) * 100) : 0 });
  }
  return out.sort((x, y) => y.pct - x.pct);
}

export interface HabitCompare { label: string; unit: string; first?: number; last?: number; better: 'up' | 'down'; time?: boolean }

/** Alltag: Durchschnitt der ersten 14 Tage ab Woche 1 gegen die letzten 14 Tage bis heute. */
export function habitCompare(p: Profile, days: DayLog[], today: ISODate): HabitCompare[] {
  const firstFrom = p.week1;
  const firstTo = addDays(p.week1, 13);
  const end = today < p.goalDate ? today : p.goalDate;
  const lastFrom = addDays(end, -13);
  const enough = diffDays(end, p.week1) >= 27; // erst ab Woche 5 vergleichen, sonst überlappt es
  const pick = (from: ISODate, to: ISODate, f: (d: DayLog) => number | undefined) =>
    average(days.filter((d) => d.date >= from && d.date <= to).map(f).filter((x): x is number => typeof x === 'number'));
  const toMin = (t?: string) => (t ? Number(t.slice(0, 2)) * 60 + Number(t.slice(3, 5)) : undefined);
  const rows: [string, string, 'up' | 'down', (d: DayLog) => number | undefined, boolean?][] = [
    ['Schritte pro Tag', '', 'up', (d) => d.steps],
    ['Schlaf', 'h', 'up', (d) => d.sleepH],
    ['Aufstehzeit', 'Uhr', 'down', (d) => toMin(d.wokeAt), true],
    ['Energie', '/5', 'up', (d) => d.energy],
  ];
  return rows.map(([label, unit, better, f, time]) => {
    const first = pick(firstFrom, firstTo, f);
    const last = enough ? pick(lastFrom, end, f) : undefined;
    const r = (v?: number) => (v === undefined || Number.isNaN(v) ? undefined : Math.round(v * 10) / 10);
    return { label, unit, better, first: r(first), last: r(last), time };
  });
}

/**
 * Backup-Erinnerung nach Bedarf:
 * - nur wenn sich seit dem letzten Backup etwas geändert hat,
 * - und entweder 14 Tage seit dem letzten Backup (bzw. seit Profil-Anlage) vergangen sind
 * - oder eine große Messung (mit Fotos) nach dem letzten Backup eingetragen wurde (ab 30 Min. danach).
 */
export function backupDue(p: Profile, now: number, lastChange: number | undefined, fullCheckChangedAt?: number): boolean {
  const last = p.lastBackupAt ?? 0;
  if (!lastChange || lastChange <= last) return false;
  if (fullCheckChangedAt && fullCheckChangedAt > last && now - fullCheckChangedAt >= 30 * 60_000) return true;
  return now - Math.max(last, p.createdAt) >= 14 * 86_400_000;
}
