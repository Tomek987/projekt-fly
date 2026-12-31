import type { Exercise, MobilityExercise, Unit } from '../domain/types';

type ExDef = Omit<Exercise, 'id'>;
const E = (d: ExDef & { id: string }): Exercise => d;

/**
 * Alle Übungen als Daten – der Katalog. Reihenfolge, Sätze, Wiederholungsbereich
 * und Steigerungsschritt lassen sich pro Übung in der App ändern.
 */
const LIST: Exercise[] = [
  // ── Standardplan Einheit A ──
  E({ id: 'hipthrust', name: 'Po-Heben an der Bank', gymName: 'Hip Thrust', sets: 3, repMin: 8, repMax: 12, step: 5, mode: 'weight', sketch: 'hipthrust', pattern: 'po', equipment: 'langhantel', muscles: 'Po (großer Gesäßmuskel), Oberschenkel-Rückseite', cue: 'Kinn zur Brust, oben 1 Sek. Po fest anspannen.' }),
  E({ id: 'beinpresse', name: 'Beinpresse (Füße hoch & breit)', gymName: 'Leg Press', sets: 3, repMin: 10, repMax: 15, step: 5, mode: 'weight', sketch: 'beinpresse', pattern: 'beine', equipment: 'maschine', muscles: 'Po, Oberschenkel vorne und innen', cue: 'Füße hoch und breit, Knie zeigen nach außen, unten kein runder Rücken.' }),
  E({ id: 'latzug', name: 'Latzug', gymName: 'Lat Pulldown', sets: 3, repMin: 8, repMax: 12, step: 2.5, mode: 'weight', sketch: 'latzug', pattern: 'ziehen', equipment: 'kabel', muscles: 'breiter Rückenmuskel, Bizeps', cue: 'Brust raus, Stange zur oberen Brust, Ellbogen nach unten ziehen.' }),
  E({ id: 'beinbeuger', name: 'Beinbeuger', gymName: 'Leg Curl, sitzend', sets: 2, repMin: 10, repMax: 15, step: 5, mode: 'weight', sketch: 'beinbeuger', pattern: 'beine', equipment: 'maschine', muscles: 'Oberschenkel-Rückseite', cue: 'Langsam zurück, Hüfte bleibt am Polster.' }),
  E({ id: 'rudern', name: 'Rudern am Kabel', gymName: 'Cable Row', sets: 3, repMin: 10, repMax: 12, step: 2.5, mode: 'weight', sketch: 'rudern', pattern: 'ziehen', equipment: 'kabel', muscles: 'mittlerer Rücken, hintere Schulter', cue: 'Schulterblätter zusammen, Oberkörper bleibt ruhig.' }),
  E({ id: 'deadbug', name: 'Rückenlage Arm-Bein-Strecken', gymName: 'Dead Bug', sets: 2, repMin: 8, repMax: 8, perSide: 'Seite', step: 0, mode: 'bodyweight', sketch: 'deadbug', pattern: 'rumpf', equipment: 'koerper', muscles: 'tiefe Bauchmuskeln', cue: 'Unterer Rücken bleibt am Boden, langsam ausatmen.' }),
  // ── Standardplan Einheit B ──
  E({ id: 'schraegbank', name: 'Schrägbankdrücken', gymName: 'Incline Dumbbell Press', sets: 3, repMin: 8, repMax: 12, step: 2.5, mode: 'weight', sketch: 'schraegbank', pattern: 'druecken', equipment: 'kurzhantel', muscles: 'obere Brust, vordere Schulter, Trizeps', cue: 'Schulterblätter zurück, Hanteln über der oberen Brust.' }),
  E({ id: 'rudern-maschine', name: 'Rudern an der Maschine', gymName: 'Chest-Supported Row', sets: 3, repMin: 8, repMax: 12, step: 2.5, mode: 'weight', sketch: 'rudern-maschine', pattern: 'ziehen', equipment: 'maschine', muscles: 'mittlerer Rücken, breiter Rückenmuskel', cue: 'Brust bleibt am Polster, Ellbogen eng nach hinten.' }),
  E({ id: 'schulterdruecken', name: 'Schulterdrücken', gymName: 'Shoulder Press (Maschine)', sets: 2, repMin: 10, repMax: 12, step: 2.5, mode: 'weight', sketch: 'schulterdruecken', pattern: 'druecken', equipment: 'maschine', muscles: 'Schultern, Trizeps', cue: 'Rücken am Polster, kein Hohlkreuz.' }),
  E({ id: 'facepull', name: 'Seil zum Gesicht ziehen', gymName: 'Face Pull', sets: 3, repMin: 12, repMax: 15, step: 2.5, mode: 'weight', sketch: 'facepull', pattern: 'ziehen', equipment: 'kabel', muscles: 'hintere Schulter, oberer Rücken – gut für die Haltung', cue: 'Seil zur Stirn, Hände auseinander, Daumen nach hinten.' }),
  E({ id: 'abduktoren', name: 'Beine auseinanderdrücken (Oberkörper leicht vor)', gymName: 'Abduktoren-Maschine', sets: 3, repMin: 15, repMax: 20, step: 5, mode: 'weight', sketch: 'abduktoren', pattern: 'po', equipment: 'maschine', muscles: 'seitlicher Po (mittlerer Gesäßmuskel)', cue: 'Oberkörper leicht nach vorn, außen kurz halten.' }),
  E({ id: 'pallof', name: 'Kabel seitlich halten und drücken', gymName: 'Pallof Press', sets: 2, repMin: 10, repMax: 10, perSide: 'Seite', step: 2.5, mode: 'weight', sketch: 'pallof', pattern: 'rumpf', equipment: 'kabel', muscles: 'Rumpf, schräge Bauchmuskeln', cue: 'Nicht mitdrehen lassen, Bauch fest.' }),
  // ── Standardplan Einheit C ──
  E({ id: 'kreuzheben', name: 'Hantel-Vorbeugen', gymName: 'Rumänisches Kreuzheben', sets: 3, repMin: 8, repMax: 10, step: 5, mode: 'weight', sketch: 'kreuzheben', pattern: 'po', equipment: 'langhantel', muscles: 'Po, Oberschenkel-Rückseite, unterer Rücken', cue: 'Po nach hinten schieben, Rücken gerade, Hantel nah am Bein.' }),
  E({ id: 'bulgarian', name: 'Ausfallschritt mit Fuß auf der Bank', gymName: 'Bulgarian Split Squat', sets: 3, repMin: 8, repMax: 12, perSide: 'Bein', step: 2.5, mode: 'weight', sketch: 'bulgarian', pattern: 'po', equipment: 'kurzhantel', muscles: 'Po, Oberschenkel vorne', cue: 'Oberkörper leicht vor, vorderes Knie über dem Fuß. Gewicht = pro Hand.' }),
  E({ id: 'klimmzug-maschine', name: 'Klimmzug-Maschine', gymName: 'Assisted Pull-up', sets: 3, repMin: 6, repMax: 10, step: 2.5, mode: 'assisted', sketch: 'klimmzug-maschine', pattern: 'ziehen', equipment: 'maschine', muscles: 'breiter Rückenmuskel, Bizeps', cue: 'Gewicht = Unterstützung: weniger kg ist schwerer. Brust zur Stange.' }),
  E({ id: 'brustpresse', name: 'Brustpresse', gymName: 'Chest Press', sets: 3, repMin: 8, repMax: 12, step: 2.5, mode: 'weight', sketch: 'brustpresse', pattern: 'druecken', equipment: 'maschine', muscles: 'Brust, vordere Schulter, Trizeps', cue: 'Griffe auf Brusthöhe, Schulterblätter bleiben hinten.' }),
  E({ id: 'reverse-fly', name: 'Arme nach hinten öffnen', gymName: 'Reverse Fly', sets: 2, repMin: 12, repMax: 15, step: 2.5, mode: 'weight', sketch: 'reverse-fly', pattern: 'ziehen', equipment: 'maschine', muscles: 'hintere Schulter, oberer Rücken', cue: 'Arme leicht gebeugt, Bewegung aus den Schultern, nicht schwingen.' }),
  E({ id: 'hyperextension', name: 'Po-Strecker-Bank (Po-betont)', gymName: '45° Hyperextension', sets: 2, repMin: 12, repMax: 15, step: 2.5, mode: 'weight', sketch: 'hyperextension', pattern: 'po', equipment: 'koerper', muscles: 'Po, unterer Rücken, Oberschenkel-Rückseite', cue: 'Rücken leicht rund, Bewegung aus der Hüfte, oben Po anspannen. 0 kg = ohne Zusatzgewicht.' }),

  // ── Katalog: Po ──
  E({ id: 'glute-maschine', name: 'Bein nach hinten drücken (Maschine)', gymName: 'Glute Kickback Machine', sets: 3, repMin: 10, repMax: 15, perSide: 'Bein', step: 5, mode: 'weight', sketch: 'geraet-maschine', pattern: 'po', equipment: 'maschine', muscles: 'Po (großer Gesäßmuskel)', cue: 'Becken bleibt ruhig, kein Hohlkreuz, oben kurz halten.' }),
  E({ id: 'kabel-kickback', name: 'Bein nach hinten am Kabel', gymName: 'Cable Kickback', sets: 3, repMin: 12, repMax: 15, perSide: 'Bein', step: 2.5, mode: 'weight', sketch: 'geraet-kabel', pattern: 'po', equipment: 'kabel', muscles: 'Po (großer Gesäßmuskel)', cue: 'Oberkörper leicht vor, Bein gerade nach hinten oben, nicht schwingen.' }),
  E({ id: 'hipthrust-maschine', name: 'Po-Heben an der Maschine', gymName: 'Hip Thrust Machine', sets: 3, repMin: 8, repMax: 12, step: 5, mode: 'weight', sketch: 'geraet-maschine', pattern: 'po', equipment: 'maschine', muscles: 'Po, Oberschenkel-Rückseite', cue: 'Kinn zur Brust, oben Po 1 Sek. fest anspannen.' }),
  E({ id: 'pull-through', name: 'Kabel zwischen den Beinen durchziehen', gymName: 'Cable Pull-Through', sets: 3, repMin: 12, repMax: 15, step: 2.5, mode: 'weight', sketch: 'geraet-kabel', pattern: 'po', equipment: 'kabel', muscles: 'Po, Oberschenkel-Rückseite', cue: 'Hüfte nach hinten schieben, mit dem Po nach vorn strecken, Arme bleiben locker.' }),
  E({ id: 'step-up', name: 'Auf die Bank steigen', gymName: 'Dumbbell Step-up', sets: 3, repMin: 8, repMax: 12, perSide: 'Bein', step: 2.5, mode: 'weight', sketch: 'geraet-kurzhantel', pattern: 'po', equipment: 'kurzhantel', muscles: 'Po, Oberschenkel vorne', cue: 'Ganzer Fuß auf der Bank, mit dem oberen Bein hochdrücken, nicht abstoßen.' }),
  E({ id: 'sumo-squat', name: 'Breite Kniebeuge mit Hantel', gymName: 'Dumbbell Sumo Squat', sets: 3, repMin: 10, repMax: 15, step: 2.5, mode: 'weight', sketch: 'geraet-kurzhantel', pattern: 'po', equipment: 'kurzhantel', muscles: 'Po, Oberschenkel innen', cue: 'Füße breit, Zehen nach außen, Knie folgen den Zehen.' }),
  E({ id: 'kabel-abduktion', name: 'Bein seitlich am Kabel', gymName: 'Cable Hip Abduction', sets: 2, repMin: 12, repMax: 15, perSide: 'Bein', step: 2.5, mode: 'weight', sketch: 'geraet-kabel', pattern: 'po', equipment: 'kabel', muscles: 'seitlicher Po', cue: 'Aufrecht stehen, Bein seitlich hoch, Fuß zeigt nach vorn.' }),
  // ── Beine ──
  E({ id: 'beinstrecker', name: 'Beinstrecker', gymName: 'Leg Extension', sets: 2, repMin: 12, repMax: 15, step: 5, mode: 'weight', sketch: 'geraet-maschine', pattern: 'beine', equipment: 'maschine', muscles: 'Oberschenkel vorne', cue: 'Knie auf Höhe der Drehachse, oben kurz halten, langsam ab.' }),
  E({ id: 'beinbeuger-liegend', name: 'Beinbeuger liegend', gymName: 'Lying Leg Curl', sets: 2, repMin: 10, repMax: 15, step: 5, mode: 'weight', sketch: 'geraet-maschine', pattern: 'beine', equipment: 'maschine', muscles: 'Oberschenkel-Rückseite', cue: 'Hüfte bleibt am Polster, langsam zurück.' }),
  E({ id: 'hackenschmidt', name: 'Kniebeuge an der Maschine', gymName: 'Hack Squat', sets: 3, repMin: 8, repMax: 12, step: 5, mode: 'weight', sketch: 'geraet-maschine', pattern: 'beine', equipment: 'maschine', muscles: 'Oberschenkel vorne, Po', cue: 'Rücken am Polster, tief runter, Knie folgen den Zehen.' }),
  E({ id: 'goblet-squat', name: 'Kniebeuge mit Hantel vor der Brust', gymName: 'Goblet Squat', sets: 3, repMin: 8, repMax: 12, step: 2.5, mode: 'weight', sketch: 'geraet-kurzhantel', pattern: 'beine', equipment: 'kurzhantel', muscles: 'Oberschenkel, Po, Rumpf', cue: 'Hantel an der Brust, Ellbogen zwischen die Knie, Brust bleibt oben.' }),
  E({ id: 'kniebeuge', name: 'Kniebeuge mit Langhantel', gymName: 'Back Squat', sets: 3, repMin: 6, repMax: 10, step: 5, mode: 'weight', sketch: 'geraet-langhantel', pattern: 'beine', equipment: 'langhantel', muscles: 'Oberschenkel, Po, Rumpf', cue: 'Stange auf dem oberen Rücken, Bauch fest, Fersen bleiben am Boden.' }),
  E({ id: 'ausfallschritt', name: 'Ausfallschritte gehend', gymName: 'Walking Lunges', sets: 2, repMin: 10, repMax: 12, perSide: 'Bein', step: 2.5, mode: 'weight', sketch: 'geraet-kurzhantel', pattern: 'beine', equipment: 'kurzhantel', muscles: 'Po, Oberschenkel', cue: 'Großer Schritt, hinteres Knie fast am Boden, Oberkörper aufrecht.' }),
  E({ id: 'adduktoren', name: 'Beine zusammendrücken', gymName: 'Adduktoren-Maschine', sets: 2, repMin: 12, repMax: 15, step: 5, mode: 'weight', sketch: 'geraet-maschine', pattern: 'beine', equipment: 'maschine', muscles: 'Oberschenkel innen', cue: 'Langsam öffnen, innen kurz halten.' }),
  E({ id: 'wadenheben', name: 'Wadenheben', gymName: 'Calf Raise (Maschine)', sets: 2, repMin: 12, repMax: 15, step: 5, mode: 'weight', sketch: 'geraet-maschine', pattern: 'beine', equipment: 'maschine', muscles: 'Waden', cue: 'Ganz hoch auf die Zehen, unten tief dehnen, nicht federn.' }),
  // ── Rücken / Ziehen ──
  E({ id: 'latzug-eng', name: 'Latzug eng', gymName: 'Close-Grip Pulldown', sets: 3, repMin: 8, repMax: 12, step: 2.5, mode: 'weight', sketch: 'latzug', pattern: 'ziehen', equipment: 'kabel', muscles: 'breiter Rückenmuskel, Bizeps', cue: 'Griff zur Brust, Ellbogen nah am Körper.' }),
  E({ id: 'kh-rudern', name: 'Rudern mit Hantel einarmig', gymName: 'One-Arm Dumbbell Row', sets: 3, repMin: 8, repMax: 12, perSide: 'Seite', step: 2.5, mode: 'weight', sketch: 'geraet-kurzhantel', pattern: 'ziehen', equipment: 'kurzhantel', muscles: 'breiter Rückenmuskel, mittlerer Rücken', cue: 'Hand und Knie auf der Bank, Rücken gerade, Hantel zur Hüfte ziehen.' }),
  E({ id: 'lh-rudern', name: 'Rudern mit Langhantel', gymName: 'Barbell Row', sets: 3, repMin: 8, repMax: 10, step: 2.5, mode: 'weight', sketch: 'geraet-langhantel', pattern: 'ziehen', equipment: 'langhantel', muscles: 'ganzer Rücken, hintere Schulter', cue: 'Oberkörper vorgebeugt, Rücken gerade, Stange zum Bauchnabel.' }),
  E({ id: 'tbar-rudern', name: 'T-Stangen-Rudern', gymName: 'T-Bar Row', sets: 3, repMin: 8, repMax: 12, step: 2.5, mode: 'weight', sketch: 'geraet-maschine', pattern: 'ziehen', equipment: 'maschine', muscles: 'mittlerer Rücken, breiter Rückenmuskel', cue: 'Brust ans Polster, Ellbogen nach hinten.' }),
  E({ id: 'ueberzug', name: 'Gestreckte Arme nach unten ziehen', gymName: 'Straight-Arm Pulldown', sets: 2, repMin: 12, repMax: 15, step: 2.5, mode: 'weight', sketch: 'geraet-kabel', pattern: 'ziehen', equipment: 'kabel', muscles: 'breiter Rückenmuskel', cue: 'Arme fast gestreckt, Stange in großem Bogen zu den Oberschenkeln.' }),
  E({ id: 'klimmzug', name: 'Klimmzug', gymName: 'Pull-up', sets: 3, repMin: 3, repMax: 8, step: 2.5, mode: 'weight', sketch: 'klimmzug-maschine', pattern: 'ziehen', equipment: 'koerper', muscles: 'breiter Rückenmuskel, Bizeps', cue: 'Aus dem toten Hang, Brust zur Stange. 0 kg = Körpergewicht.' }),
  E({ id: 'kh-reverse-fly', name: 'Vorgebeugt Arme seitlich heben', gymName: 'Dumbbell Reverse Fly', sets: 2, repMin: 12, repMax: 15, step: 1, mode: 'weight', sketch: 'reverse-fly', pattern: 'ziehen', equipment: 'kurzhantel', muscles: 'hintere Schulter, oberer Rücken', cue: 'Vorgebeugt, Rücken gerade, leichte Hanteln, Daumen leicht nach oben.' }),
  // ── Brust / Schultern / Drücken ──
  E({ id: 'bankdruecken', name: 'Bankdrücken', gymName: 'Barbell Bench Press', sets: 3, repMin: 6, repMax: 10, step: 2.5, mode: 'weight', sketch: 'geraet-langhantel', pattern: 'druecken', equipment: 'langhantel', muscles: 'Brust, vordere Schulter, Trizeps', cue: 'Schulterblätter zusammen, Stange zur unteren Brust, Füße fest am Boden.' }),
  E({ id: 'kh-bankdruecken', name: 'Bankdrücken mit Kurzhanteln', gymName: 'Dumbbell Bench Press', sets: 3, repMin: 8, repMax: 12, step: 2.5, mode: 'weight', sketch: 'geraet-kurzhantel', pattern: 'druecken', equipment: 'kurzhantel', muscles: 'Brust, vordere Schulter, Trizeps', cue: 'Hanteln über der Brust, Ellbogen etwa 45° vom Körper.' }),
  E({ id: 'butterfly', name: 'Arme vor der Brust zusammenführen', gymName: 'Pec Deck / Butterfly', sets: 2, repMin: 12, repMax: 15, step: 2.5, mode: 'weight', sketch: 'geraet-maschine', pattern: 'druecken', equipment: 'maschine', muscles: 'Brust', cue: 'Arme leicht gebeugt, Brust raus, langsam öffnen.' }),
  E({ id: 'kh-schulterdruecken', name: 'Schulterdrücken mit Kurzhanteln', gymName: 'Dumbbell Shoulder Press', sets: 3, repMin: 8, repMax: 12, step: 2, mode: 'weight', sketch: 'geraet-kurzhantel', pattern: 'druecken', equipment: 'kurzhantel', muscles: 'Schultern, Trizeps', cue: 'Sitzend mit Lehne, Hanteln über den Kopf, kein Hohlkreuz.' }),
  E({ id: 'seitheben', name: 'Arme seitlich heben', gymName: 'Dumbbell Lateral Raise', sets: 3, repMin: 12, repMax: 15, step: 1, mode: 'weight', sketch: 'geraet-kurzhantel', pattern: 'druecken', equipment: 'kurzhantel', muscles: 'seitliche Schulter', cue: 'Bis Schulterhöhe, Ellbogen leicht gebeugt, nicht schwingen.' }),
  E({ id: 'kabel-seitheben', name: 'Arm seitlich heben am Kabel', gymName: 'Cable Lateral Raise', sets: 2, repMin: 12, repMax: 15, perSide: 'Seite', step: 2.5, mode: 'weight', sketch: 'geraet-kabel', pattern: 'druecken', equipment: 'kabel', muscles: 'seitliche Schulter', cue: 'Kabel von unten, Arm bis Schulterhöhe, langsam ab.' }),
  E({ id: 'liegestuetz', name: 'Liegestütz', gymName: 'Push-up', sets: 3, repMin: 8, repMax: 15, step: 0, mode: 'bodyweight', sketch: 'geraet-koerper', pattern: 'druecken', equipment: 'koerper', muscles: 'Brust, Trizeps, Rumpf', cue: 'Körper wie ein Brett. Zu schwer? Hände auf eine Bank.' }),
  E({ id: 'dips-maschine', name: 'Dip-Maschine', gymName: 'Assisted Dip', sets: 2, repMin: 8, repMax: 12, step: 2.5, mode: 'assisted', sketch: 'geraet-maschine', pattern: 'druecken', equipment: 'maschine', muscles: 'Trizeps, untere Brust', cue: 'Gewicht = Unterstützung. Schultern tief, nur so weit runter, wie es angenehm ist.' }),
  // ── Arme ──
  E({ id: 'bizeps-kh', name: 'Bizeps-Curl mit Kurzhanteln', gymName: 'Dumbbell Curl', sets: 2, repMin: 10, repMax: 12, step: 1, mode: 'weight', sketch: 'geraet-kurzhantel', pattern: 'arme', equipment: 'kurzhantel', muscles: 'Bizeps', cue: 'Ellbogen bleiben am Körper, nicht schwingen.' }),
  E({ id: 'hammer-curl', name: 'Hammer-Curl', gymName: 'Hammer Curl', sets: 2, repMin: 10, repMax: 12, step: 1, mode: 'weight', sketch: 'geraet-kurzhantel', pattern: 'arme', equipment: 'kurzhantel', muscles: 'Bizeps, Unterarm', cue: 'Daumen zeigen nach oben, Ellbogen ruhig.' }),
  E({ id: 'bizeps-maschine', name: 'Bizeps-Maschine', gymName: 'Biceps Curl Machine', sets: 2, repMin: 10, repMax: 15, step: 2.5, mode: 'weight', sketch: 'geraet-maschine', pattern: 'arme', equipment: 'maschine', muscles: 'Bizeps', cue: 'Oberarme ganz auf dem Polster, langsam ablassen.' }),
  E({ id: 'trizeps-kabel', name: 'Trizeps am Kabel', gymName: 'Triceps Pushdown', sets: 2, repMin: 10, repMax: 15, step: 2.5, mode: 'weight', sketch: 'geraet-kabel', pattern: 'arme', equipment: 'kabel', muscles: 'Trizeps', cue: 'Ellbogen bleiben am Körper, unten ganz strecken.' }),
  E({ id: 'trizeps-ueberkopf', name: 'Trizeps über Kopf am Kabel', gymName: 'Overhead Cable Extension', sets: 2, repMin: 10, repMax: 15, step: 2.5, mode: 'weight', sketch: 'geraet-kabel', pattern: 'arme', equipment: 'kabel', muscles: 'Trizeps (langer Kopf)', cue: 'Rücken zum Kabel, Ellbogen zeigen nach vorn, nur Unterarme bewegen.' }),
  // ── Rumpf ──
  E({ id: 'plank', name: 'Unterarmstütz', gymName: 'Plank', sets: 2, repMin: 30, repMax: 60, repUnit: 'Sek.', step: 0, mode: 'bodyweight', sketch: 'geraet-koerper', pattern: 'rumpf', equipment: 'koerper', muscles: 'ganzer Rumpf', cue: 'Körper wie ein Brett, Po leicht angespannt, ruhig atmen.' }),
  E({ id: 'seitstuetz', name: 'Seitstütz', gymName: 'Side Plank', sets: 2, repMin: 20, repMax: 45, repUnit: 'Sek.', perSide: 'Seite', step: 0, mode: 'bodyweight', sketch: 'geraet-koerper', pattern: 'rumpf', equipment: 'koerper', muscles: 'seitlicher Rumpf, seitlicher Po', cue: 'Ellbogen unter der Schulter, Hüfte hoch, Körper gerade.' }),
  E({ id: 'bauchmaschine', name: 'Bauch-Maschine', gymName: 'Ab Crunch Machine', sets: 2, repMin: 12, repMax: 15, step: 2.5, mode: 'weight', sketch: 'geraet-maschine', pattern: 'rumpf', equipment: 'maschine', muscles: 'gerade Bauchmuskeln', cue: 'Rücken rund einrollen, nicht mit den Armen ziehen.' }),
  E({ id: 'beinheben', name: 'Beine heben im Stützgerät', gymName: "Captain's Chair Knee Raise", sets: 2, repMin: 8, repMax: 15, step: 0, mode: 'bodyweight', sketch: 'geraet-koerper', pattern: 'rumpf', equipment: 'koerper', muscles: 'untere Bauchmuskeln', cue: 'Rücken an der Lehne, Knie langsam zur Brust, nicht schwingen.' }),
  E({ id: 'bauernlauf', name: 'Hanteln tragen und gehen', gymName: "Farmer's Walk", sets: 2, repMin: 30, repMax: 45, repUnit: 'Sek.', step: 2.5, mode: 'weight', sketch: 'geraet-kurzhantel', pattern: 'rumpf', equipment: 'kurzhantel', muscles: 'Rumpf, Griffkraft, Schultern', cue: 'Schwere Hanteln, aufrecht gehen, Schultern tief. Gewicht = pro Hand.' }),
  E({ id: 'kabel-holzhacker', name: 'Kabel schräg ziehen', gymName: 'Cable Woodchop', sets: 2, repMin: 10, repMax: 12, perSide: 'Seite', step: 2.5, mode: 'weight', sketch: 'geraet-kabel', pattern: 'rumpf', equipment: 'kabel', muscles: 'schräge Bauchmuskeln', cue: 'Arme lang, Drehung aus dem Oberkörper, Hüfte stabil.' }),
  // ── Ohne Geräte (zu Hause) ──
  E({ id: 'po-bruecke', name: 'Po-Brücke', gymName: 'Glute Bridge', sets: 3, repMin: 12, repMax: 20, step: 0, mode: 'bodyweight', sketch: 'bruecke', pattern: 'po', equipment: 'koerper', muscles: 'Po, Oberschenkel-Rückseite', cue: 'Füße nah am Po, oben 2 Sek. Po fest anspannen.' }),
  E({ id: 'po-bruecke-einbeinig', name: 'Po-Brücke einbeinig', gymName: 'Single-Leg Glute Bridge', sets: 3, repMin: 8, repMax: 15, perSide: 'Bein', step: 0, mode: 'bodyweight', sketch: 'bruecke', pattern: 'po', equipment: 'koerper', muscles: 'Po, Oberschenkel-Rückseite', cue: 'Ein Bein gestreckt in der Luft, Becken bleibt gerade.' }),
  E({ id: 'kniebeuge-koerper', name: 'Kniebeuge ohne Gewicht', gymName: 'Bodyweight Squat', sets: 3, repMin: 12, repMax: 20, step: 0, mode: 'bodyweight', sketch: 'hocke', pattern: 'beine', equipment: 'koerper', muscles: 'Oberschenkel, Po', cue: 'Po nach hinten, Brust bleibt oben, Fersen am Boden.' }),
  E({ id: 'ausfallschritt-koerper', name: 'Ausfallschritt rückwärts', gymName: 'Reverse Lunge', sets: 3, repMin: 8, repMax: 12, perSide: 'Bein', step: 0, mode: 'bodyweight', sketch: 'hueftbeuger', pattern: 'po', equipment: 'koerper', muscles: 'Po, Oberschenkel vorne', cue: 'Großer Schritt nach hinten, vorderes Knie bleibt über dem Fuß.' }),
  E({ id: 'birddog-kraft', name: 'Arm-Bein-Strecken', gymName: 'Bird Dog', sets: 2, repMin: 8, repMax: 12, perSide: 'Seite', step: 0, mode: 'bodyweight', sketch: 'birddog', pattern: 'rumpf', equipment: 'koerper', muscles: 'Rückenstrecker, Po, Rumpf', cue: 'Rücken bleibt gerade wie ein Tisch, 2 Sek. halten.' }),
  E({ id: 'y-heben', name: 'Bauchlage Arme zum Y heben', gymName: 'Prone Y-Raise', sets: 3, repMin: 10, repMax: 15, step: 0, mode: 'bodyweight', sketch: 'wallslide', pattern: 'ziehen', equipment: 'koerper', muscles: 'oberer Rücken, hintere Schulter – gut für die Haltung', cue: 'Stirn bleibt am Boden, Daumen nach oben, Schulterblätter nach hinten unten.' }),
];

