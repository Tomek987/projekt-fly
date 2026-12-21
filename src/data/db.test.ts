import 'fake-indexeddb/auto';
import { describe, expect, it } from 'vitest';
import { db, exportBackup, importBackup, patchDay, patchSettings } from './db';

describe('Datenbank', () => {
  it('Tageswerte zusammenführen und Backup wiederherstellen', async () => {
    await patchDay('2027-01-05', { weight: 99.4 });
    await patchDay('2027-01-05', { steps: 5200 });
    await patchSettings('latzug', { machine: [{ name: 'Sitz', value: '4' }] });
    await db.plan.put({ unit: 'A', exercises: ['hipthrust'] });
    expect(await db.days.get('2027-01-05')).toMatchObject({ weight: 99.4, steps: 5200 });
    const b = await exportBackup();
    await db.days.clear();
    await importBackup(JSON.parse(JSON.stringify(b)));
    expect((await db.days.get('2027-01-05'))?.steps).toBe(5200);
    expect((await db.exSettings.get('latzug'))?.machine?.[0].value).toBe('4');
    expect((await db.plan.get('A'))?.exercises).toEqual(['hipthrust']);
    await expect(importBackup({} as never)).rejects.toThrow();
  });
});
