import { describe, expect, it } from 'vitest';
import { parseHealthText, sleepHours, toNumber } from './healthImport';

describe('Health-Import', () => {
  it('liest den Kurzbefehl-Text mit Einheiten', () => {
    expect(parseHealthText('FLY\nGewicht: 97,4 kg\nSchritte: 8.123\nSchlaf: 7 Std. 20 Min.\nKalorien: 1.850 kcal\nEiweiß: 142 g')).toEqual({
      weight: 97.4, steps: 8123, sleepH: 7.3, kcal: 1850, proteinG: 142,
    });
  });
  it('summiert mehrere Werte (auch in Folgezeilen)', () => {
    expect(parseHealthText('Schritte: 3000\n2500\nKalorien: 600 kcal\n700 kcal\nSchlaf: 2:10:00\n3:05:00\n1:45:00')).toEqual({ steps: 5500, kcal: 1300, sleepH: 7 });
  });
  it('fehlende Werte bleiben leer, Englisch geht auch', () => {
    expect(parseHealthText('Weight: 98.2 kg\nSteps:\nSleep: 26100\nProtein: ')).toEqual({ weight: 98.2, sleepH: 7.3 });
  });
  it('Zahlenformate', () => {
    expect(toNumber('12.345')).toBe(12345);
    expect(toNumber('97,4')).toBe(97.4);
    expect(toNumber('1.234,5')).toBe(1234.5);
    expect(toNumber('1,234.5')).toBe(1234.5);
    expect(sleepHours('7,5')).toBe(7.5);
    expect(sleepHours('450 Min.')).toBe(7.5);
  });
  it('Unsinn ergibt nichts', () => {
    expect(parseHealthText('Hallo Welt 123')).toEqual({});
    expect(parseHealthText('Gewicht: 5 kg')).toEqual({});
  });
});
