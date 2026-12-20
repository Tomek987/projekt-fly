import type { Exercise, MobilityExercise, Unit } from '../domain/types';

/**
 * Alle Übungen als Daten. Reihenfolge, Sätze, Wiederholungsbereich und
 * Steigerungsschritt lassen sich hier (und später in der App) anpassen.
 */
export const EXERCISES: Record<string, Exercise> = {
  hipthrust: { id: 'hipthrust', name: 'Po-Heben an der Bank', gymName: 'Hip Thrust', sets: 3, repMin: 8, repMax: 12, step: 5, mode: 'weight', sketch: 'hipthrust', pattern: 'po', cue: 'Kinn zur Brust, oben 1 Sek. Po fest anspannen.' },
  beinpresse: { id: 'beinpresse', name: 'Beinpresse (Füße hoch & breit)', gymName: 'Leg Press', sets: 3, repMin: 10, repMax: 15, step: 5, mode: 'weight', sketch: 'beinpresse', pattern: 'beine', cue: 'Füße hoch und breit, Knie zeigen nach außen, unten kein runder Rücken.' },
  latzug: { id: 'latzug', name: 'Latzug', gymName: 'Lat Pulldown', sets: 3, repMin: 8, repMax: 12, step: 2.5, mode: 'weight', sketch: 'latzug', pattern: 'ziehen', cue: 'Brust raus, Stange zur oberen Brust, Ellbogen nach unten ziehen.' },
  beinbeuger: { id: 'beinbeuger', name: 'Beinbeuger', gymName: 'Leg Curl, sitzend', sets: 2, repMin: 10, repMax: 15, step: 5, mode: 'weight', sketch: 'beinbeuger', pattern: 'beine', cue: 'Langsam zurück, Hüfte bleibt am Polster.' },
  rudern: { id: 'rudern', name: 'Rudern am Kabel', gymName: 'Cable Row', sets: 3, repMin: 10, repMax: 12, step: 2.5, mode: 'weight', sketch: 'rudern', pattern: 'ziehen', cue: 'Schulterblätter zusammen, Oberkörper bleibt ruhig.' },
  deadbug: { id: 'deadbug', name: 'Rückenlage Arm-Bein-Strecken', gymName: 'Dead Bug', sets: 2, repMin: 8, repMax: 8, perSide: 'Seite', step: 0, mode: 'bodyweight', sketch: 'deadbug', pattern: 'rumpf', cue: 'Unterer Rücken bleibt am Boden, langsam ausatmen.' },

  schraegbank: { id: 'schraegbank', name: 'Schrägbankdrücken', gymName: 'Incline Dumbbell Press', sets: 3, repMin: 8, repMax: 12, step: 2.5, mode: 'weight', sketch: 'schraegbank', pattern: 'druecken', cue: 'Schulterblätter zurück, Hanteln über der oberen Brust.' },
  'rudern-maschine': { id: 'rudern-maschine', name: 'Rudern an der Maschine', gymName: 'Chest-Supported Row', sets: 3, repMin: 8, repMax: 12, step: 2.5, mode: 'weight', sketch: 'rudern-maschine', pattern: 'ziehen', cue: 'Brust bleibt am Polster, Ellbogen eng nach hinten.' },
  schulterdruecken: { id: 'schulterdruecken', name: 'Schulterdrücken', gymName: 'Shoulder Press (Maschine)', sets: 2, repMin: 10, repMax: 12, step: 2.5, mode: 'weight', sketch: 'schulterdruecken', pattern: 'druecken', cue: 'Rücken am Polster, kein Hohlkreuz.' },
  facepull: { id: 'facepull', name: 'Seil zum Gesicht ziehen', gymName: 'Face Pull', sets: 3, repMin: 12, repMax: 15, step: 2.5, mode: 'weight', sketch: 'facepull', pattern: 'ziehen', cue: 'Seil zur Stirn, Hände auseinander, Daumen nach hinten.' },
  abduktoren: { id: 'abduktoren', name: 'Beine auseinanderdrücken (Oberkörper leicht vor)', gymName: 'Abduktoren-Maschine', sets: 3, repMin: 15, repMax: 20, step: 5, mode: 'weight', sketch: 'abduktoren', pattern: 'po', cue: 'Oberkörper leicht nach vorn, außen kurz halten.' },
  pallof: { id: 'pallof', name: 'Kabel seitlich halten und drücken', gymName: 'Pallof Press', sets: 2, repMin: 10, repMax: 10, perSide: 'Seite', step: 2.5, mode: 'weight', sketch: 'pallof', pattern: 'rumpf', cue: 'Nicht mitdrehen lassen, Bauch fest.' },

  kreuzheben: { id: 'kreuzheben', name: 'Hantel-Vorbeugen', gymName: 'Rumänisches Kreuzheben', sets: 3, repMin: 8, repMax: 10, step: 5, mode: 'weight', sketch: 'kreuzheben', pattern: 'po', cue: 'Po nach hinten schieben, Rücken gerade, Hantel nah am Bein.' },
  bulgarian: { id: 'bulgarian', name: 'Ausfallschritt mit Fuß auf der Bank', gymName: 'Bulgarian Split Squat', sets: 3, repMin: 8, repMax: 12, perSide: 'Bein', step: 2.5, mode: 'weight', sketch: 'bulgarian', pattern: 'po', cue: 'Oberkörper leicht vor, vorderes Knie über dem Fuß. Gewicht = pro Hand.' },
  'klimmzug-maschine': { id: 'klimmzug-maschine', name: 'Klimmzug-Maschine', gymName: 'Assisted Pull-up', sets: 3, repMin: 6, repMax: 10, step: 2.5, mode: 'assisted', sketch: 'klimmzug-maschine', pattern: 'ziehen', cue: 'Gewicht = Unterstützung: weniger kg ist schwerer. Brust zur Stange.' },
  brustpresse: { id: 'brustpresse', name: 'Brustpresse', gymName: 'Chest Press', sets: 3, repMin: 8, repMax: 12, step: 2.5, mode: 'weight', sketch: 'brustpresse', pattern: 'druecken', cue: 'Griffe auf Brusthöhe, Schulterblätter bleiben hinten.' },
  'reverse-fly': { id: 'reverse-fly', name: 'Arme nach hinten öffnen', gymName: 'Reverse Fly', sets: 2, repMin: 12, repMax: 15, step: 2.5, mode: 'weight', sketch: 'reverse-fly', pattern: 'ziehen', cue: 'Arme leicht gebeugt, Bewegung aus den Schultern, nicht schwingen.' },
  hyperextension: { id: 'hyperextension', name: 'Po-Strecker-Bank (Po-betont)', gymName: '45° Hyperextension', sets: 2, repMin: 12, repMax: 15, step: 2.5, mode: 'weight', sketch: 'hyperextension', pattern: 'po', cue: 'Rücken leicht rund, Bewegung aus der Hüfte, oben Po anspannen. 0 kg = ohne Zusatzgewicht.' },
};

