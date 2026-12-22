/** Worauf sich der Provisionssatz bezieht. */
export type Basis = 'netto' | 'monatsbeitrag' | 'bewertungssumme';

export const STATUS = ['beantragt', 'policiert', 'ausgezahlt', 'storniert'] as const;
export type Status = (typeof STATUS)[number];

export interface Sparte {
  id: string;
  name: string;
  basis: Basis;
  /** netto: Prozent · monatsbeitrag: Anzahl Monatsbeiträge · bewertungssumme: Promille */
  satz: number;
  sort: number;
}

export interface Eintrag {
  id?: number;
  /** JJJJ-MM-TT */
  datum: string;
  sparteId: string;
  /** Betrag in Cent: Jahresbeitrag netto, Monatsbeitrag oder Bewertungssumme */
  betrag: number;
  /** Satz und Basis zum Zeitpunkt des Eintrags. Spätere Änderungen wirken nicht rückwirkend. */
  satz: number;
  basis: Basis;
  /** Provision in Cent */
  provision: number;
  status: Status;
  /** Vertrag war schon da: zählt zum Bestand, aber nicht zu Umsatz und Provision. */
  altbestand: boolean;
  gesellschaft: string;
  kuerzel: string;
  notiz: string;
}