export const EXERCISES: Record<string, Exercise> = Object.fromEntries(LIST.map((e) => [e.id, e]));
export const CATALOG: Exercise[] = LIST;

export const PATTERN_LABEL: Record<string, string> = {
  po: 'Po', beine: 'Beine', ziehen: 'Rücken (Ziehen)', druecken: 'Brust & Schultern (Drücken)', arme: 'Arme', rumpf: 'Bauch & Rumpf',
};
export const EQUIPMENT_LABEL: Record<string, string> = {
  maschine: 'Maschine', kabel: 'Kabelzug', kurzhantel: 'Kurzhantel', langhantel: 'Langhantel', koerper: 'Körpergewicht',
};

export const UNIT_PLAN: Record<Unit, { title: string; exercises: string[] }> = {
  A: { title: 'Po & Beine schwer + Rücken', exercises: ['hipthrust', 'beinpresse', 'latzug', 'beinbeuger', 'rudern', 'deadbug'] },
  B: { title: 'Oberkörper & Haltung + leichte Po-Arbeit', exercises: ['schraegbank', 'rudern-maschine', 'schulterdruecken', 'facepull', 'abduktoren', 'pallof'] },
  C: { title: 'Ganzkörper, zweiter Po-Tag', exercises: ['kreuzheben', 'bulgarian', 'klimmzug-maschine', 'brustpresse', 'reverse-fly', 'hyperextension'] },
};

