import { useEffect, useState } from 'react';
import { backupDue, isFull } from '../../domain/checkins';
import type { Check, Profile } from '../../domain/types';
import { lastChange, shareBackup } from '../../data/db';

/** Kleines „✓ Gespeichert“ oben rechts nach jeder automatischen Speicherung. */
export function SaveBadge() {
  const [show, setShow] = useState(false);
  useEffect(() => {
    let t: number | undefined;
    const on = () => {
      setShow(true);
      window.clearTimeout(t);
      t = window.setTimeout(() => setShow(false), 1400);
    };
    window.addEventListener('fly-saved', on);
    return () => {
      window.removeEventListener('fly-saved', on);
      window.clearTimeout(t);
    };
  }, []);
  return <div className={'save-badge' + (show ? ' show' : '')} aria-live="polite">{show ? '✓ Gespeichert' : ''}</div>;
}

/** Erinnert an ein Backup, wenn es nötig ist (neue Daten, 14 Tage her oder neue große Messung mit Fotos). */
export function BackupReminder({ profile, checks }: { profile: Profile; checks: Check[] }) {
  const [now, setNow] = useState(Date.now());
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    const on = () => setNow(Date.now());
    window.addEventListener('fly-saved', on);
    return () => window.removeEventListener('fly-saved', on);
  }, []);
  const fullChanged = Math.max(0, ...checks.filter((c) => isFull(c.kind)).map((c) => c.updatedAt ?? 0)) || undefined;
  if (!backupDue(profile, now, lastChange(), fullChanged)) return null;
  const days = profile.lastBackupAt ? Math.floor((now - profile.lastBackupAt) / 86_400_000) : undefined;
  return (
    <section className="card backup-card">
      <div className="card-head"><h3>Zeit für ein Backup</h3></div>
      <p className="small">
        {days === undefined ? 'Du hast noch kein Backup gemacht.' : `Dein letztes Backup ist ${days} ${days === 1 ? 'Tag' : 'Tage'} her.`}{' '}
        Alles ist automatisch in der App gespeichert – ein Backup schützt deine Daten zusätzlich, falls das iPhone verloren geht oder kaputt ist.
      </p>
      <button type="button" className="btn-red" disabled={busy} onClick={async () => { setBusy(true); await shareBackup(); setBusy(false); setNow(Date.now()); }}>
        Backup jetzt erstellen
      </button>
      <p className="muted small">Danach „In Dateien sichern“ wählen, am besten in iCloud Drive.</p>
    </section>
  );
}
