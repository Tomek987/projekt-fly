import type { ReactNode } from 'react';
import type { MuscleId, MuscleUse } from '../../content/muscles';

const BASE = '#ececec', MUSC = '#d2d2d2', GAP = '#ffffff';
export const MUSCLE_MAIN = '#e0412a';
export const MUSCLE_ASSIST = '#f4a08e';

type Col = (n: MuscleId) => string;
const pts = (p: [number, number][]) => p.map(([x, y]) => `${x},${y}`).join(' ');

function Poly({ p, fill }: { p: [number, number][]; fill: string }) {
  return <polygon points={pts(p)} fill={fill} stroke={GAP} strokeWidth={1.2} strokeLinejoin="round" />;
}
function Ell({ cx, cy, rx, ry, fill, rot = 0 }: { cx: number; cy: number; rx: number; ry: number; fill: string; rot?: number }) {
  return <ellipse cx={cx} cy={cy} rx={rx} ry={ry} fill={fill} stroke={GAP} strokeWidth={1.2} transform={rot ? `rotate(${rot} ${cx} ${cy})` : undefined} />;
}

function Silhouette() {
  const out: ReactNode[] = [
    <ellipse key="h" cx={50} cy={16} rx={9} ry={11} fill={BASE} />,
    <rect key="n" x={45} y={24} width={10} height={10} fill={BASE} />,
    <path key="t" d="M30,36 Q50,30 70,36 L72,58 L66,96 L34,96 L28,58 Z" fill={BASE} />,
  ];
  for (const sd of [1, -1]) {
    const X = (x: number) => (sd === 1 ? x : 100 - x);
    out.push(
      <path key={`a${sd}`} d={`M${X(30)},38 L${X(20)},70 L${X(16)},98 L${X(22)},99 L${X(28)},72 L${X(34)},54 Z`} fill={BASE} />,
      <ellipse key={`hd${sd}`} cx={X(18)} cy={103} rx={4} ry={6} fill={BASE} />,
      <path key={`l${sd}`} d={`M${X(34)},94 L${X(50)},96 L${X(48)},140 L${X(46)},178 L${X(38)},178 L${X(34)},140 Z`} fill={BASE} />,
      <ellipse key={`f${sd}`} cx={X(42)} cy={182} rx={6} ry={3.5} fill={BASE} />,
    );
  }
  return <>{out}</>;
}

function Front({ c }: { c: Col }) {
  const out: ReactNode[] = [];
  for (const sd of [1, -1]) {
    const X = (x: number) => (sd === 1 ? x : 100 - x);
    const P = (p: [number, number][]) => p.map(([x, y]) => [X(x), y] as [number, number]);
    out.push(
      <Poly key={`n${sd}`} p={P([[44, 30], [36, 36], [45, 35]])} fill={c('nacken')} />,
      <Ell key={`s${sd}`} cx={X(31)} cy={43} rx={6.5} ry={8} fill={c('schulter')} rot={-20 * sd} />,
      <Poly key={`b${sd}`} p={P([[49, 38], [38, 38], [35, 46], [38, 54], [49, 55]])} fill={c('brust')} />,
      <Ell key={`bi${sd}`} cx={X(26.5)} cy={60} rx={4.6} ry={9.5} fill={c('bizeps')} rot={18 * sd} />,
      <Ell key={`u${sd}`} cx={X(21)} cy={84} rx={4} ry={11} fill={c('unterarm')} rot={12 * sd} />,
      <Poly key={`o${sd}`} p={P([[42, 60], [36, 58], [35, 80], [38, 90], [42, 92]])} fill={c('seitlicher-bauch')} />,
      <Ell key={`q${sd}`} cx={X(41)} cy={120} rx={7.5} ry={21} fill={c('quadrizeps')} rot={4 * sd} />,
      <Ell key={`ad${sd}`} cx={X(47.5)} cy={112} rx={2.6} ry={12} fill={c('adduktoren')} />,
      <Ell key={`sc${sd}`} cx={X(41)} cy={160} rx={4.5} ry={15} fill={c('schienbein')} rot={-2 * sd} />,
    );
  }
  for (const y of [60, 70, 80]) for (const x of [43.2, 50.4])
    out.push(<rect key={`r${x}${y}`} x={x} y={y} width={6.4} height={9} rx={2} fill={c('bauch')} stroke={GAP} strokeWidth={1.2} />);
  out.push(<rect key="r9" x={44} y={90} width={12} height={5} rx={2} fill={c('bauch')} stroke={GAP} strokeWidth={1.2} />);
  return <><Silhouette />{out}</>;
}

