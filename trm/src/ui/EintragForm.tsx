import { useEffect, useRef, useState } from 'react';
import { db, eintragAnlegen, setMeta, type Entwurf } from '../data/db';
import { betragText, euro, heute, parseBetrag, zahl } from '../domain/format';
import { BASIS_INFO, provisionFuer } from '../domain/provision';
import { STATUS, type Eintrag, type Sparte } from '../domain/types';

const leer = (sparteId: string): Entwurf => ({ datum: heute(), sparteId, betrag: '', status: 'policiert', altbestand: false, gesellschaft: '', kuerzel: '', notiz: '' });

function ausEintrag(e: Eintrag): Entwurf {
  const { datum, sparteId, status, altbestand, gesellschaft, kuerzel, notiz } = e;
  return { datum, sparteId, status, altbestand, gesellschaft, kuerzel, notiz, betrag: betragText(e.betrag) };
}

/** Neuer Eintrag: jede Eingabe landet sofort im Entwurf. Vorhandener Eintrag: gültige Änderungen werden sofort gespeichert. */
export function EintragForm({ eintrag, entwurf, sparten, onClose }: { eintrag?: Eintrag; entwurf?: Entwurf; sparten: Sparte[]; onClose: () => void }) {
  const [f, setF] = useState<Entwurf>(() => {
    if (eintrag) return ausEintrag(eintrag);
    return entwurf && sparten.some((s) => s.id === entwurf.sparteId) ? entwurf : leer(sparten[0].id);
  });
  const [fehler, setFehler] = useState('');
  const fertig = useRef(false);

  useEffect(() => {
    const alt = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => { document.body.style.overflow = alt; };
  }, []);

  const sparte = sparten.find((s) => s.id === f.sparteId)!;
  // Der damalige Satz bleibt, solange die Sparte gleich bleibt.
  const { satz, basis } = eintrag && eintrag.sparteId === f.sparteId ? eintrag : sparte;
  const info = BASIS_INFO[basis];
  const cent = parseBetrag(f.betrag);
  const provision = cent === undefined ? undefined : provisionFuer({ betrag: cent, satz, basis, altbestand: f.altbestand });

  function bauen(x: Entwurf): Eintrag | undefined {
    const betrag = parseBetrag(x.betrag);
    if (!betrag || !/^\d{4}-\d{2}-\d{2}$/.test(x.datum)) return undefined;
    const s = eintrag && eintrag.sparteId === x.sparteId ? eintrag : sparten.find((y) => y.id === x.sparteId)!;
    const e = { ...x, betrag, satz: s.satz, basis: s.basis, provision: 0 };
    return { ...e, provision: provisionFuer(e) };
  }

  function aendern(patch: Partial<Entwurf>) {
    const neu = { ...f, ...patch };
    setF(neu);
    setFehler('');
    const melden = () => setFehler('Speichern hat nicht geklappt. Bitte prüfe den Gerätespeicher.');
    if (!eintrag) { setMeta('entwurf', neu).catch(melden); return; }
    const e = bauen(neu);
    if (e) db.eintraege.update(eintrag.id!, { ...e }).catch(melden);
  }

  async function eintragen() {
    const e = bauen(f);
    if (!e) { setFehler('Bitte Datum und einen gültigen Betrag eingeben, z. B. 1.250,50.'); return; }
    if (fertig.current) return;
    fertig.current = true;
    try {
      await eintragAnlegen(e);
      onClose();
    } catch {
      fertig.current = false;
      setFehler('Speichern hat nicht geklappt. Bitte prüfe den Gerätespeicher.');
    }
  }

  const unvollstaendig = eintrag && !bauen(f);

  return (
    <div className="sheet-bg" onClick={onClose}>
      <div className="sheet" role="dialog" aria-modal="true" aria-label={eintrag ? 'Eintrag bearbeiten' : 'Neuer Eintrag'} onClick={(e) => e.stopPropagation()}>
        <div className="kopf">
          <h2>{eintrag ? 'Eintrag bearbeiten' : 'Neuer Eintrag'}</h2>
          <button type="button" className="rund" aria-label="Schließen" onClick={onClose}>✕</button>
        </div>

        <div className="chips">
          {sparten.map((s) => <button key={s.id} type="button" className={s.id === f.sparteId ? 'on' : ''} aria-pressed={s.id === f.sparteId} onClick={() => aendern({ sparteId: s.id })}>{s.name}</button>)}
        </div>

        <label className="feld gross"><span>{info.betrag}</span>
          <div><input inputMode="decimal" autoComplete="off" placeholder="0,00" value={f.betrag} onChange={(e) => aendern({ betrag: e.target.value })} /><b>€</b></div>
        </label>
        <div className="ergebnis">
          <span>Provision<small>{f.altbestand ? 'Altvertrag, keine neue Provision' : `${zahl(satz)} ${info.kurz}`}</small></span>
          <strong>{provision === undefined ? '–' : euro(provision)}</strong>
        </div>

        <div className="zwei">
          <label className="feld"><span>Datum</span><div><input type="date" value={f.datum} onChange={(e) => aendern({ datum: e.target.value })} /></div></label>
          <label className="feld"><span>Status</span><div>
            <select value={f.status} onChange={(e) => aendern({ status: e.target.value as Entwurf['status'] })}>{STATUS.map((s) => <option key={s}>{s}</option>)}</select>
          </div></label>
        </div>
        <label className="haken"><input type="checkbox" checked={f.altbestand} onChange={(e) => aendern({ altbestand: e.target.checked })} /><span>Altvertrag<small>Zählt nur zum Bestand, nicht zu Umsatz und Provision</small></span></label>
        <div className="zwei">
          <label className="feld"><span>Gesellschaft</span><div><input value={f.gesellschaft} onChange={(e) => aendern({ gesellschaft: e.target.value })} /></div></label>
          <label className="feld"><span>Kürzel / Vertragsnr.</span><div><input value={f.kuerzel} onChange={(e) => aendern({ kuerzel: e.target.value })} /></div></label>
        </div>
        <label className="feld"><span>Notiz</span><div><input value={f.notiz} onChange={(e) => aendern({ notiz: e.target.value })} /></div></label>

        {fehler && <p className="fehler" role="alert">{fehler}</p>}
        {unvollstaendig && <p className="fehler" role="alert">Noch nicht gespeichert: Datum oder Betrag fehlt oder ist ungültig.</p>}
        {eintrag ? (
          <>
            <button type="button" className="gold" onClick={onClose}>Fertig</button>
            <p className="mini mitte">Änderungen werden automatisch gespeichert.</p>
            <button type="button" className="link rot" onClick={async () => {
              if (!confirm('Diesen Eintrag löschen?')) return;
              await db.eintraege.delete(eintrag.id!);
              onClose();
            }}>Eintrag löschen</button>
          </>
        ) : (
          <>
            <button type="button" className="gold" onClick={() => void eintragen()}>Eintragen</button>
            <p className="mini mitte">Deine Eingaben bleiben auch beim Schließen erhalten.</p>
            <button type="button" className="link" onClick={async () => { await db.meta.delete('entwurf'); onClose(); }}>Entwurf verwerfen</button>
          </>
        )}
      </div>
    </div>
  );
}
