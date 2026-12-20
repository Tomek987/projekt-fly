import type { ISODate } from './dates';

export type Unit = 'A' | 'B' | 'C';
export type DayKind = Unit | 'R' | 'S' | 'PREP' | 'OFF';
export type Decision = 'up' | 'same' | 'down';
/** weight: normales Gewicht; assisted: Gegengewicht (weniger = schwerer); bodyweight: nur Wiederholungen */
export type LoadMode = 'weight' | 'assisted' | 'bodyweight';

export interface Exercise {
  id: string;
  name: string;
  gymName: string;
  sets: number;
  repMin: number;
  repMax: number;
  perSide?: 'Seite' | 'Bein';
  /** Steigerungsschritt in kg */
  step: number;
  mode: LoadMode;
  sketch: string;
  /** Kategorie für Prinzipien-Check */
  pattern: 'po' | 'beine' | 'ziehen' | 'druecken' | 'rumpf';
  cue: string;
}

export interface MobilityExercise {
  id: string;
  name: string;
  gymName: string;
  dose: string;
  description: string;
  sketch: string;
}

export interface Profile {
  id: 'me';
  name?: string;
  sex: 'm' | 'w';
  age: number;
  heightCm: number;
  startWeight: number;
  goalWeight: number;
  goalDate: ISODate;
  bookStart: ISODate;
  /** Montag von Woche 1 */
  week1: ISODate;
  /** Wochentage 0–6 für die Einheiten. C darf zwei Tage haben (flexibel). */
  days: { A: number; B: number; C: number[] };
  wakeTraining: string;
  wakeOther: string;
  bedTime: string;
  /** Umstellungsplan */
  wakeNow?: string;
  wakeShiftStart?: ISODate;
  why?: string;
  healthNoteSeen?: boolean;
  kcal?: number;
  protein?: number;
  fat?: number;
  carbs?: number;
  createdAt: number;
}

export interface SetEntry {
  kg?: number;
  reps?: number;
}

export interface ExerciseLog {
  /** `${date}|${exerciseId}` */
  key: string;
  date: ISODate;
  exerciseId: string;
  unit: Unit;
  week: number;
  deload: boolean;
  sets: SetEntry[];
  rir?: number;
  techniqueBad?: boolean;
  pain?: boolean;
  /** vom System vorgeschlagen */
  suggested?: Decision;
  /** vom Nutzer gewählt (überschreibt) */
  decision?: Decision;
}

export interface DayLog {
  date: ISODate;
  wokeAt?: string;
  weight?: number;
  steps?: number;
  sleepH?: number;
  warmup?: Record<string, boolean>;
  stepperLevel?: number;
  stepperDone?: boolean;
  mobility?: Record<string, boolean>;
  mobilityDoneAt?: string;
  energy?: number;
  proteinOk?: boolean;
  bedOk?: boolean;
  notes?: string;
  bagPacked?: boolean;
  breakfastReady?: boolean;
  cardioType?: string;
  cardioMin?: number;
  kcal?: number;
  proteinG?: number;
  badSleep?: boolean;
  sick?: boolean;
  /** an einem C-Tag bewusst Ruhetag gewählt */
  skipC?: boolean;
}
