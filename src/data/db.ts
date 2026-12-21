import Dexie, { type Table } from 'dexie';
import type { DayLog, ExerciseLog, ExerciseSettings, PlanOverride, Profile } from '../domain/types';

/** Lokale Datenbank im Browser (IndexedDB). Nichts verlässt das Gerät. */
export class FlyDB extends Dexie {
  profile!: Table<Profile, string>;
  days!: Table<DayLog, string>;
  logs!: Table<ExerciseLog, string>;
  exSettings!: Table<ExerciseSettings, string>;
  plan!: Table<PlanOverride, string>;

  constructor() {
    super('projekt-fly');
    this.version(1).stores({
      profile: 'id',
      days: 'date',
      logs: 'key, date, exerciseId, unit, [exerciseId+date]',
    });
    // Version 2: Geräte-Einstellungen pro Übung und eigener Trainingsplan
    this.version(2).stores({
      exSettings: 'exerciseId',
      plan: 'unit',
    });
  }
}

export const db = new FlyDB();

/** Bittet den Browser, die Daten dauerhaft zu behalten (nicht automatisch löschen). */
export async function requestPersistence(): Promise<boolean> {
  try {
    if (navigator.storage?.persist) return await navigator.storage.persist();
  } catch {
    /* ignorieren */
  }
  return false;
}

export async function patchDay(date: string, patch: Partial<DayLog>): Promise<void> {
  await db.transaction('rw', db.days, async () => {
    const cur = (await db.days.get(date)) ?? { date };
    await db.days.put({ ...cur, ...patch, date });
  });
}

export interface Backup {
  app: 'projekt-fly';
  version: 1;
  exportedAt: string;
  profile: Profile[];
  days: DayLog[];
  logs: ExerciseLog[];
  exSettings?: ExerciseSettings[];
  plan?: PlanOverride[];
}

export async function exportBackup(): Promise<Backup> {
  return {
    app: 'projekt-fly',
    version: 1,
    exportedAt: new Date().toISOString(),
    profile: await db.profile.toArray(),
    days: await db.days.toArray(),
    logs: await db.logs.toArray(),
    exSettings: await db.exSettings.toArray(),
    plan: await db.plan.toArray(),
  };
}

export async function importBackup(b: Backup): Promise<void> {
  if (b?.app !== 'projekt-fly') throw new Error('Das ist keine Projekt-FLY-Sicherung.');
  await db.transaction('rw', [db.profile, db.days, db.logs, db.exSettings, db.plan], async () => {
    await Promise.all([db.profile.clear(), db.days.clear(), db.logs.clear(), db.exSettings.clear(), db.plan.clear()]);
    await db.exSettings.bulkPut(b.exSettings ?? []);
    await db.plan.bulkPut(b.plan ?? []);
    await db.profile.bulkPut(b.profile ?? []);
    await db.days.bulkPut(b.days ?? []);
    await db.logs.bulkPut(b.logs ?? []);
  });
}

export async function resetAll(): Promise<void> {
  await db.transaction('rw', [db.profile, db.days, db.logs, db.exSettings, db.plan], async () => {
    await Promise.all([db.profile.clear(), db.days.clear(), db.logs.clear(), db.exSettings.clear(), db.plan.clear()]);
  });
}

export async function patchSettings(exerciseId: string, patch: Partial<ExerciseSettings>): Promise<void> {
  await db.transaction('rw', db.exSettings, async () => {
    const cur = (await db.exSettings.get(exerciseId)) ?? { exerciseId };
    await db.exSettings.put({ ...cur, ...patch, exerciseId });
  });
}
