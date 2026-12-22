import Dexie, { type Table } from 'dexie';
import { MUSTER_SPARTEN, provisionFuer } from '../domain/provision';
import { STATUS, type Eintrag, type Sparte, type Status } from '../domain/types';

export interface Meta { key: string; value: unknown }

/** Angefangener Eintrag, so wie er im Formular steht. */
export interface Entwurf {
  datum: string;
  sparteId: string;
  betrag: string;
  status: Status;
  altbestand: boolean;
  gesellschaft: string;
  kuerzel: string;
  notiz: string;
}

/** Lokale Datenbank im Browser (IndexedDB). Nichts verlässt das Gerät. */
class TrmDB extends Dexie {
  sparten!: Table<Sparte, string>;
  eintraege!: Table<Eintrag, number>;
  meta!: Table<Meta, string>;

  constructor() {
    super('trm-app');
    this.version(1).stores({ sparten: 'id, sort', eintraege: '++id, datum, sparteId', meta: 'key' });
    this.on('populate', (tx) => { void tx.table('sparten').bulkAdd(MUSTER_SPARTEN); });
  }
}

export const db = new TrmDB();

/** Bittet den Browser, die Daten dauerhaft zu behalten. */
export async function requestPersistence(): Promise<boolean> {
  try {
    return (await navigator.storage?.persist?.()) ?? false;
  } catch {
    return false;
  }
}

export async function getMeta<T>(key: string): Promise<T | undefined> {
  return (await db.meta.get(key))?.value as T | undefined;
}

export async function setMeta(key: string, value: unknown): Promise<void> {
  await db.meta.put({ key, value });
}

/** Legt den Eintrag an und entfernt den Entwurf in einem Schritt. */
export async function eintragAnlegen(e: Eintrag): Promise<void> {
  await db.transaction('rw', db.eintraege, db.meta, async () => {
    await db.eintraege.add(e);
    await db.meta.delete('entwurf');
  });
}

/** Rechnet alle Einträge einer Sparte mit dem aktuellen Satz neu. */
export async function neuBerechnen(sparteId: string): Promise<number> {
  return db.transaction('rw', db.sparten, db.eintraege, async () => {
    const sp = await db.sparten.get(sparteId);
    if (!sp) return 0;
    return db.eintraege.where('sparteId').equals(sparteId).modify((e) => {
      e.satz = sp.satz;
      e.basis = sp.basis;
      e.provision = provisionFuer(e);
    });
  });
}

export interface Backup {
  app: 'trm-app';
  version: 1;
  exportedAt: string;
  sparten: Sparte[];
  eintraege: Eintrag[];
  entwurf?: Entwurf;
}

/** Der Zugangscode ist absichtlich nicht im Backup. */
export async function exportBackup(): Promise<Backup> {
  return db.transaction('r', db.sparten, db.eintraege, db.meta, async () => ({
    app: 'trm-app' as const,
    version: 1 as const,
    exportedAt: new Date().toISOString(),
    sparten: await db.sparten.toArray(),
    eintraege: await db.eintraege.toArray(),
    entwurf: await getMeta<Entwurf>('entwurf'),
  }));
}

export function pruefeBackup(x: unknown): Backup {
  const b = x as Backup | null;
  if (b?.app !== 'trm-app' || b.version !== 1 || !Array.isArray(b.sparten) || !Array.isArray(b.eintraege)) {
    throw new Error('Das ist keine TRM-Sicherung.');
  }
  const basis = ['netto', 'monatsbeitrag', 'bewertungssumme'];
  const num = (n: unknown) => typeof n === 'number' && Number.isFinite(n) && n >= 0;
  const ids = new Set(b.sparten.map((s) => s.id));
  const ok =
    b.sparten.every((s) => typeof s.id === 'string' && typeof s.name === 'string' && basis.includes(s.basis) && num(s.satz) && num(s.sort)) &&
    b.eintraege.every((e) =>
      num(e.id) && /^\d{4}-\d{2}-\d{2}$/.test(e.datum) && ids.has(e.sparteId) && num(e.betrag) && num(e.satz) && num(e.provision) &&
      basis.includes(e.basis) && STATUS.includes(e.status) && typeof e.altbestand === 'boolean' &&
      [e.gesellschaft, e.kuerzel, e.notiz].every((t) => typeof t === 'string'));
  if (!ok) throw new Error('Die Sicherung ist beschädigt. Es wurde nichts geändert.');
  return b;
}

export async function importBackup(b: Backup): Promise<void> {
  await db.transaction('rw', db.sparten, db.eintraege, db.meta, async () => {
    await Promise.all([db.sparten.clear(), db.eintraege.clear(), db.meta.delete('entwurf')]);
    await db.sparten.bulkAdd(b.sparten);
    await db.eintraege.bulkAdd(b.eintraege);
    if (b.entwurf) await setMeta('entwurf', b.entwurf);
  });
}

/** Löscht alles inklusive Zugangscode und stellt die Muster-Sätze wieder her. */
export async function allesLoeschen(): Promise<void> {
  await db.transaction('rw', db.sparten, db.eintraege, db.meta, async () => {
    await Promise.all([db.sparten.clear(), db.eintraege.clear(), db.meta.clear()]);
    await db.sparten.bulkAdd(MUSTER_SPARTEN);
  });
}
