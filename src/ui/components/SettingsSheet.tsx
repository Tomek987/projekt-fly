import { useState } from 'react';
import { EQUIPMENT_LABEL } from '../../content/exercises';
import { defaultLoadType, emptyKgOf, loadTypeOf } from '../../domain/planConfig';
import type { Exercise, ExerciseSettings, LoadType } from '../../domain/types';
import { db, patchSettings } from '../../data/db';
import { Modal, NumField, Segments } from './basics';

const SUGGEST = ['Sitz', 'Rückenlehne', 'Polster', 'Fußplatte', 'Griff', 'Bank-Winkel', 'Kabelhöhe', 'Startposition'];
const LOAD_LABEL: Record<LoadType, string> = {
  steck: 'Steckgewicht', stange: 'Langhantel', scheiben: 'Maschine mit Scheiben', kurzhantel: 'Kurzhanteln', keins: 'Ohne Gewicht',
};

/** Geräte-Einstellungen, Gewichtsart und eigene Vorgaben für eine Übung */
export function SettingsSheet({ ex, base, settings, open, onClose }: { ex: Exercise; base: Exercise; settings?: ExerciseSettings; open: boolean; onClose: () => void }) {
  const [newName, setNewName] = useState('');
  const machine = settings?.machine ?? [];
  const lt = loadTypeOf(base, settings);
  const set = (p: Partial<ExerciseSettings>) => patchSettings(ex.id, p);

  function addRow(name: string) {
    const n = name.trim();
    if (!n) return;
    set({ machine: [...machine, { name: n, value: '' }] });
    setNewName('');
  }

  return (
    <Modal open={open} onClose={onClose} title={ex.name}>
      <div className="gym">{ex.gymName} · {EQUIPMENT_LABEL[ex.equipment]}</div>

      <h3 className="sheet-h">Geräte-Einstellungen</h3>
      <p className="muted small">Damit du das Gerät jedes Mal gleich einstellst.</p>
      {machine.map((m, i) => (
        <div key={i} className="kv-edit">
          <input type="text" value={m.name} aria-label="Bezeichnung" onChange={(e) => set({ machine: machine.map((x, k) => (k === i ? { ...x, name: e.target.value } : x)) })} />
          <input type="text" value={m.value} placeholder="z. B. 4" aria-label="Wert" className="val" onChange={(e) => set({ machine: machine.map((x, k) => (k === i ? { ...x, value: e.target.value } : x)) })} />
          <button type="button" className="icon-btn" aria-label="Entfernen" onClick={() => set({ machine: machine.filter((_, k) => k !== i) })}>✕</button>
        </div>
      ))}
      <div className="chips">
        {SUGGEST.filter((s) => !machine.some((m) => m.name === s)).map((s) => (
          <button key={s} type="button" className="chip-add" onClick={() => addRow(s)}>+ {s}</button>
        ))}
      </div>
      <div className="kv-edit">
        <input type="text" value={newName} placeholder="Eigene Einstellung …" onChange={(e) => setNewName(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && addRow(newName)} />
        <button type="button" className="btn-red small" onClick={() => addRow(newName)} disabled={!newName.trim()}>Hinzufügen</button>
      </div>
      <label className="field">
        <span className="field-label">Notiz</span>
        <textarea rows={2} value={settings?.note ?? ''} placeholder="z. B. Gerät hinten links, Griff mit Seil" onChange={(e) => set({ note: e.target.value || undefined })} />
      </label>

      {ex.mode !== 'bodyweight' && (
        <>
          <h3 className="sheet-h">Gewicht & Scheiben-Rechner</h3>
          <Segments
            options={['steck', 'stange', 'scheiben', 'kurzhantel'] as LoadType[]}
            value={lt}
            onChange={(v) => set({ loadType: v ?? defaultLoadType(base), emptyKg: undefined })}
            render={(v) => LOAD_LABEL[v]}
            className="wrap2"
          />
          {(lt === 'stange' || lt === 'scheiben') && (
            <NumField
              label={lt === 'stange' ? 'Gewicht der Stange' : 'Leergewicht der Maschine (Schlitten)'}
              unit="kg" value={emptyKgOf(base, settings)} onChange={(v) => set({ emptyKg: v })}
            />
          )}
          <p className="muted small">Bei Langhantel und Maschine mit Scheiben zeigt die App, welche Scheiben pro Seite drauf müssen.</p>
        </>
      )}

      <h3 className="sheet-h">Deine Vorgaben</h3>
      <div className="grid3">
        <NumField label="Sätze" value={ex.sets} onChange={(v) => set({ sets: v && v > 0 ? Math.min(6, v) : undefined })} decimal={false} />
        <NumField label={`${ex.repUnit ?? 'Wdh.'} von`} value={ex.repMin} onChange={(v) => set({ repMin: v || undefined })} decimal={false} />
        <NumField label="bis" value={ex.repMax} onChange={(v) => set({ repMax: v || undefined })} decimal={false} />
      </div>
      {ex.mode !== 'bodyweight' && (
        <NumField label="Steigerung bei ↑" unit="kg" value={ex.step} onChange={(v) => set({ step: v })} />
      )}
      <button type="button" className="btn-outline" onClick={async () => {
        await db.exSettings.update(ex.id, { sets: undefined, repMin: undefined, repMax: undefined, step: undefined });
      }}>Vorgaben auf Standard ({base.sets} × {base.repMin}–{base.repMax})</button>
    </Modal>
  );
}
