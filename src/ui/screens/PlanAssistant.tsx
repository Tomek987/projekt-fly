import { useState } from 'react';
import { EXERCISES } from '../../content/exercises';
import {
  buildPlan, FOCUS_LABEL, GOAL_LABEL, ISSUE_LABEL, LEVEL_LABEL, parseWish, PLACE_LABEL, weeklyCoverage,
  type Focus, type Goal, type Issue, type Level, type Place, type PlannerInput, type PlanResult,
} from '../../domain/planner';
import type { Unit } from '../../domain/types';
import { db, patchSettings } from '../../data/db';
import { Card, Sketch } from '../components/basics';
import { cls } from '../util';

const EXAMPLES = [
  'Abnehmen, runder Po und bessere Haltung, 75 Minuten im Studio',
  'Mehr Rücken und Po, nur 45 Minuten, mein Knie zwickt',
  'Zu Hause ohne Geräte, eine Stunde, bin Anfänger',
  'Stärker werden, Fokus Arme und Brust, 90 Minuten',
];

type Step = 'wish' | 'questions' | 'result';

function Chips<T extends string | number>({ options, label, value, multi, onChange, hint }: {
  options: T[]; label: (v: T) => string; value: T[]; multi?: boolean; onChange: (v: T[]) => void; hint?: string;
}) {
  return (
    <div className="q-chips">
      {options.map((o) => {
        const on = value.includes(o);
        return (
          <button key={String(o)} type="button" className={cls('fchip', on && 'on')}
            onClick={() => onChange(multi ? (on ? value.filter((x) => x !== o) : [...value, o]) : on ? [] : [o])}>
            {label(o)}
          </button>
        );
      })}
      {hint && <span className="muted small">{hint}</span>}
    </div>
  );
}

function Question({ title, recognized, missing, children }: { title: string; recognized?: boolean; missing?: boolean; children: React.ReactNode }) {
  return (
    <div className={cls('question', missing && 'missing')}>
      <div className="q-title">{title}{recognized && <span className="recog">✓ erkannt</span>}{missing && <span className="ask">bitte wählen</span>}</div>
      {children}
    </div>
  );
}

