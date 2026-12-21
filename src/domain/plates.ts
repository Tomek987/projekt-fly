export const DEFAULT_PLATES = [25, 20, 15, 10, 5, 2.5, 1.25];

export interface PlateResult {
  /** Scheiben pro Seite, schwerste zuerst */
  perSide: number[];
  /** tatsächlich erreichbares Gesamtgewicht */
  achieved: number;
  /** Differenz zum Wunschgewicht (positiv = fehlt) */
  missing: number;
}

/**
 * Welche Scheiben kommen pro Seite drauf?
 * total = Gesamtgewicht inkl. Stange/Schlitten, empty = Leergewicht.
 */
export function platesPerSide(total: number, empty: number, plates: number[] = DEFAULT_PLATES): PlateResult {
  const sorted = [...plates].filter((p) => p > 0).sort((a, b) => b - a);
  // in Gramm rechnen, damit 1,25 kg genau bleibt
  let side = Math.round(((total - empty) / 2) * 1000);
  const perSide: number[] = [];
  if (side > 0) {
    for (const p of sorted) {
      const g = Math.round(p * 1000);
      while (side >= g) {
        perSide.push(p);
        side -= g;
      }
    }
  }
  const achieved = empty + 2 * perSide.reduce((a, b) => a + b, 0);
  return { perSide, achieved: Math.round(achieved * 1000) / 1000, missing: Math.round((total - achieved) * 1000) / 1000 };
}
