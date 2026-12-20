import { addDays, diffDays, mondayOf, weekday, type ISODate } from './dates';
import type { DayKind, Exercise, Profile, Unit } from './types';

export interface Phase {
  key: 'einstieg' | 'block' | 'deload' | 'endspurt';
  name: string;
  /** Ziel-Reserve als Anzeige-Text */
  rir: string;
  /** Satzzahl auf 2 begrenzt */
  reducedSets: boolean;
  deload: boolean;
}

const EINSTIEG: Phase = { key: 'einstieg', name: 'Einstieg', rir: '3', reducedSets: true, deload: false };
const DELOAD: Phase = { key: 'deload', name: 'Deload', rir: '3', reducedSets: true, deload: true };
const ENDSPURT: Phase = { key: 'endspurt', name: 'Endspurt', rir: '1', reducedSets: false, deload: false };
const block = (n: number): Phase => ({ key: 'block', name: `Block ${n}`, rir: n === 1 ? '2' : '1–2', reducedSets: false, deload: false });

/** Anzahl Trainingswochen von Woche 1 bis zum Zieldatum. */
export function totalWeeks(p: Pick<Profile, 'week1' | 'goalDate'>): number {
  return Math.max(1, Math.ceil((diffDays(p.goalDate, p.week1) + 1) / 7));
}

/**
 * Baut die Phasen für jede Woche (Index 0 = Woche 1).
 * Für 26 Wochen ergibt das exakt: 1–3 Einstieg, 4–8 Block 1, 9 Deload,
 * 10–12 Block 2, 13 Deload, 14–19 Block 3, 20 Deload, 21–26 Endspurt.
 */
export function buildPhases(total: number): Phase[] {
  const out: Phase[] = [];
  const intro = Math.min(3, total);
  for (let i = 0; i < intro; i++) out.push(EINSTIEG);
  const rest = total - intro;
  let end = Math.min(6, rest);
  let middle = rest - end;
  const lens = [5, 3, 6];
  let i = 0;
  while (middle > 0) {
    const L = lens[i] ?? 6;
    if (middle <= L + 1) {
      if (middle >= 3) {
        for (let k = 0; k < middle - 1; k++) out.push(block(i + 1));
        out.push(DELOAD);
      } else {
        end += middle;
      }
      middle = 0;
    } else {
      for (let k = 0; k < L; k++) out.push(block(i + 1));
      out.push(DELOAD);
      middle -= L + 1;
      i++;
    }
  }
  for (let k = 0; k < end; k++) out.push(ENDSPURT);
  return out;
}

/** Woche (1-basiert) für ein Datum; 0 = vor Woche 1. */
export function weekNumber(p: Pick<Profile, 'week1'>, d: ISODate): number {
  const diff = diffDays(d, p.week1);
  if (diff < 0) return 0;
  return Math.floor(diff / 7) + 1;
}

export function phaseFor(p: Pick<Profile, 'week1' | 'goalDate'>, d: ISODate): Phase | undefined {
  const w = weekNumber(p, d);
  if (w < 1) return undefined;
  const phases = buildPhases(totalWeeks(p));
  return phases[w - 1];
}

export interface CContext {
  /** Gibt es an diesem Datum bereits Einträge einer C-Einheit? */
  hasC: (d: ISODate) => boolean;
  /** Hat der Nutzer an diesem Datum bewusst „heute Ruhetag“ gewählt? */
  skipC: (d: ISODate) => boolean;
}

const noC: CContext = { hasC: () => false, skipC: () => false };

/**
 * Was für ein Tag ist d?
 * C ist flexibel: Sind mehrere C-Tage erlaubt (z. B. Fr und Sa), zeigt jeder
 * „C möglich“, bis an einem davon trainiert wurde – die anderen werden dann Ruhetag.
 */
export function dayKind(p: Profile, d: ISODate, ctx: CContext = noC): DayKind {
  if (diffDays(d, p.bookStart) < 0) return 'OFF';
  if (diffDays(d, p.goalDate) > 0) return 'OFF';
  if (diffDays(d, p.week1) < 0) return 'PREP';
  const wd = weekday(d);
  if (wd === p.days.A) return 'A';
  if (wd === p.days.B) return 'B';
  if (p.days.C.includes(wd)) {
    if (ctx.hasC(d)) return 'C';
    if (ctx.skipC(d)) return wd === 0 ? 'S' : 'R';
    const mon = mondayOf(d);
    for (const other of p.days.C) {
      if (other === wd) continue;
      const od = addDays(mon, other === 0 ? 6 : other - 1);
      if (ctx.hasC(od)) return wd === 0 ? 'S' : 'R';
    }
    return 'C';
  }
  return wd === 0 ? 'S' : 'R';
}

export interface Prescription {
  sets: number;
  /** Sätze, die angezeigt, aber gesperrt sind (z. B. „ab Woche 4“) */
  locked: number;
  lockedReason?: string;
  repMin: number;
  repMax: number;
  rir: string;
  deload: boolean;
}

export interface DayFlags {
  /** Wiedereinstieg nach Krankheit: Woche mit 2 Sätzen */
  reentry?: boolean;
  /** schlecht geschlafen: Ziel-Reserve 3 */
  badSleep?: boolean;
}

export function prescribe(ex: Exercise, phase: Phase, flags: DayFlags = {}): Prescription {
  const reduced = phase.reducedSets || !!flags.reentry;
  const sets = reduced ? Math.min(2, ex.sets) : ex.sets;
  const locked = ex.sets - sets;
  let lockedReason: string | undefined;
  if (locked > 0) {
    lockedReason = phase.key === 'einstieg' ? 'ab Woche 4' : phase.deload ? 'Deload' : 'Wiedereinstieg';
  }
  return {
    sets,
    locked,
    lockedReason,
    repMin: ex.repMin,
    repMax: ex.repMax,
    rir: flags.badSleep ? '3' : phase.rir,
    deload: phase.deload,
  };
}

export function unitForKind(k: DayKind): Unit | undefined {
  return k === 'A' || k === 'B' || k === 'C' ? k : undefined;
}

/** Nächste Trainingseinheit ab (exklusive) d – für „Morgen: Einheit X“. */
export function nextUnitAfter(p: Profile, d: ISODate, ctx: CContext = noC): { date: ISODate; unit: Unit } | undefined {
  for (let i = 1; i <= 7; i++) {
    const nd = addDays(d, i);
    const u = unitForKind(dayKind(p, nd, ctx));
    if (u) return { date: nd, unit: u };
  }
  return undefined;
}
