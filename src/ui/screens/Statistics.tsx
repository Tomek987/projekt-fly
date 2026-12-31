import { useMemo, useState } from 'react';
import { EXERCISES } from '../../content/exercises';
import { diffDays, formatDE, minToTime, timeToMin, type ISODate } from '../../domain/dates';
import { fmt } from '../../domain/progression';
import {
  dailySeries, forecast, fullWeekStreak, midWeek, planLine, planValueAt, rangeStart, stepsPerWeek, strengthSeries,
  trainingsPerWeek, trendPerWeek, wakeSeries, weeklyAverages,
} from '../../domain/stats';
import type { Check, DayLog, ExerciseLog, MeasureKey, Profile } from '../../domain/types';
import { bmi, BODY_KEYS, MEASURE, measureSeries, waistToHeight } from '../../domain/checkins';
import { ChartCard, ColumnChart, Legend, LineChart, StatTile } from '../components/Charts';
import { cls, fmtThousands } from '../util';

type Range = '4w' | '3m' | 'all';
const RANGE_LABEL: Record<Range, string> = { '4w': '4 Wochen', '3m': '3 Monate', all: 'Alles' };

const kg = (v: number) => `${fmt(Math.round(v * 10) / 10)}`;
const signed = (v: number) => `${v > 0 ? '+' : v < 0 ? '−' : '±'}${fmt(Math.abs(Math.round(v * 10) / 10))}`;

