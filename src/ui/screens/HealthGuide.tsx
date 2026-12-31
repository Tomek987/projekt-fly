import { useState } from 'react';
import { SHORTCUT_TEMPLATE } from '../../domain/healthImport';

function Step({ n, children }: { n: number; children: React.ReactNode }) {
  return <li className="hg-step"><span className="hg-n">{n}</span><div>{children}</div></li>;
}

/** Schritt-für-Schritt: iPhone-Kurzbefehl, der Werte aus Apple Health in die Zwischenablage kopiert. */
export function HealthGuide() {
  const [copied, setCopied] = useState(false);
  async function copy() {
    try { await navigator.clipboard.writeText(SHORTCUT_TEMPLATE); setCopied(true); } catch { setCopied(false); }
  }
  return (
    <div className="health-guide">
      <p>Du richtest das <b>einmal</b> ein. Danach: Kurzbefehl antippen → FLY öffnen → <b>❤ Aus Health einfügen</b>.</p>

      <h3 className="sheet-h">A · Yazio mit Health verbinden</h3>
      <ol className="hg-list">
        <Step n={1}>Öffne <b>Yazio</b> → <b>Profil</b> → <b>Einstellungen</b> → <b>Apps & Geräte</b> (oder „Verbinden“) → <b>Apple Health</b>.</Step>
        <Step n={2}>Erlaube, dass Yazio <b>Nahrungsenergie</b> (Kalorien) und <b>Protein</b> in Health <b>schreibt</b>.</Step>
      </ol>

      <h3 className="sheet-h">B · Kurzbefehl bauen</h3>
      <ol className="hg-list">
        <Step n={1}>Öffne die App <b>Kurzbefehle</b> (blau-rosa Symbol). Tippe oben rechts auf <b>+</b>. Tippe oben auf den Namen und nenne ihn <b>FLY Werte</b>.</Step>
        <Step n={2}><b>Gewicht:</b> Tippe auf <b>Aktion hinzufügen</b>, suche nach <b>„Health“</b> und wähle <b>„Health-Stichproben suchen“</b> (kann auch „Health-Samples suchen“ heißen).
          Tippe auf das blaue Wort beim Typ und wähle <b>Gewicht</b>. Stelle ein: <b>Sortieren nach: Startdatum</b>, <b>Reihenfolge: Neueste zuerst</b>, <b>Limit: an, 1</b>.</Step>
        <Step n={3}><b>Schritte:</b> Noch einmal <b>„Health-Stichproben suchen“</b> hinzufügen. Typ: <b>Schritte</b>. Bedingung: <b>Startdatum ist heute</b>. Bei <b>„Gruppieren nach“</b> wähle <b>Tag</b>.</Step>
        <Step n={4}><b>Kalorien:</b> Wie Schritt 3, aber Typ <b>Nahrungsenergie</b>.</Step>
        <Step n={5}><b>Eiweiß:</b> Wie Schritt 3, aber Typ <b>Protein</b>.</Step>
        <Step n={6}><b>Schlaf (nur mit Uhr/Schlaf-App):</b> Noch einmal hinzufügen, Typ <b>Schlafanalyse</b>. Bedingungen: <b>Startdatum ist in den letzten 1 Tagen</b>, dazu <b>Wert ist nicht „Im Bett“</b> und <b>Wert ist nicht „Wach“</b>. Ohne Schlaf-Daten lässt du diesen Schritt weg.</Step>
        <Step n={7}>Suche nach <b>„Text“</b> und füge die Aktion <b>Text</b> hinzu. Schreib diese Zeilen hinein (oder kopier sie):
          <pre className="hg-pre">{SHORTCUT_TEMPLATE}</pre>
          <button type="button" className="chip" onClick={copy}>{copied ? '✓ Kopiert' : 'Zeilen kopieren'}</button>
        </Step>
        <Step n={8}>Setz den Cursor hinter <b>„Gewicht: “</b>, tippe über der Tastatur auf <b>Variable auswählen</b> und tippe auf das blaue Ergebnis der <b>Gewicht</b>-Suche (Schritt 2). Genauso: Schritte → Ergebnis von Schritt 3, Kalorien → Schritt 4, Eiweiß → Schritt 5.
          <br /><span className="muted small">Beim Schlaf: Ergebnis von Schritt 6 einsetzen, darauf tippen und <b>Dauer</b> wählen.</span>
          <br /><span className="muted small">Tipp: Damit du die Ergebnisse auseinanderhältst, kannst du jedes blaue Ergebnis antippen → <b>Umbenennen</b> (z. B. „Gewicht“).</span></Step>
        <Step n={9}>Suche nach <b>„Zwischenablage“</b> und füge <b>In Zwischenablage kopieren</b> hinzu. Es muss den <b>Text</b> aus Schritt 7 kopieren.</Step>
        <Step n={10}>Tippe auf <b>Fertig</b>. Beim ersten Start fragt das iPhone, ob der Kurzbefehl Health lesen darf → <b>Erlauben</b>.</Step>
      </ol>

      <h3 className="sheet-h">C · Auf den Home-Bildschirm</h3>
      <ol className="hg-list">
        <Step n={1}>In der Kurzbefehle-App den Kurzbefehl lange drücken → <b>Teilen</b> → <b>Zum Home-Bildschirm</b>.</Step>
        <Step n={2}>Ab jetzt: Symbol <b>FLY Werte</b> antippen → FLY öffnen → beim Tag <b>❤ Aus Health einfügen</b> → <b>Übernehmen</b>.</Step>
      </ol>

      <p className="hint">Die App zeigt dir immer erst eine <b>Vorschau</b>. Nichts wird ohne deinen Tipp gespeichert. Klappt etwas nicht, schick mir einfach einen Screenshot von deinem Kurzbefehl.</p>
    </div>
  );
}