export const WARMUP: MobilityExercise[] = [
  { id: 'stepper', name: 'Stepper', gymName: 'Stair Climber', dose: '3 Min. locker', description: 'Locker steigen, Hände nur leicht an den Griffen. Du sollst warm werden, nicht außer Atem sein.', sketch: 'stepper' },
  { id: 'huefte', name: 'Hüfte dehnen', gymName: 'Hip Flexor Stretch', dose: '2 × 30 Sek./Seite', description: 'Ein Knie am Boden. Po fest anspannen, Hüfte leicht nach vorn schieben. Oberkörper bleibt aufrecht.', sketch: 'hueftbeuger' },
  { id: 'openbook', name: 'Buch öffnen', gymName: 'Open Book', dose: '8/Seite', description: 'Seitlage, Knie angewinkelt. Oberen Arm in großem Bogen nach hinten öffnen, Blick folgt der Hand.', sketch: 'openbook' },
  { id: 'bruecke', name: 'Po-Brücke', gymName: 'Glute Bridge', dose: '15 ×', description: 'Rückenlage, Füße aufgestellt. Po anspannen, Hüfte hochdrücken, kurz halten, langsam ablassen.', sketch: 'bruecke' },
  { id: 'band', name: 'Band auseinanderziehen', gymName: 'Band Pull-Apart', dose: '15 ×', description: 'Gummiband vor der Brust mit gestreckten Armen halten. Auseinanderziehen, bis es die Brust berührt, Schulterblätter zusammen. Langsam zurück.', sketch: 'band' },
  { id: 'aufwaermsatz', name: 'Aufwärmsätze', gymName: 'Warm-up Sets', dose: '1–2 Sätze', description: 'Die erste Übung des Tages 1–2 Mal ganz leicht machen: etwa die Hälfte vom Arbeitsgewicht, 8–10 Wiederholungen.', sketch: 'hipthrust' },
];

