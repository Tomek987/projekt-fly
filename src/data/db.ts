import Dexie, { type Table } from 'dexie';
import type { Check, DayLog, ExerciseLog, ExerciseSettings, Photo, PlanOverride, Profile } from '../domain/types';

/** Lokale Datenbank im Browser (IndexedDB). Nichts verlässt das Gerät. */
export class FlyDB extends Dexie {
  profile!: Table<Profile, string>;
  days!: Table<DayLog, string>;
  logs!: Table<ExerciseLog, string>;
  exSettings!: Table<ExerciseSettings, string>;
  plan!: Table<PlanOverride, string>;
  checks!: Table<Check, string>;
  photos!: Table<Photo, string>;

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
    // Version 3: Messungen (Vorher/Nachher, Check-ins) und Fotos
    this.version(3).stores({
      checks: 'id, date, kind',
      photos: 'key, checkId',
    });
    // Automatische Speicherung sichtbar machen: jede Änderung meldet „gespeichert“
    for (const t of [this.profile, this.days, this.logs, this.exSettings, this.plan, this.checks, this.photos]) {
      t.hook('creating', () => { markSaved(); });
      t.hook('updating', (mods) => {
        if (t.name === 'profile' && Object.keys(mods as object).every((k) => k === 'lastBackupAt')) return;
        markSaved();
      });
      t.hook('deleting', () => { markSaved(); });
    }
  }
}

export const LAST_CHANGE_KEY = 'fly-last-change';
let pending = false;
function markSaved() {
  if (pending) return;
  pending = true;
  setTimeout(() => {
    pending = false;
    try {
      localStorage.setItem(LAST_CHANGE_KEY, String(Date.now()));
    } catch {
      /* egal */
    }
    if (typeof window !== 'undefined') window.dispatchEvent(new Event('fly-saved'));
  }, 0);
}

export function lastChange(): number | undefined {
  try {
    const v = Number(localStorage.getItem(LAST_CHANGE_KEY));
    return v > 0 ? v : undefined;
  } catch {
    return undefined;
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
  checks?: Check[];
  photos?: Photo[];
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
    checks: await db.checks.toArray(),
    photos: await db.photos.toArray(),
  };
}

export async function importBackup(b: Backup): Promise<void> {
  if (b?.app !== 'projekt-fly') throw new Error('Das ist keine Projekt-FLY-Sicherung.');
  await db.transaction('rw', [db.profile, db.days, db.logs, db.exSettings, db.plan, db.checks, db.photos], async () => {
    await Promise.all([db.profile.clear(), db.days.clear(), db.logs.clear(), db.exSettings.clear(), db.plan.clear(), db.checks.clear(), db.photos.clear()]);
    await db.checks.bulkPut(b.checks ?? []);
    await db.photos.bulkPut(b.photos ?? []);
    await db.exSettings.bulkPut(b.exSettings ?? []);
    await db.plan.bulkPut(b.plan ?? []);
    await db.profile.bulkPut(b.profile ?? []);
    await db.days.bulkPut(b.days ?? []);
    await db.logs.bulkPut(b.logs ?? []);
  });
}

export async function resetAll(): Promise<void> {
  await db.transaction('rw', [db.profile, db.days, db.logs, db.exSettings, db.plan, db.checks, db.photos], async () => {
    await Promise.all([db.profile.clear(), db.days.clear(), db.logs.clear(), db.exSettings.clear(), db.plan.clear(), db.checks.clear(), db.photos.clear()]);
  });
}

export async function patchSettings(exerciseId: string, patch: Partial<ExerciseSettings>): Promise<void> {
  await db.transaction('rw', db.exSettings, async () => {
    const cur = (await db.exSettings.get(exerciseId)) ?? { exerciseId };
    await db.exSettings.put({ ...cur, ...patch, exerciseId });
  });
}

export async function patchCheck(base: Pick<Check, 'id' | 'kind' | 'date'>, patch: Partial<Check>): Promise<void> {
  await db.transaction('rw', db.checks, async () => {
    const cur = (await db.checks.get(base.id)) ?? { ...base };
    const next: Check = { ...cur, ...patch, id: base.id, kind: base.kind, updatedAt: Date.now() };
    for (const k of Object.keys(patch) as (keyof Check)[]) if (patch[k] === undefined) delete next[k];
    await db.checks.put(next);
  });
}

/** Backup erstellen und teilen/speichern. Merkt sich den Zeitpunkt für die Erinnerung. */
export async function shareBackup(): Promise<'shared' | 'downloaded' | 'cancelled'> {
  const data = await exportBackup();
  const name = `projekt-fly-backup-${new Date().toISOString().slice(0, 10)}.json`;
  const blob = new Blob([JSON.stringify(data)], { type: 'application/json' });
  const file = new File([blob], name, { type: 'application/json' });
  try {
    if (navigator.canShare?.({ files: [file] })) {
      await navigator.share({ files: [file], title: 'Projekt FLY Backup' });
      await db.profile.update('me', { lastBackupAt: Date.now() });
      return 'shared';
    }
  } catch (e) {
    if ((e as Error).name === 'AbortError') return 'cancelled';
  }
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = name;
  a.click();
  await db.profile.update('me', { lastBackupAt: Date.now() });
  return 'downloaded';
}
