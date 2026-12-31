import type { ISODate } from './dates';

export type Unit = 'A' | 'B' | 'C';
export type DayKind = Unit | 'R' | 'S' | 'PREP' | 'OFF';
export type Decision = 'up' | 'same' | 'down';
/** weight: normales Gewicht; assisted: Gegengewicht (weniger = schwerer); bodyweight: nur Wiederholungen */
export type LoadMode = 'weight' | 'assisted' | 'bodyweight';
export type Pattern = 'po' | 'beine' | 'ziehen' | 'druecken' | 'arme' | 'rumpf';
export type Equipment = 'maschine' | 'kabel' | 'kurzhantel' | 'langhantel' | 'koerper';
/** Wie das Gewicht aufgelegt wird – wichtig für den Scheiben-Rechner */
export type LoadType = 'steck' | 'stange' | 'scheiben' | 'kurzhantel' | 'keins';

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
  /** Kategorie für Prinzipien-Check und „gleicher Effekt“ beim Tauschen */
  pattern: Pattern;
  equipment: Equipment;
  /** trainierte Muskeln, kurz */
  muscles: string;
  cue: string;
  /** Einheit der Wiederholungen, z. B. „Sek.“ beim Unterarmstütz (Standard: Wdh.) */
  repUnit?: string;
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
  /** verfügbare Hantelscheiben im Gym (kg) */
  plates?: number[];
  createdAt: number;
  /** Zeitpunkt des letzten Backups (für die Erinnerung) */
  lastBackupAt?: number;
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

/** Persönliche Einstellungen pro Übung (Gerät, Vorgaben) */
export interface ExerciseSettings {
  exerciseId: string;
  /** z. B. Sitz 4, Polster 6 */
  machine?: { name: string; value: string }[];
  note?: string;
  loadType?: LoadType;
  /** Leergewicht der Stange bzw. des Schlittens */
  emptyKg?: number;
  sets?: number;
  repMin?: number;
  repMax?: number;
  step?: number;
}

/** Eigener Plan pro Einheit (überschreibt den Standard) */
export interface PlanOverride {
  unit: Unit;
  exercises: string[];
}

// ── Messungen (Vorher / Nachher, Check-ins) ──
export type CheckKind = 'start' | 'mid' | 'end' | 'monthly' | 'belly';
export type MeasureKey =
  | 'weight' | 'chest' | 'arm' | 'waist' | 'belly' | 'hip' | 'thigh'
  | 'pushups' | 'plank' | 'wallsit' | 'reach' | 'pulse'
  | 'rBack' | 'rPosture' | 'rEnergy' | 'rSelf';

export type Check = { id: string; kind: CheckKind; date: ISODate; pants?: string; pantsFit?: 'zu eng' | 'knapp' | 'passt' | 'zu weit'; note?: string; updatedAt?: number } & Partial<Record<MeasureKey, number>>;

export type PhotoView = 'front' | 'side' | 'back';
export interface Photo { key: string; checkId: string; view: PhotoView; date: ISODate; data: string }
