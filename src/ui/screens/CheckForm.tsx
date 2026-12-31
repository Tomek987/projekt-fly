import { useEffect, useRef, useState } from 'react';
import { formatDE, todayISO } from '../../domain/dates';
import { KIND_PARTS, KIND_TITLE, MEASURE, MEASURES, isFull, weightFor, type CheckSlot, type MeasureDef } from '../../domain/checkins';
import type { Check, DayLog, MeasureKey, Photo, PhotoView, Profile } from '../../domain/types';
import { db, patchCheck, patchDay } from '../../data/db';
import { Card, NumField, Segments } from '../components/basics';
import { Silhouette } from '../components/Silhouette';
import { compressImage } from '../photo';
import { cls } from '../util';

export const VIEW_LABEL: Record<PhotoView, string> = { front: 'Vorne', side: 'Seite', back: 'Hinten' };

export function CheckForm({ slot, check, photos, profile, days, startCheck, onBack }: {
  slot: CheckSlot; check?: Check; photos: Photo[]; profile: Profile; days: Map<string, DayLog>; startCheck?: Check; onBack: () => void;
}) {
  const parts = KIND_PARTS[slot.kind];
  const [active, setActive] = useState<MeasureKey | undefined>();
  const set = (patch: Partial<Check>) => patchCheck({ id: slot.id, kind: slot.kind, date: slot.date }, patch);
  const val = (k: MeasureKey) => check?.[k] as number | undefined;
  const dayWeight = weightFor({ id: slot.id, kind: slot.kind, date: slot.date }, days);
  const future = slot.date > todayISO();

  function field(def: MeasureDef, opts?: { big?: boolean }) {
    return (
      <div key={def.key} className={cls('m-field', active === def.key && 'on')} onFocusCapture={() => setActive(def.key)}>
        <NumField
          label={(def.num ? `${def.num}  ` : '') + def.label}
          unit={def.unit} decimal={!!def.decimal} value={val(def.key)} className={opts?.big ? 'big' : undefined}
          placeholder={def.key === 'weight' && dayWeight !== undefined ? String(dayWeight).replace('.', ',') : undefined}
          onChange={(v) => {
            set({ [def.key]: v });
            // Gewicht auch auf die Tagesseite übernehmen, wenn dort noch nichts steht
            if (def.key === 'weight' && v !== undefined && days.get(slot.date)?.weight === undefined) patchDay(slot.date, { weight: v });
          }}
        />
        {active === def.key && <p className="m-how">{def.how}</p>}
      </div>
    );
  }

  const bodyDone = Object.fromEntries(MEASURES.filter((m) => m.num).map((m) => [m.key, typeof val(m.key) === 'number'])) as Partial<Record<MeasureKey, boolean>>;

  return (
    <div className="page">
      <div className="back-row"><button type="button" className="chip" onClick={onBack}>‹ Zurück</button></div>
      <h1 className="page-title">{KIND_TITLE[slot.kind]}</h1>
      <p className="muted">{formatDE(slot.date)}{slot.week > 0 ? ` · Woche ${slot.week}` : ' · vor dem ersten Training'}</p>
      <p className="autosave-note">✓ Alles wird automatisch gespeichert – einfach eintragen.</p>
      {future && <div className="info">Diese Messung ist erst am {formatDE(slot.date)} dran. Du kannst sie aber schon jetzt eintragen.</div>}

      <Card title="So misst du richtig">
        <ul className="plain small">
          <li>Morgens, nüchtern, nach der Toilette.</li>
          <li>Maßband waagerecht, eng anliegend, aber nicht einschneidend.</li>
          <li>Immer gleich messen – dann sind die Zahlen vergleichbar.</li>
        </ul>
      </Card>

      {parts.bellyOnly && (
        <Card title="Bauchumfang">
          <div className="sil-row">
            <Silhouette active="belly" size={120} />
            <div className="sil-fields">{field(MEASURE.belly, { big: true })}{active !== 'belly' && <p className="m-how">{MEASURE.belly.how}</p>}</div>
          </div>
        </Card>
      )}

      {parts.body && (
        <Card title="Körper">
          {field(MEASURE.weight, { big: true })}
          {dayWeight !== undefined && val('weight') === undefined && <p className="muted small">Von deiner Tagesseite: {String(dayWeight).replace('.', ',')} kg – wird automatisch verwendet.</p>}
          <div className="sil-row">
            <Silhouette active={active} done={bodyDone} onPick={(k) => { setActive(k); document.getElementById('m-' + k)?.querySelector('input')?.focus(); }} size={130} />
            <div className="sil-fields">
              {MEASURES.filter((m) => m.num).map((m) => <div key={m.key} id={'m-' + m.key}>{field(m)}</div>)}
            </div>
          </div>
          <p className="muted small">Tipp: Auf eine Nummer in der Zeichnung tippen springt zum Feld. Beim Antippen eines Felds steht darunter, wo genau du misst.</p>
        </Card>
      )}

      {parts.photos && <PhotoCard slot={slot} photos={photos} />}

      {parts.fitness && (
        <Card title="Fitness-Test">
          <p className="small">Dauert etwa 10 Minuten. Kurz aufwärmen, zwischen den Tests 2 Minuten Pause. Mach den Test am besten nicht direkt nach einem Training.</p>
          {(['pushups', 'plank', 'wallsit', 'reach', 'pulse'] as MeasureKey[]).map((k) => (
            <div key={k} className="fit-item">
              <div className="fit-head"><b>{MEASURE[k].label}</b></div>
              <p className="small muted">{MEASURE[k].how}</p>
              <div className="fit-row">
                <NumField unit={MEASURE[k].unit} decimal={!!MEASURE[k].decimal} value={val(k)} onChange={(v) => set({ [k]: v })} />
                {(k === 'plank' || k === 'wallsit') && <Stopwatch onStop={(s) => set({ [k]: s })} />}
              </div>
            </div>
          ))}
        </Card>
      )}

      {parts.feel && (
        <Card title="Wie fühlst du dich?">
          <p className="small">Gib dir ehrlich eine Note von 1 bis 10. Es gibt kein Richtig oder Falsch.</p>
          {(['rBack', 'rPosture', 'rEnergy', 'rSelf'] as MeasureKey[]).map((k) => (
            <div key={k} className="feel-item">
              <div className="field-label">{MEASURE[k].label} <em className="muted">· {MEASURE[k].how}</em></div>
              <Segments className="ten" options={[1, 2, 3, 4, 5, 6, 7, 8, 9, 10]} value={val(k)} onChange={(v) => set({ [k]: v })} />
            </div>
          ))}
        </Card>
      )}

      {isFull(slot.kind) && (
        <Card title="Test-Hose">
          {slot.kind === 'start' ? (
            <>
              <p className="small">Such dir eine Hose aus, die dir heute zu eng ist. Bei der Halbzeit und am Ende probierst du sie wieder an.</p>
              <label className="field"><span className="field-label">Welche Hose?</span>
                <span className="field-input"><input type="text" placeholder="z. B. blaue Jeans, Größe 34" value={check?.pants ?? ''} onChange={(e) => set({ pants: e.target.value || undefined })} /></span></label>
              <div className="field-label">Wie passt sie heute?</div>
            </>
          ) : (
            <p className="small">Zieh deine Test-Hose an{startCheck?.pants ? <> (<b>{startCheck.pants}</b>)</> : ''}. Wie passt sie jetzt?</p>
          )}
          <Segments options={['zu eng', 'knapp', 'passt', 'zu weit'] as NonNullable<Check['pantsFit']>[]} value={check?.pantsFit} onChange={(v) => set({ pantsFit: v })} />
          {slot.kind !== 'start' && startCheck?.pantsFit && <p className="muted small">Beim Start: {startCheck.pantsFit}</p>}
        </Card>
      )}

      <Card title="Notiz">
        <textarea className="notes" rows={3} placeholder="Was fällt dir auf? Wie geht's dir?" value={check?.note ?? ''} onChange={(e) => set({ note: e.target.value || undefined })} />
      </Card>

      <button type="button" className="btn-red wide" onClick={onBack}>Fertig</button>
    </div>
  );
}

