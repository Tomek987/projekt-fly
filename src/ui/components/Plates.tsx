import { DEFAULT_PLATES, platesPerSide } from '../../domain/plates';
import { emptyKgOf, loadTypeOf } from '../../domain/planConfig';
import { fmt } from '../../domain/progression';
import type { Exercise, ExerciseSettings } from '../../domain/types';

const COLORS: Record<string, string> = { '25': '#d63a24', '20': '#151515', '15': '#555', '10': '#777', '5': '#9a9a9a', '2.5': '#bbb', '1.25': '#ccc' };

/** Grafik: Scheiben auf einer Seite der Stange */
export function PlateStack({ perSide }: { perSide: number[] }) {
  return (
    <span className="plate-stack" aria-hidden>
      <span className="bar-end" />
      {perSide.map((p, i) => {
        const h = 14 + Math.min(p, 25) * 1.3;
        return <span key={i} className="plate" style={{ height: h, background: COLORS[String(p)] ?? '#888' }} />;
      })}
    </span>
  );
}

/** Zeigt, welche Scheiben pro Seite für `kg` aufgelegt werden. */
export function PlateInfo({ ex, settings, kg, plates }: { ex: Exercise; settings?: ExerciseSettings; kg?: number; plates?: number[] }) {
  if (kg === undefined) return null;
  const lt = loadTypeOf(ex, settings);
  if (lt === 'kurzhantel') return <div className="plate-info">Kurzhanteln: <b>je {fmt(kg)} kg</b> pro Hand</div>;
  if (lt !== 'stange' && lt !== 'scheiben') return null;
  const empty = emptyKgOf(ex, settings);
  const r = platesPerSide(kg, empty, plates?.length ? plates : DEFAULT_PLATES);
  return (
    <div className="plate-info">
      <PlateStack perSide={r.perSide} />
      <span>
        {r.perSide.length ? <>Pro Seite: <b>{r.perSide.map(fmt).join(' + ')}</b></> : <b>Keine Scheiben</b>}
        <span className="muted"> · {lt === 'stange' ? 'Stange' : 'Leergewicht'} {fmt(empty)} kg</span>
        {r.missing !== 0 && <span className="red-text"> · ergibt {fmt(r.achieved)} kg</span>}
      </span>
    </div>
  );
}