export const UNIT_PLAN: Record<Unit, { title: string; exercises: string[] }> = {
  A: { title: 'Po & Beine schwer + Rücken', exercises: ['hipthrust', 'beinpresse', 'latzug', 'beinbeuger', 'rudern', 'deadbug'] },
  B: { title: 'Oberkörper & Haltung + leichte Po-Arbeit', exercises: ['schraegbank', 'rudern-maschine', 'schulterdruecken', 'facepull', 'abduktoren', 'pallof'] },
  C: { title: 'Ganzkörper, zweiter Po-Tag', exercises: ['kreuzheben', 'bulgarian', 'klimmzug-maschine', 'brustpresse', 'reverse-fly', 'hyperextension'] },
};

export const WARMUP = [
  { id: 'stepper', text: '3 Min. Stepper locker' },
  { id: 'huefte', text: 'Hüfte dehnen im Halbknien, 2 × 30 Sek. pro Seite, Po anspannen' },
  { id: 'openbook', text: 'Buch öffnen (Open Book), 8 pro Seite' },
  { id: 'bruecke', text: 'Po-Brücke, 15 ×' },
  { id: 'band', text: 'Band auseinanderziehen (Band Pull-Apart), 15 ×' },
  { id: 'aufwaermsatz', text: '1–2 leichte Aufwärmsätze der ersten Übung' },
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