export function Statistics({ profile, days, logs, checks, today, onBack }: { profile: Profile; days: Map<string, DayLog>; logs: ExerciseLog[]; checks: Map<string, Check>; today: ISODate; onBack: () => void }) {
  const [range, setRange] = useState<Range>('3m');
  const dayList = useMemo(() => [...days.values()], [days]);
  const from = rangeStart(range, today, profile);
  const to = today;

  // ── Gewicht ──
  const allWeights = dailySeries(dayList, (d) => d.weight);
  const weights = allWeights.filter((p) => p.date >= from && p.date <= to);
  const weeksAll = weeklyAverages(allWeights);
  const weeks = weeksAll.filter((w) => midWeek(w.monday) >= from || w.monday >= from);
  const current = weeksAll[weeksAll.length - 1];
  const prev = weeksAll[weeksAll.length - 2];
  const trend = trendPerWeek(weeksAll);
  const planRate = (profile.goalWeight - profile.startWeight) / (diffDays(profile.goalDate, profile.week1) / 7);
  const fc = current ? forecast(current.avg, trend, profile.goalWeight, midWeek(current.monday)) : undefined;
  const planNow = planValueAt(profile, today);

  // ── Körper (Messungen) ──
  const checkList = useMemo(() => [...checks.values()], [checks]);
  const [mKey, setMKey] = useState<MeasureKey>('belly');
  const mSeries = measureSeries(checkList, mKey);
  const bodyFrom = rangeStart('all', today, profile);
  const lastWaist = measureSeries(checkList, 'waist').pop();
  const firstWaist = measureSeries(checkList, 'waist')[0];
  const [fKey, setFKey] = useState<MeasureKey>('pushups');
  const fit = (['start', 'mid', 'end'] as const).map((id) => ({ id, c: checks.get(id) }));

  // ── Training ──
  const tw = trainingsPerWeek(profile, logs, today);
  const twShown = tw.filter((w) => w.monday >= addWeekBack(from));
  const streak = fullWeekStreak(tw, today);
  const totalTrainings = tw.reduce((a, w) => a + w.count, 0);
  const thisWeek = tw[tw.length - 1];

  // ── Kraft ──
  const exWithData = useMemo(() => {
    const counts = new Map<string, number>();
    for (const l of logs) if (l.sets.some((s) => s.reps !== undefined) && EXERCISES[l.exerciseId]?.mode !== 'bodyweight') counts.set(l.exerciseId, (counts.get(l.exerciseId) ?? 0) + 1);
    return [...counts.entries()].sort((a, b) => b[1] - a[1]).map(([id]) => id);
  }, [logs]);
  const [exId, setExId] = useState<string | undefined>();
  const ex = EXERCISES[exId ?? exWithData[0] ?? 'hipthrust'];
  const sessionsAll = strengthSeries(ex, logs).filter((s) => s.kg !== undefined);
  const sessions = sessionsAll.filter((s) => s.date >= from);

  // ── Schritte, Schlaf, Aufstehen ──
  const steps = stepsPerWeek(profile, dayList).filter((w) => w.monday >= addWeekBack(from));
  const sleep = dailySeries(dayList, (d) => d.sleepH, from, to);
  const wake = wakeSeries(dayList, from).filter((p) => p.date <= to);
  const sleepTarget = Math.round(((timeToMin(profile.wakeTraining) + 24 * 60 - timeToMin(profile.bedTime) - 15) / 60) * 4) / 4;

  return (
    <div className="page">
      <div className="back-row"><button type="button" className="chip" onClick={onBack}>‹ Zurück zum Menü</button></div>
      <h1 className="page-title">Statistik</h1>

      <div className="range-row" role="tablist" aria-label="Zeitraum">
        {(Object.keys(RANGE_LABEL) as Range[]).map((r) => (
          <button key={r} type="button" role="tab" aria-selected={range === r} className={cls('fchip', range === r && 'on')} onClick={() => setRange(r)}>{RANGE_LABEL[r]}</button>
        ))}
      </div>

      {/* ───── Gewicht ───── */}
      <h2 className="section-title">Gewicht</h2>
      <div className="stat-grid">
        <StatTile label="Aktuell (Wochenschnitt)" value={current ? `${kg(current.avg)} kg` : '–'}
          sub={current && prev ? `${signed(current.avg - prev.avg)} kg zur Vorwoche` : undefined} tone={current && prev ? (current.avg <= prev.avg ? 'good' : 'bad') : undefined} />
        <StatTile label="Seit Start" value={current ? `${signed(current.avg - profile.startWeight)} kg` : '–'} sub={`Start ${kg(profile.startWeight)} kg`} />
        <StatTile label="Noch bis Ziel" value={current ? `${kg(Math.max(0, current.avg - profile.goalWeight))} kg` : '–'} sub={`Ziel ${kg(profile.goalWeight)} kg am ${formatDE(profile.goalDate, false)}`} />
        <StatTile label="Tempo (letzte 4 Wochen)" value={trend !== undefined ? `${signed(trend)} kg/Wo.` : '–'} sub={`Plan ${signed(planRate)} kg/Wo.`}
          tone={trend !== undefined ? (trend <= planRate * 0.8 ? 'good' : trend > 0 ? 'bad' : undefined) : undefined} />
      </div>
      {current && (
        <p className={cls('forecast', fc && fc <= profile.goalDate ? 'good' : 'bad')}>
          {fc
            ? fc <= today ? '🎉 Ziel erreicht!' : `Beim aktuellen Tempo erreichst du ${kg(profile.goalWeight)} kg etwa am ${formatDE(fc)}${fc <= profile.goalDate ? ' – vor deinem Zieldatum.' : ' – etwas später als geplant.'}`
            : trend === undefined ? 'Prognose ab der 2. Woche mit Gewichtswerten.' : 'Im Moment geht das Gewicht nicht nach unten. Ein Blick auf Kalorien und Schritte hilft.'}
          {current && ` Laut Plan wärst du heute bei ${kg(planNow)} kg.`}
        </p>
      )}
      <ChartCard
        title="Gewichtsverlauf"
        sub="Antippen für Werte. Der Wochenschnitt zählt – Tageswerte schwanken durch Wasser."
        empty={weights.length < 2 ? 'Noch zu wenig Werte. Trag morgens auf der Tagesseite dein Gewicht ein – ab 2 Werten erscheint hier der Verlauf.' : undefined}
        table={{ head: ['Woche ab', 'Schnitt', 'Werte', 'Plan'], rows: [...weeks].reverse().map((w) => [formatDE(w.monday, false), `${kg(w.avg)} kg`, w.n, `${kg(planValueAt(profile, midWeek(w.monday)))} kg`]) }}
      >
        <Legend items={[{ kind: 'dots', tone: 'context', label: 'Tageswert' }, { kind: 'line', tone: 'accent', label: 'Wochenschnitt' }, { kind: 'ref', label: `Plan bis ${kg(profile.goalWeight)} kg` }]} />
        <LineChart
          ariaLabel="Gewichtsverlauf mit Tageswerten, Wochenschnitt und Plan-Linie"
          from={from} to={to} yFmt={kg} unit=" kg"
          series={[
            { id: 'tag', label: 'Tageswert', kind: 'dots', tone: 'context', points: weights, fmt: (p) => `${kg(p.y)} kg` },
            { id: 'woche', label: 'Wochenschnitt', kind: 'line', tone: 'accent', points: weeks.map((w) => ({ date: midWeek(w.monday) > to ? to : midWeek(w.monday), y: w.avg })), fmt: (p) => `${kg(p.y)} kg` },
          ]}
          refs={[{ label: 'Plan', points: planLine(profile) }]}
        />
      </ChartCard>

      {/* ───── Körper ───── */}
      <h2 className="section-title">Körper</h2>
      <div className="stat-grid">
        <StatTile label="BMI" value={current ? kg(bmi(current.avg, profile.heightCm)) : kg(bmi(profile.startWeight, profile.heightCm))} sub={`Start ${kg(bmi(profile.startWeight, profile.heightCm))}`} />
        <StatTile label="Taille ÷ Größe" value={lastWaist ? waistToHeight(lastWaist.y, profile.heightCm).toFixed(2).replace('.', ',') : '–'}
          sub={firstWaist && lastWaist && firstWaist !== lastWaist ? `Start ${waistToHeight(firstWaist.y, profile.heightCm).toFixed(2).replace('.', ',')} · gesund < 0,5` : 'gesund: unter 0,5'}
          tone={lastWaist ? (waistToHeight(lastWaist.y, profile.heightCm) < 0.5 ? 'good' : undefined) : undefined} />
      </div>
      <ChartCard
        title="Körpermaße"
        sub={mSeries.length >= 2 ? `${MEASURE[mKey].label}: ${kg(mSeries[0].y)} → ${kg(mSeries[mSeries.length - 1].y)} cm (${signed(mSeries[mSeries.length - 1].y - mSeries[0].y)} cm) · ganzer Zeitraum` : 'Aus deinen Messungen (Start, alle 2 bzw. 4 Wochen, Halbzeit, Ende)'}
        empty={checkList.length === 0 ? 'Noch keine Messung. Die Start-Messung findest du im Profil unter „Vorher / Nachher“ – oder auf der Tagesseite, wenn sie dran ist.' : undefined}
        table={{ head: ['Datum', MEASURE[mKey].label], rows: [...mSeries].reverse().map((p) => [formatDE(p.date, false), `${kg(p.y)} cm`]) }}
      >
        <div className="ex-pick">
          {BODY_KEYS.map((k) => <button key={k} type="button" className={cls('fchip', 'light', k === mKey && 'on')} onClick={() => setMKey(k)}>{MEASURE[k].label}</button>)}
        </div>
        {mSeries.length >= 2 ? (
          <LineChart ariaLabel={`Verlauf ${MEASURE[mKey].label}`} from={bodyFrom} to={mSeries[mSeries.length - 1].date > today ? mSeries[mSeries.length - 1].date : today} yFmt={kg} unit=" cm"
            series={[{ id: mKey, label: MEASURE[mKey].label, kind: 'line', tone: 'accent', points: mSeries, fmt: (p) => `${kg(p.y)} cm`, endFmt: (p) => `${kg(p.y)} cm` }]} />
        ) : <p className="empty">{mSeries.length === 1 ? `Start: ${kg(mSeries[0].y)} cm. Ab der 2. Messung siehst du hier den Verlauf.` : 'Für dieses Maß gibt es noch keinen Wert.'}</p>}
      </ChartCard>

      <ChartCard
        title="Fitness-Test"
        sub="Start, Halbzeit und Ende im Vergleich"
        empty={fit.every((f) => f.c?.[fKey] === undefined) && fit.every((f) => !f.c) ? 'Der Fitness-Test gehört zur Start-, Halbzeit- und End-Messung.' : undefined}
        table={{ head: ['Test', 'Start', 'Halbzeit', 'Ende'], rows: (['pushups', 'plank', 'wallsit', 'reach', 'pulse'] as MeasureKey[]).map((k) => [`${MEASURE[k].label} (${MEASURE[k].unit})`, ...fit.map((f) => (f.c?.[k] !== undefined ? fmt(f.c[k]) : '–'))]) }}
      >
        <div className="ex-pick">
          {(['pushups', 'plank', 'wallsit', 'reach', 'pulse'] as MeasureKey[]).map((k) => <button key={k} type="button" className={cls('fchip', 'light', k === fKey && 'on')} onClick={() => setFKey(k)}>{MEASURE[k].label}</button>)}
        </div>
        <ColumnChart
          ariaLabel={`Fitness-Test ${MEASURE[fKey].label}`} yFmt={(v) => String(Math.round(v))}
          bars={fit.map((f) => ({ key: f.id, label: f.id === 'start' ? 'Start' : f.id === 'mid' ? 'Halbzeit' : 'Ende', value: (f.c?.[fKey] as number | undefined) ?? 0, tip: [f.id === 'start' ? 'Start' : f.id === 'mid' ? 'Halbzeit' : 'Ende', f.c?.[fKey] !== undefined ? `${fmt(f.c[fKey])} ${MEASURE[fKey].unit}` : 'noch nicht gemessen'] }))}
        />
        <p className="muted small">{MEASURE[fKey].better === 'down' ? 'Hier ist weniger besser.' : 'Hier ist mehr besser.'}</p>
      </ChartCard>

      {/* ───── Training ───── */}
      <h2 className="section-title">Training</h2>
      <div className="stat-grid">
        <StatTile label="Diese Woche" value={thisWeek ? `${thisWeek.count} / 3` : '–'} sub={thisWeek ? (thisWeek.count >= 3 ? 'alle geschafft ✓' : `noch ${3 - thisWeek.count}`) : 'ab Woche 1'} tone={thisWeek && thisWeek.count >= 3 ? 'good' : undefined} />
        <StatTile label="Serie" value={`${streak} ${streak === 1 ? 'Woche' : 'Wochen'}`} sub="in Folge alle Trainings" />
        <StatTile label="Trainings gesamt" value={String(totalTrainings)} sub={tw.length ? `in ${tw.length} ${tw.length === 1 ? 'Woche' : 'Wochen'}` : undefined} />
      </div>
      <ChartCard
        title="Trainings pro Woche"
        empty={twShown.length === 0 ? 'Ab Woche 1 siehst du hier, wie viele Trainings du pro Woche geschafft hast.' : undefined}
        table={{ head: ['Woche', 'ab', 'Trainings'], rows: [...twShown].reverse().map((w) => [w.week, formatDE(w.monday, false), `${w.count} / ${w.goal}`]) }}
      >
        <ColumnChart
          ariaLabel="Trainings pro Woche mit Ziel 3"
          yFmt={(v) => String(Math.round(v))} refLabel="Ziel"
          bars={twShown.map((w) => ({ key: w.monday, label: `W${w.week}`, value: w.count, ref: w.goal, muted: diffDays(today, w.monday) < 6, tip: [`Woche ${w.week} · ab ${formatDE(w.monday, false)}`, `${w.count} Trainings${diffDays(today, w.monday) < 6 ? ' (läuft noch)' : ''}`] }))}
        />
      </ChartCard>

      <ChartCard
        title="Kraft pro Übung"
        sub={sessionsAll.length >= 2 ? `${ex.name}: ${fmt(sessionsAll[0].kg)} → ${fmt(sessionsAll[sessionsAll.length - 1].kg)} kg${ex.mode === 'assisted' ? ' Unterstützung (weniger = stärker)' : ''}` : 'Arbeitsgewicht je Training'}
        empty={exWithData.length === 0 ? 'Sobald du Sätze mit Gewicht einträgst, siehst du hier deinen Kraftzuwachs.' : undefined}
        table={{ head: ['Datum', 'Gewicht', 'Sätze', 'Volumen'], rows: [...sessions].reverse().map((s) => [formatDE(s.date, false), `${fmt(s.kg)} kg`, s.sets, `${fmtThousands(s.volume)} kg`]) }}
      >
        <div className="ex-pick">
          {exWithData.map((id) => <button key={id} type="button" className={cls('fchip', 'light', id === ex.id && 'on')} onClick={() => setExId(id)}>{EXERCISES[id].name}</button>)}
        </div>
        {sessions.length >= 1 ? (
          <LineChart
            ariaLabel={`Arbeitsgewicht ${ex.name}`}
            from={from} to={to} yFmt={kg}
            series={[{ id: 'kg', label: 'Arbeitsgewicht', kind: 'line', tone: 'accent', points: sessions.map((s) => ({ date: s.date, y: s.kg! })), endFmt: (p) => `${fmt(p.y)} kg`, fmt: (p) => {
              const s = sessions.find((x) => x.date === p.date)!;
              return `${fmt(p.y)} kg · ${s.sets}`;
            } }]}
          />
        ) : <p className="empty">Im gewählten Zeitraum noch kein Training mit dieser Übung.</p>}
      </ChartCard>

      {/* ───── Alltag ───── */}
      <h2 className="section-title">Alltag</h2>
      <ChartCard
        title="Schritte pro Tag (Wochenschnitt)"
        empty={steps.length === 0 ? 'Trag täglich deine Schritte ein – hier siehst du dann den Wochenschnitt und dein Schrittziel.' : undefined}
        table={{ head: ['Woche ab', 'Schnitt', 'Ziel'], rows: [...steps].reverse().map((w) => [formatDE(w.monday, false), fmtThousands(w.avg), fmtThousands(w.goal)]) }}
      >
        <ColumnChart
          ariaLabel="Schritte pro Tag im Wochenschnitt mit Schrittziel"
          yFmt={(v) => (v >= 1000 ? `${Math.round(v / 1000)}k` : String(Math.round(v)))} refLabel="Ziel"
          bars={steps.map((w) => ({ key: w.monday, label: formatDE(w.monday, false), value: w.avg, ref: w.goal, tip: [`Woche ab ${formatDE(w.monday, false)}`, `Ø ${fmtThousands(w.avg)} Schritte`] }))}
        />
      </ChartCard>

      <ChartCard
        title="Schlaf"
        sub={`Dein Ziel: ca. ${fmt(sleepTarget)} h (Licht aus ${minToTime(timeToMin(profile.bedTime) + 15)}, Aufstehen ${profile.wakeTraining})`}
        empty={sleep.length < 2 ? 'Trag täglich deine Schlafstunden ein – ab 2 Werten erscheint der Verlauf.' : undefined}
        table={{ head: ['Datum', 'Schlaf'], rows: [...sleep].reverse().map((p) => [formatDE(p.date, false), `${fmt(p.y)} h`]) }}
      >
        <LineChart ariaLabel="Schlafstunden pro Nacht" from={from} to={to} yFmt={(v) => `${fmt(Math.round(v * 10) / 10)} h`}
          series={[{ id: 's', label: 'Schlaf', kind: 'line', tone: 'accent', points: sleep }]}
          refs={[{ label: 'Ziel', points: [{ date: from, y: sleepTarget }, { date: to, y: sleepTarget }] }]} />
      </ChartCard>

      <ChartCard
        title="Aufstehzeit"
        sub={`Ziel: ${profile.wakeTraining} an Trainingstagen, spätestens ${profile.wakeOther} an anderen Tagen`}
        empty={wake.length < 2 ? 'Trag täglich ein, wann du aufgestanden bist – ab 2 Werten erscheint der Verlauf.' : undefined}
        table={{ head: ['Datum', 'Aufgestanden'], rows: [...wake].reverse().map((p) => [formatDE(p.date, false), minToTime(p.y)]) }}
      >
        <LineChart ariaLabel="Aufstehzeit pro Tag" from={from} to={to} yFmt={(v) => minToTime(Math.round(v))}
          series={[{ id: 'w', label: 'Aufgestanden', kind: 'line', tone: 'accent', points: wake }]}
          refs={[{ label: `Ziel Training ${profile.wakeTraining}`, points: [{ date: from, y: timeToMin(profile.wakeTraining) }, { date: to, y: timeToMin(profile.wakeTraining) }] }]} />
      </ChartCard>

    </div>
  );
}

function addWeekBack(d: ISODate): ISODate {
  const [Y, M, D] = d.split('-').map(Number);
  return new Date(Date.UTC(Y, M - 1, D - 6)).toISOString().slice(0, 10);
}
