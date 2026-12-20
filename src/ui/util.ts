export const BASE = import.meta.env.BASE_URL;

export function sketchUrl(name: string): string {
  return `${BASE}uebungen/${name}.svg`;
}

/** "62,5" oder "62.5" → 62.5; leer → undefined */
export function parseNum(s: string): number | undefined {
  const t = s.trim().replace(',', '.');
  if (t === '') return undefined;
  const n = Number(t);
  return Number.isFinite(n) ? n : undefined;
}

export function numStr(n: number | undefined): string {
  if (n === undefined || n === null) return '';
  return String(n).replace('.', ',');
}

export function cls(...xs: (string | false | undefined | null)[]): string {
  return xs.filter(Boolean).join(' ');
}

export function fmtThousands(n: number): string {
  return n.toLocaleString('de-DE');
}