export const MOBILITY: MobilityExercise[] = [
  { id: 'catcow', name: 'Katzenbuckel', gymName: 'Cat-Cow', dose: '8 ×', description: 'Vierfüßlerstand. Rücken rund machen, Kopf runter – dann Hohlkreuz, Blick nach vorn. Langsam im Wechsel.', sketch: 'catcow' },
  { id: 'hueftbeuger', name: 'Hüfte dehnen', gymName: 'Hip Flexor Stretch', dose: '30 Sek./Seite', description: 'Ein Knie am Boden. Po fest anspannen, Hüfte leicht nach vorn schieben. Oberkörper bleibt aufrecht.', sketch: 'hueftbeuger' },
  { id: 'bruecke', name: 'Po-Brücke', gymName: 'Glute Bridge', dose: '15 ×', description: 'Rückenlage, Füße aufgestellt. Po anspannen, Hüfte hochdrücken, 2 Sek. halten, langsam ablassen.', sketch: 'bruecke' },
  { id: 'birddog', name: 'Arm-Bein-Strecken', gymName: 'Bird Dog', dose: '6/Seite', description: 'Vierfüßlerstand. Rechten Arm und linkes Bein lang strecken, 2 Sek. halten, wechseln. Rücken bleibt gerade.', sketch: 'birddog' },
  { id: 'openbook', name: 'Buch öffnen', gymName: 'Open Book', dose: '8/Seite', description: 'Seitlage, Knie angewinkelt. Oberen Arm in großem Bogen nach hinten öffnen, Blick folgt der Hand.', sketch: 'openbook' },
  { id: 'hocke', name: 'Tiefe Hocke halten', gymName: 'Deep Squat', dose: '30–60 Sek.', description: 'Am Türrahmen festhalten, tief in die Hocke. Fersen bleiben am Boden, Brust aufrecht.', sketch: 'hocke' },
  { id: 'wallslide', name: 'Arme an der Wand', gymName: 'Wall Slides', dose: '10 ×', description: 'Rücken und Arme an die Wand. Arme langsam hoch- und runterschieben, ohne die Wand zu verlassen.', sketch: 'wallslide' },
];

export const TIPS = [
  'Erholung ist Training.',
  'Eiweiß zu jeder Mahlzeit – das hält satt und schützt deine Muskeln.',
  'Ein verpasstes Training ist kein Drama. Weiter im Plan.',
  'Schritte zählen: kurze Wege zu Fuß, Treppe statt Aufzug.',
  'Schlaf ist dein bester Fettverbrenner. Licht aus um 22:15.',
  'Haltung: Brust raus, Schultern locker nach hinten unten.',
  'Wasser trinken: ein großes Glas direkt nach dem Aufstehen.',
  'Der Wochenschnitt zählt, nicht die Zahl von heute.',
  'Sauber vor schwer: Technik geht vor Gewicht.',
  'Bereite das Frühstück für morgen heute Abend vor.',
  'Ab 21:30 Handy weg – dein Schlaf dankt es dir.',
  'Kleine Schritte, jeden Tag. So fliegst du.',
];
