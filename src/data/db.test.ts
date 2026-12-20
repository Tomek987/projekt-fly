import 'fake-indexeddb/auto';
import { describe, expect, it } from 'vitest';
import { db, exportBackup, importBackup, patchDay } from './db';

describe('Datenbank', () => {
  it('Tageswerte zusammenführen und Backup wiederherstellen', async () => {
    await patchDay('2027-01-05', { weight: 99.4 });
    await patchDay('2027-01-05', { steps: 5200 });
    expect(await db.days.get('2027-01-05')).toMatchObject({ weight: 99.4, steps: 5200 });
    const b = await exportBackup();
    await db.days.clear();
    await importBackup(JSON.parse(JSON.stringify(b)));
    expect((await db.days.get('2027-01-05'))?.steps).toBe(5200);
    await expect(importBackup({} as never)).rejects.toThrow();
  });
});
