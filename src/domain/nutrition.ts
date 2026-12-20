export interface BodyInput {
  sex: 'm' | 'w';
  age: number;
  heightCm: number;
  weightKg: number;
  goalWeightKg: number;
}

/** Grundumsatz nach Mifflin-St Jeor */
export function bmr(b: BodyInput): number {
  return 10 * b.weightKg + 6.25 * b.heightCm - 5 * b.age + (b.sex === 'm' ? 5 : -161);
}

export interface NutritionGoals {
  kcal: number;
  protein: number;
  fat: number;
  carbs: number;
}

/**
 * Tagesziele: Grundumsatz × Aktivität (Standard 1,45) − 450 kcal, gerundet auf 50.
 * Eiweiß 1,8 g pro kg Zielgewicht, Fett ca. 28 % der Kalorien, Rest Kohlenhydrate.
 */
export function nutritionGoals(b: BodyInput, activity = 1.45, deficit = 450): NutritionGoals {
  const kcal = Math.round((bmr(b) * activity - deficit) / 50) * 50;
  const protein = Math.round(1.8 * b.goalWeightKg);
  const fat = Math.round((kcal * 0.28) / 9);
  const carbs = Math.max(0, Math.round((kcal - protein * 4 - fat * 9) / 4 / 5) * 5);
  return { kcal, protein, fat, carbs };
}

/**
 * Kalorien-Anpassung auf Basis der Wochenschnitte (Index 0 = Woche 1).
 * Die Abnahme in Woche 1 (meist Wasser) wird nicht gewertet; frühestens nach Woche 3.
 *  - Abnahme < 0,25 kg/Woche zwei Wochen in Folge → −150 kcal
 *  - Abnahme > 0,7 kg/Woche → +150 kcal
 */
export function calorieAdvice(weeklyAvg: (number | undefined)[]): { delta: number; reason: string } | undefined {
  const n = weeklyAvg.length;
  if (n < 3) return undefined;
  const loss = (i: number) => {
    const a = weeklyAvg[i - 1];
    const b = weeklyAvg[i];
    return a === undefined || b === undefined ? undefined : a - b;
  };
  const last = loss(n - 1);
  const prev = loss(n - 2);
  if (last !== undefined && last > 0.7) return { delta: 150, reason: 'Du nimmst schneller als 0,7 kg pro Woche ab.' };
  if (last !== undefined && prev !== undefined && n - 2 >= 1 && last < 0.25 && prev < 0.25) {
    return { delta: -150, reason: 'Zwei Wochen in Folge weniger als 0,25 kg pro Woche.' };
  }
  return undefined;
}

export function average(xs: (number | undefined)[]): number | undefined {
  const v = xs.filter((x): x is number => typeof x === 'number' && !Number.isNaN(x));
  if (v.length === 0) return undefined;
  return v.reduce((a, b) => a + b, 0) / v.length;
}