function PhotoCard({ slot, photos }: { slot: CheckSlot; photos: Photo[] }) {
  const [busy, setBusy] = useState<PhotoView>();
  const inputs = useRef<Partial<Record<PhotoView, HTMLInputElement | null>>>({});
  async function add(view: PhotoView, f: File) {
    setBusy(view);
    try {
      const data = await compressImage(f);
      await db.photos.put({ key: `${slot.id}|${view}`, checkId: slot.id, view, date: slot.date, data });
    } catch {
      alert('Das Foto konnte nicht gelesen werden. Bitte ein anderes probieren.');
    } finally {
      setBusy(undefined);
    }
  }
  return (
    <Card title="Fotos">
      <p className="small">Von vorne, von der Seite und von hinten. Gleiches Licht, gleiche Stelle, gleiche Kleidung. Tipp: Handy hinstellen und den Selbstauslöser nutzen.</p>
      <div className="photo-grid">
        {(['front', 'side', 'back'] as PhotoView[]).map((v) => {
          const ph = photos.find((p) => p.checkId === slot.id && p.view === v);
          return (
            <div key={v} className="photo-slot">
              <button type="button" className={cls('photo-btn', ph && 'has')} onClick={() => inputs.current[v]?.click()} disabled={busy === v}>
                {ph ? <img src={ph.data} alt={VIEW_LABEL[v]} /> : <span>{busy === v ? '…' : '＋'}</span>}
              </button>
              <div className="photo-label">{VIEW_LABEL[v]}</div>
              {ph && <button type="button" className="link-btn" onClick={() => confirm('Foto löschen?') && db.photos.delete(ph.key)}>löschen</button>}
              <input ref={(el) => { inputs.current[v] = el; }} type="file" accept="image/*" hidden onChange={(e) => { const f = e.target.files?.[0]; e.target.value = ''; if (f) add(v, f); }} />
            </div>
          );
        })}
      </div>
      <p className="muted small">Die Fotos bleiben nur in der App auf deinem iPhone. Sie gehen nicht ins Internet.</p>
    </Card>
  );
}

function Stopwatch({ onStop }: { onStop: (sec: number) => void }) {
  const [start, setStart] = useState<number>();
  const [now, setNow] = useState(Date.now());
  useEffect(() => {
    if (!start) return;
    const id = window.setInterval(() => setNow(Date.now()), 200);
    return () => window.clearInterval(id);
  }, [start]);
  const sec = start ? Math.floor((now - start) / 1000) : 0;
  return start ? (
    <button type="button" className="btn-red stopwatch" onClick={() => { onStop(sec); setStart(undefined); }}>■ Stopp · {sec} s</button>
  ) : (
    <button type="button" className="btn-outline stopwatch" onClick={() => { setStart(Date.now()); setNow(Date.now()); }}>▶ Stoppuhr</button>
  );
}
