/**
 * Liest den Text, den der iPhone-Kurzbefehl aus Apple Health in die Zwischenablage kopiert.
 * Bewusst tolerant: Einheiten, Komma/Punkt, Tausenderpunkte, mehrere Werte (werden summiert),
 * Schlaf als Stunden, „h:mm“, „7 Std. 20 Min.“ oder Sekunden.
 */
export interface HealthValues { weight?: number; steps?: number; sleepH?: number; kcal?: number; proteinG?: number }
export type HealthKey = keyof HealthValues;

const KEYS: [HealthKey, RegExp][] = [
  ['weight', /^(gewicht|körpergewicht|koerpergewicht|weight)/],
  ['steps', /^(schritte|steps)/],
  ['sleepH', /^(schlaf|sleep)/],
  ['kcal', /^(kalorien|kcal|nahrungsenergie|energie|calories|dietary energy)/],
  ['proteinG', /^(eiweiß|eiweiss|protein)/],
];

/** Zahl aus deutschem/englischem Format: „8.123“ (Tausender), „97,4“, „1,234.5“ */
export function toNumber(raw: string): number | undefined {
  let s = raw.replace(/[\s\u00a0\u202f]/g, '');
  if (!/\d/.test(s)) return undefined;
  if (/^\d{1,3}([.,]\d{3})+$/.test(s) && !/^\d{1,3}[.,]\d{3}$/.test(s.replace(/^0/, ''))) s = s.replace(/[.,]/g, '');
  else if (/^\d{1,3}\.\d{3}$/.test(s)) s = s.replace('.', ''); // 8.123 Schritte
  else if (s.includes(',') && s.includes('.')) s = s.lastIndexOf(',') > s.lastIndexOf('.') ? s.replace(/\./g, '').replace(',', '.') : s.replace(/,/g, '');
  else s = s.replace(',', '.');
  const n = Number(s);
  return Number.isFinite(n) ? n : undefined;
}

/** eine Schlafangabe in Stunden */
export function sleepHours(raw: string): number | undefined {
  const t = raw.toLowerCase();
  const hm = t.match(/(\d+):(\d{2})(?::(\d{2}))?/);
  if (hm) return +hm[1] + +hm[2] / 60 + (hm[3] ? +hm[3] / 3600 : 0);
  const h = t.match(/(\d+(?:[.,]\d+)?)\s*(std|stunden|h\b|hr|hours?)/);
  const m = t.match(/(\d+)\s*(min|minuten|m\b)/);
  const s = t.match(/(\d+)\s*(sek|s\b|sec)/);
  if (h || m) return (h ? toNumber(h[1])! : 0) + (m ? +m[1] / 60 : 0) + (s ? +s[1] / 3600 : 0);
  const n = toNumber(t.replace(/[^\d.,]/g, ''));
  if (n === undefined) return undefined;
  if (n > 1440) return n / 3600; // Sekunden
  if (n > 24) return n / 60; // Minuten
  return n;
}

function valuesOf(key: HealthKey, text: string): number[] {
  if (key === 'sleepH') {
    // mehrere Abschnitte („2:10:00, 3:05:00“ oder je Zeile) einzeln lesen
    return text.split(/[;\n]|,\s+(?=\d)/).map(sleepHours).filter((v): v is number => v !== undefined && v > 0);
  }
  const nums = text.match(/\d[\d.,\u00a0\u202f]*\d|\d/g) ?? [];
  return nums.map((n) => toNumber(n.replace(/[.,]$/, ''))).filter((v): v is number => v !== undefined);
}

export function parseHealthText(text: string): HealthValues {
  const found: Partial<Record<HealthKey, number[]>> = {};
  let current: HealthKey | undefined;
  for (const raw of text.split(/\r?\n/)) {
    const line = raw.trim();
    if (!line) continue;
    const m = line.match(/^([^:=\d]+?)\s*[:=]\s*(.*)$/);
    let rest = line;
    if (m) {
      const label = m[1].trim().toLowerCase();
      const hit = KEYS.find(([, re]) => re.test(label));
      current = hit?.[0];
      rest = m[2];
    }
    if (!current) continue;
    const vals = valuesOf(current, rest);
    if (vals.length) (found[current] ??= []).push(...vals);
  }
  const out: HealthValues = {};
  const sum = (a: number[]) => a.reduce((x, y) => x + y, 0);
  if (found.weight?.length) out.weight = Math.round(found.weight[0] * 10) / 10;
  if (found.steps?.length) out.steps = Math.round(sum(found.steps));
  if (found.sleepH?.length) out.sleepH = Math.round(sum(found.sleepH) * 10) / 10;
  if (found.kcal?.length) out.kcal = Math.round(sum(found.kcal));
  if (found.proteinG?.length) out.proteinG = Math.round(sum(found.proteinG));
  // Unplausibles weglassen
  if (out.weight !== undefined && (out.weight < 30 || out.weight > 300)) delete out.weight;
  if (out.sleepH !== undefined && out.sleepH > 16) delete out.sleepH;
  if (out.steps !== undefined && out.steps > 100000) delete out.steps;
  if (out.kcal !== undefined && out.kcal > 15000) delete out.kcal;
  if (out.proteinG !== undefined && out.proteinG > 600) delete out.proteinG;
  return out;
}

export const HEALTH_LABEL: Record<HealthKey, string> = {
  weight: 'Gewicht', steps: 'Schritte', sleepH: 'Schlaf', kcal: 'Kalorien', proteinG: 'Eiweiß',
};
export const HEALTH_UNIT: Record<HealthKey, string> = { weight: 'kg', steps: '', sleepH: 'Std.', kcal: 'kcal', proteinG: 'g' };

/** Vorlage für das Text-Feld im Kurzbefehl */
export const SHORTCUT_TEMPLATE = 'FLY\nGewicht: \nSchritte: \nSchlaf: \nKalorien: \nEiweiß: ';
