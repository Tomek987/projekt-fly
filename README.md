# Projekt FLY

Dein Trainings- und Gewohnheitsbuch als Web-App für den Home-Bildschirm.
Läuft komplett offline, alle Daten bleiben nur auf deinem Gerät.

**App öffnen:** https://tomek987.github.io/projekt-fly/
(in Safari öffnen → Teilen → „Zum Home-Bildschirm“)

## Stand
- Etappe 1 – Fundament: Onboarding, Plan-Generator (Datum → Woche → Phase → Einheit → Übungen), lokale Datenbank
- Etappe 2 – Heute-Ansicht: Trainingstag mit Aufwärmen, Eingabe, Steigerungsvorschlag, Pause-Timer, Stepper;
  Ruhetag mit Morgen-Mobility und Tracking; Buch-Ansicht zum Blättern
- Gym-Modus (eine Übung pro Bildschirm), Geräte-Einstellungen pro Übung, Scheiben-Rechner
- Plan-Assistent (Menü „Mehr“): Wunsch eintippen, Rückfragen beantworten, Plan wird berechnet
- Werte aus Apple Health (auch Yazio): iPhone-Kurzbefehl kopiert sie, „Aus Health einfügen“ übernimmt sie nach Vorschau
- Übungsbilder: Figur mit den trainierten Muskeln in Rot, dazu eine Muskel-Karte (vorne/hinten) im Info-Fenster jeder Übung
- Statistik (Menü „Mehr“): Gewicht mit Wochenschnitt, Plan-Linie und Prognose, Trainings pro Woche, Kraft pro Übung, Schritte, Schlaf, Aufstehzeit – jeweils auch als Tabelle
- Profil (eigener Reiter): alle Angaben auf einen Blick, direkt änderbar
- Vorher / Nachher: Start-, Halbzeit- und End-Messung mit 6 Maßen, Fotos, Fitness-Test, Gefühl und Test-Hose; dazu alle 4 Wochen Maße + Fotos, alle 2 Wochen Bauch
- Automatische Speicherung mit „✓ Gespeichert“-Anzeige und Backup-Erinnerung nach Bedarf
- Übungskatalog (65 Übungen) mit eigenem Plan: tauschen, ergänzen, Reihenfolge ändern

## Für Entwickler
```
npm install
npm test        # Logik-Tests (Plan, Phasen, Steigerung, Deload, Schritte, Umstellung, Ernährung)
npm run dev     # lokal starten
npm run build   # Ordner dist/ für GitHub Pages
```
Aufbau: `src/domain` (reine Logik), `src/content` (Übungen, Texte als Daten), `src/data` (IndexedDB), `src/ui` (Oberfläche).