export function PlanAssistant({ onBack }: { onBack: () => void }) {
  const [step, setStep] = useState<Step>('wish');
  const [text, setText] = useState('');
  const [found, setFound] = useState<string[]>([]);
  const [rec, setRec] = useState<Partial<PlannerInput>>({});
  const [input, setInput] = useState<PlannerInput>({ focus: [], issues: [] });
  const [noIssues, setNoIssues] = useState(false);
  const [plan, setPlan] = useState<PlanResult | null>(null);
  const [saved, setSaved] = useState(false);
  const set = (p: Partial<PlannerInput>) => setInput((x) => ({ ...x, ...p }));

  function analyse() {
    const r = parseWish(text);
    setFound(r.found);
    setRec(r.input);
    setInput({ focus: r.input.focus ?? [], issues: r.input.issues ?? [], goal: r.input.goal, minutes: r.input.minutes, place: r.input.place, level: r.input.level });
    setNoIssues(false);
    setStep('questions');
  }

  function create() {
    setPlan(buildPlan({ ...input, minutes: input.minutes ?? 75, place: input.place ?? 'studio' }));
    setSaved(false);
    setStep('result');
    window.scrollTo(0, 0);
  }

  async function adopt() {
    if (!plan) return;
    if (!confirm('Deinen aktuellen Trainingsplan (A, B, C) durch diesen Vorschlag ersetzen? Deine bisherigen Einträge bleiben erhalten.')) return;
    for (const u of ['A', 'B', 'C'] as Unit[]) await db.plan.put({ unit: u, exercises: plan.units[u].items.map((i) => i.id) });
    for (const [id, o] of Object.entries(plan.setOverrides)) await patchSettings(id, o);
    setSaved(true);
  }

  return (
    <div className="page">
      <div className="back-row"><button type="button" className="chip" onClick={onBack}>‹ Zurück zum Menü</button></div>
      <h1 className="page-title">Plan-Assistent</h1>

      {step === 'wish' && (
        <>
          <Card>
            <p><b>Was für ein Training möchtest du?</b> Schreib einfach drauflos: Ziel, was trainiert werden soll, wie viel Zeit du hast, wo du trainierst und ob dir etwas wehtut.</p>
            <div className="wish-bar">
              <textarea rows={4} value={text} onChange={(e) => setText(e.target.value)} placeholder="z. B. Ich will abnehmen, einen runden Po und eine bessere Haltung. 75 Minuten, im Studio." />
            </div>
            <button type="button" className="btn-red wide" onClick={analyse}>{text.trim() ? 'Weiter' : 'Ohne Text – nur Fragen beantworten'}</button>
          </Card>
          <p className="section-hint">Beispiele zum Antippen:</p>
          <div className="examples">
            {EXAMPLES.map((e) => <button key={e} type="button" className="example-chip" onClick={() => setText(e)}>„{e}“</button>)}
          </div>
          <p className="muted small">Der Assistent arbeitet offline auf deinem Handy. Er erkennt Stichworte und fragt nach, was fehlt.</p>
        </>
      )}

      {step === 'questions' && (
        <>
          {found.length > 0 ? (
            <div className="hint">Verstanden: {found.join(' · ')}</div>
          ) : text.trim() ? (
            <div className="hint">Ich habe noch nichts Eindeutiges erkannt – beantworte bitte kurz die Fragen.</div>
          ) : null}
          <Card>
            <Question title="Was ist dein Hauptziel?" recognized={!!rec.goal} missing={!input.goal}>
              <Chips options={Object.keys(GOAL_LABEL) as Goal[]} label={(v) => GOAL_LABEL[v]} value={input.goal ? [input.goal] : []} onChange={(v) => set({ goal: v[0] })} />
            </Question>
            <Question title="Was soll besonders trainiert werden?" recognized={!!rec.focus?.length}>
              <Chips multi options={Object.keys(FOCUS_LABEL) as Focus[]} label={(v) => FOCUS_LABEL[v]} value={input.focus} onChange={(v) => set({ focus: v })} hint="Mehrere möglich – oder nichts für ausgewogen." />
            </Question>
            <Question title="Wie lange dauert ein Training?" recognized={!!rec.minutes} missing={!input.minutes}>
              <Chips options={[45, 60, 75, 90]} label={(v) => `${v} Min.`} value={input.minutes ? [input.minutes] : []} onChange={(v) => set({ minutes: v[0] })} />
              <span className="muted small">inkl. 10 Min. Aufwärmen und 15 Min. Stepper</span>
            </Question>
            <Question title="Wo trainierst du?" recognized={!!rec.place} missing={!input.place}>
              <Chips options={Object.keys(PLACE_LABEL) as Place[]} label={(v) => PLACE_LABEL[v]} value={input.place ? [input.place] : []} onChange={(v) => set({ place: v[0] })} />
            </Question>
            <Question title="Wie viel Erfahrung hast du?" recognized={!!rec.level} missing={!input.level}>
              <Chips options={Object.keys(LEVEL_LABEL) as Level[]} label={(v) => LEVEL_LABEL[v]} value={input.level ? [input.level] : []} onChange={(v) => set({ level: v[0] })} />
            </Question>
            <Question title="Hast du Beschwerden?" recognized={!!rec.issues?.length} missing={!input.issues.length && !noIssues}>
              <div className="q-chips">
                {(Object.keys(ISSUE_LABEL) as Issue[]).map((i) => {
                  const on = input.issues.includes(i);
                  return <button key={i} type="button" className={cls('fchip', on && 'on')} onClick={() => { setNoIssues(false); set({ issues: on ? input.issues.filter((x) => x !== i) : [...input.issues, i] }); }}>{ISSUE_LABEL[i]}</button>;
                })}
                <button type="button" className={cls('fchip', noIssues && 'on')} onClick={() => { setNoIssues(!noIssues); set({ issues: [] }); }}>Keine</button>
              </div>
            </Question>
          </Card>
          <div className="btn-row">
            <button type="button" className="btn-outline" onClick={() => setStep('wish')}>Zurück</button>
            <button type="button" className="btn-red" onClick={create}>Plan erstellen</button>
          </div>
          <p className="muted small">Was offen bleibt, wird sinnvoll angenommen: 75 Min., Fitnessstudio, ausgewogen.</p>
        </>
      )}

      {step === 'result' && plan && (
        <>
          <Card title="Dein Vorschlag">
            <p className="small">{plan.perUnit} Übungen pro Training · ca. {plan.strengthMin} Min. Krafttraining + 10 Min. Aufwärmen + 15 Min. Stepper</p>
            <div className="coverage">
              {weeklyCoverage(plan).map((c) => <span key={c.label}><b>{c.label}</b> {c.times}×</span>)}
            </div>
            <p className="muted small">pro Woche (Anzahl Übungen)</p>
            {plan.notes.map((n) => <p key={n} className="hint">{n}</p>)}
          </Card>
          {(['A', 'B', 'C'] as Unit[]).map((u) => (
            <Card key={u} title={<><span className="unit-letter small-letter">{u}</span> {plan.units[u].title}</>}>
              {plan.units[u].items.map((it, k) => {
                const e = EXERCISES[it.id];
                const o = plan.setOverrides[it.id];
                return (
                  <div key={it.id} className="res-item">
                    <span className="plan-no">{k + 1}</span>
                    <Sketch name={e.sketch} size={52} />
                    <div className="res-text">
                      <b>{e.name}</b>
                      <span className="gym">{e.gymName} · {o ? `${o.sets} × ${o.repMin}–${o.repMax}` : `${e.sets} × ${e.repMin}–${e.repMax}${e.repUnit ? ' ' + e.repUnit : ''}`}</span>
                      <span className="res-why">{it.why}</span>
                    </div>
                  </div>
                );
              })}
            </Card>
          ))}
          {saved ? (
            <div className="hint"><b>Übernommen!</b> Dein neuer Plan steht ab sofort auf den Tagesseiten und unter „Übungen → Mein Trainingsplan“. Einzelne Übungen kannst du dort jederzeit tauschen.</div>
          ) : (
            <button type="button" className="btn-red wide" onClick={adopt}>Plan übernehmen</button>
          )}
          <div className="btn-row">
            <button type="button" className="btn-outline" onClick={() => setStep('questions')}>Fragen ändern</button>
            <button type="button" className="btn-outline" onClick={() => { setText(''); setStep('wish'); }}>Neu beginnen</button>
          </div>
        </>
      )}
    </div>
  );
}
