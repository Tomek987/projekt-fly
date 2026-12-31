import { useEffect, useRef, useState } from 'react';
import { formatDE, todayISO, WEEKDAY_SHORT } from '../../domain/dates';
import { wakeShiftPlan } from '../../domain/habits';
import { buildPhases, totalWeeks } from '../../domain/plan';
import type { Profile } from '../../domain/types';
import { db, importBackup, resetAll, shareBackup, type Backup } from '../../data/db';
import { Card, NumField } from '../components/basics';
import { HomeScreenHint } from '../components/HomeScreenHint';
import { isStandalone } from '../env';
import { Help } from './Help';
import { HealthGuide } from './HealthGuide';
import { PlanAssistant } from './PlanAssistant';
import { Statistics } from './Statistics';
import { BookView } from './BookView';
import type { Check, DayLog, ExerciseLog } from '../../domain/types';
import { todayISO as todayNow } from '../../domain/dates';
import { DEFAULT_PLATES } from '../../domain/plates';
import { PlateInfo } from '../components/Plates';
import { EXERCISES } from '../../content/exercises';
import { cls } from '../util';

export function More({ profile, days, logs, checks, today, onBeforeAfter, onOpenDay }: { profile: Profile; days: Map<string, DayLog>; logs: ExerciseLog[]; checks: Map<string, Check>; today: string; onBeforeAfter: () => void; onOpenDay: (d: string) => void }) {
  const [msg, setMsg] = useState<string>();
  const [page, setPage] = useState<'menu' | 'hilfe' | 'assistent' | 'statistik' | 'buch' | 'health'>('menu');
  const [calcKg, setCalcKg] = useState<number | undefined>(60);
  const plates = profile.plates ?? DEFAULT_PLATES;
  const [persisted, setPersisted] = useState<boolean>();
  const [counts, setCounts] = useState<string>();
  useEffect(() => {
    navigator.storage?.persisted?.().then(setPersisted).catch(() => setPersisted(false));
    Promise.all([db.days.count(), db.logs.count()]).then(([d, l]) => setCounts(`${d} Tage · ${l} Übungen`));
  }, []);
  const fileRef = useRef<HTMLInputElement>(null);
  const weeks = totalWeeks(profile);
  const phases = buildPhases(weeks);
  const shift = profile.wakeNow && profile.wakeShiftStart ? wakeShiftPlan(profile.wakeShiftStart, profile.wakeNow, profile.wakeTraining) : [];
  const upd = (p: Partial<Profile>) => db.profile.update('me', p);

  async function doExport() {
    const r = await shareBackup();
    if (r === 'shared') setMsg('Backup geteilt. Tipp: in „Dateien“ speichern.');
    if (r === 'downloaded') setMsg('Backup gespeichert.');
  }

  async function doImport(f: File) {
    try {
      const data = JSON.parse(await f.text()) as Backup;
      if (!confirm('Alle Daten in der App werden durch das Backup ersetzt. Fortfahren?')) return;
      await importBackup(data);
      setMsg('Backup wiederhergestellt.');
    } catch (e) {
      setMsg('Fehler: ' + (e as Error).message);
    }
  }

  if (page === 'hilfe') {
    return (
      <div>
        <div className="page back-row"><button type="button" className="chip" onClick={() => setPage('menu')}>‹ Zurück zum Menü</button></div>
        <Help />
      </div>
    );
  }

  if (page === 'health') {
    return (
      <div>
        <div className="page back-row"><button type="button" className="chip" onClick={() => setPage('menu')}>‹ Zurück zum Menü</button></div>
        <div className="page"><h1 className="page-title">Werte aus Health</h1><HealthGuide /></div>
      </div>
    );
  }

  if (page === 'buch') {
    return (
      <div>
        <div className="page back-row"><button type="button" className="chip" onClick={() => setPage('menu')}>‹ Zurück zum Menü</button></div>
        <BookView profile={profile} days={days} logs={logs} today={today} onOpen={onOpenDay} />
      </div>
    );
  }
  if (page === 'assistent') return <PlanAssistant onBack={() => setPage('menu')} />;
  if (page === 'statistik') return <Statistics profile={profile} days={days} logs={logs} checks={checks} today={todayNow()} onBack={() => setPage('menu')} />;

  return (
    <div className="page">
      <h1 className="page-title">Mehr</h1>

      <button type="button" className="menu-item" onClick={() => setPage('buch')}>
        <span className="menu-icon">▦</span>
        <span><b>Buch</b><span className="muted small"> · Kalender aller Tage, Tag antippen zum Öffnen</span></span>
        <span className="menu-arrow">›</span>
      </button>

      <button type="button" className="menu-item" onClick={() => setPage('statistik')}>
        <span className="menu-icon">↘</span>
        <span><b>Statistik</b><span className="muted small"> · Gewicht, Maße, Training, Kraft, Schritte, Schlaf</span></span>
        <span className="menu-arrow">›</span>
      </button>

      <button type="button" className="menu-item" onClick={onBeforeAfter}>
        <span className="menu-icon">⇆</span>
        <span><b>Vorher / Nachher</b><span className="muted small"> · Maße, Fotos, Fitness-Test, Vergleich</span></span>
        <span className="menu-arrow">›</span>
      </button>

      <button type="button" className="menu-item" onClick={() => setPage('assistent')}>
        <span className="menu-icon">✦</span>
        <span><b>Plan-Assistent</b><span className="muted small"> · sag, was du willst – die App baut deinen Plan</span></span>
        <span className="menu-arrow">›</span>
      </button>

      <button type="button" className="menu-item" onClick={() => setPage('health')}>
        <span className="menu-icon">❤</span>
        <span><b>Werte aus Health</b><span className="muted small"> · Kurzbefehl für Gewicht, Schritte, Schlaf, Yazio</span></span>
        <span className="menu-arrow">›</span>
      </button>

      <button type="button" className="menu-item" onClick={() => setPage('hilfe')}>
        <span className="menu-icon">?</span>
        <span><b>Legende & Hilfe</b><span className="muted small"> · Symbole, Pfeile, Reserve, Deload, Beispiel</span></span>
        <span className="menu-arrow">›</span>
      </button>

      <p className="muted small">Deine Angaben (Ziel, Plan, Rhythmus, Ernährung) findest du jetzt unten im Reiter <b>Profil</b>.</p>

      <Card title="Scheiben-Rechner">
        <p className="small">Welche Scheiben hat dein Gym? Antippen zum An- und Abwählen.</p>
        <div className="segments">
          {[25, 20, 15, 10, 5, 2.5, 1.25, 0.5].map((p) => (
            <button key={p} type="button" className={cls('seg', plates.includes(p) && 'on')}
              onClick={() => upd({ plates: plates.includes(p) ? plates.filter((x) => x !== p) : [...plates, p].sort((a, b) => b - a) })}>
              {String(p).replace('.', ',')}
            </button>
          ))}
        </div>
        <NumField label="Ausprobieren: Gesamtgewicht mit Langhantel (20 kg)" unit="kg" value={calcKg} onChange={setCalcKg} />
        <PlateInfo ex={EXERCISES.kniebeuge} kg={calcKg} plates={plates} />
        <p className="muted small">Pro Übung stellst du unter ⚙ ein, ob Langhantel, Maschine mit Scheiben, Steckgewicht oder Kurzhanteln.</p>
      </Card>

      <Card title="Phasenplan">
        <div className="phase-list">
          {phases.map((p, i) => (
            <span key={i} className={'ph ph-' + p.key} title={p.name}>{i + 1}</span>
          ))}
        </div>
        <div className="legend-mini">
          <span><i className="ph-einstieg sw" /> Einstieg</span><span><i className="ph-block sw" /> Block</span>
          <span><i className="ph-deload sw" /> Deload</span><span><i className="ph-endspurt sw" /> Endspurt</span>
        </div>
      </Card>

      {shift.length > 0 && (
        <Card title="Umstellungsplan Aufstehzeit">
          <table className="table">
            <tbody>
              {shift.map((s) => (
                <tr key={s.date} className={s.date <= todayISO() ? 'past' : ''}><td>ab {formatDE(s.date)}</td><td><b>{s.time}</b></td></tr>
              ))}
            </tbody>
          </table>
        </Card>
      )}

      <Card title="Speicher-Check">
        <div className="kv">
          <span>Geöffnet als</span><b>{isStandalone() ? 'FLY-App (Icon) ✓' : 'Browser-Tab'}</b>
          <span>Speicher</span><b>{persisted === undefined ? '…' : persisted ? 'dauerhaft ✓' : 'nicht garantiert'}</b>
          <span>Einträge</span><b>{counts ?? '…'}</b>
        </div>
        <HomeScreenHint />
      </Card>

      <Card title="Datensicherung">
        <p className="small">Deine Daten liegen nur auf diesem iPhone. Mach ab und zu ein Backup und speichere es in „Dateien“ oder iCloud Drive.</p>
        <div className="btn-row">
          <button type="button" className="btn-red" onClick={doExport}>Backup erstellen</button>
          <button type="button" className="btn-outline" onClick={() => fileRef.current?.click()}>Backup laden</button>
        </div>
        <input ref={fileRef} type="file" accept="application/json,.json" hidden onChange={(e) => e.target.files?.[0] && doImport(e.target.files[0])} />
        {msg && <p className="hint">{msg}</p>}
      </Card>

      <Card title="App auf den Home-Bildschirm">
        <ol className="plain small">
          <li>Diese Seite in <b>Safari</b> öffnen.</li>
          <li>Unten auf <b>Teilen</b> (Quadrat mit Pfeil) tippen.</li>
          <li><b>„Zum Home-Bildschirm“</b> wählen, dann „Hinzufügen“.</li>
          <li>Ab jetzt die App immer über das FLY-Icon starten – sie läuft dann auch offline.</li>
        </ol>
      </Card>

      <Card title="Alles zurücksetzen">
        <p className="small">Löscht Profil, Trainings und Tageswerte auf diesem Gerät.</p>
        <button type="button" className="btn-outline danger" onClick={async () => {
          if (confirm('Wirklich ALLE Daten löschen? Das kann nicht rückgängig gemacht werden.') && confirm('Ganz sicher? Vorher ein Backup machen!')) await resetAll();
        }}>Alle Daten löschen</button>
      </Card>

      <p className="muted small center">Projekt FLY · Version {__APP_VERSION__}</p>
    </div>
  );
}