function Back({ c }: { c: Col }) {
  const out: ReactNode[] = [<Poly key="tr" p={[[50, 28], [40, 36], [50, 62], [60, 36]]} fill={c('nacken')} />];
  for (const sd of [1, -1]) {
    const X = (x: number) => (sd === 1 ? x : 100 - x);
    const P = (p: [number, number][]) => p.map(([x, y]) => [X(x), y] as [number, number]);
    out.push(
      <Ell key={`hs${sd}`} cx={X(31)} cy={43} rx={6.5} ry={8} fill={c('hintere-schulter')} rot={-20 * sd} />,
      <Ell key={`t${sd}`} cx={X(26.5)} cy={60} rx={4.6} ry={9.5} fill={c('trizeps')} rot={18 * sd} />,
      <Ell key={`u${sd}`} cx={X(21)} cy={84} rx={4} ry={11} fill={c('unterarm')} rot={12 * sd} />,
      <Poly key={`l${sd}`} p={P([[38, 44], [34, 56], [38, 76], [47, 80], [49, 64], [42, 46]])} fill={c('ruecken')} />,
      <Poly key={`lr${sd}`} p={P([[49, 74], [45, 80], [45, 92], [49, 92]])} fill={c('unterer-ruecken')} />,
      <Ell key={`ab${sd}`} cx={X(38)} cy={96} rx={4.5} ry={6} fill={c('abduktoren')} rot={-20 * sd} />,
      <Ell key={`g${sd}`} cx={X(43)} cy={104} rx={7.5} ry={9} fill={c('po')} />,
      <Ell key={`h${sd}`} cx={X(41.5)} cy={130} rx={6.5} ry={16} fill={c('beinbeuger')} rot={3 * sd} />,
      <Ell key={`w${sd}`} cx={X(41)} cy={156} rx={5.5} ry={12} fill={c('wade')} rot={-3 * sd} />,
    );
  }
  return <><Silhouette />{out}</>;
}

/** Körper von vorne und hinten; Hauptmuskeln kräftig rot, mitarbeitende Muskeln hellrot. */
export function MuscleMap({ use, width = 240 }: { use: MuscleUse; width?: number }) {
  const main = new Set(use.main), assist = new Set(use.assist);
  const c: Col = (n) => (main.has(n) ? MUSCLE_MAIN : assist.has(n) ? MUSCLE_ASSIST : MUSC);
  return (
    <figure className="muscle-map">
      <svg viewBox="0 0 210 200" width={width} height={width * 0.95} role="img" aria-label="Muskel-Karte: vorne und hinten">
        <g><Front c={c} /></g>
        <g transform="translate(110,0)"><Back c={c} /></g>
        <text x={50} y={198} textAnchor="middle" fontSize={11} fill="#8a8a8a">vorne</text>
        <text x={160} y={198} textAnchor="middle" fontSize={11} fill="#8a8a8a">hinten</text>
      </svg>
      <figcaption>
        {use.main.length > 0 && <span><i style={{ background: MUSCLE_MAIN }} /> Hauptmuskel</span>}
        {use.assist.length > 0 && <span><i style={{ background: MUSCLE_ASSIST }} /> {use.stretch ? 'wird gedehnt / bewegt' : 'arbeitet mit'}</span>}
      </figcaption>
    </figure>
  );
}
