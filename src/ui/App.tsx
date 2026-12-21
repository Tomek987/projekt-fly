import { useLiveQuery } from 'dexie-react-hooks';
import { useEffect, useMemo, useState } from 'react';
import { todayISO, type ISODate } from '../domain/dates';
import type { DayLog, ExerciseSettings } from '../domain/types';
import { Catalog } from './screens/Catalog';
import { db } from '../data/db';
import { ThemedLogo } from './components/basics';
import { TimerProvider } from './components/Timer';
import { BookView } from './screens/BookView';
import { DayPage } from './screens/DayPage';
import { More } from './screens/More';
import { Onboarding } from './screens/Onboarding';
import { cls } from './util';
import { HomeScreenHint } from './components/HomeScreenHint';

type Tab = 'heute' | 'buch' | 'uebungen' | 'mehr';

export function App() {
  const profile = useLiveQuery(() => db.profile.get('me').then((p) => p ?? null), []);
  const dayRows = useLiveQuery(() => db.days.toArray(), []);
  const logs = useLiveQuery(() => db.logs.toArray(), []);
  const overrides = useLiveQuery(() => db.plan.toArray(), []);
  const settingRows = useLiveQuery(() => db.exSettings.toArray(), []);
  const [today, setToday] = useState(todayISO());
  const [date, setDate] = useState<ISODate>(todayISO());
  const [tab, setTab] = useState<Tab>('heute');
  const [editing, setEditing] = useState(false);

  // Datum aktualisieren, wenn die App über Mitternacht offen bleibt oder wieder geöffnet wird
  useEffect(() => {
    const check = () => {
      const t = todayISO();
      setToday((old) => {
        if (old !== t) setDate(t);
        return t;
      });
    };
    const id = window.setInterval(check, 60_000);
    document.addEventListener('visibilitychange', check);
    return () => {
      window.clearInterval(id);
      document.removeEventListener('visibilitychange', check);
    };
  }, []);

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [tab, date]);

  const days = useMemo(() => new Map<string, DayLog>((dayRows ?? []).map((d) => [d.date, d])), [dayRows]);
  const settings = useMemo(() => new Map<string, ExerciseSettings>((settingRows ?? []).map((x) => [x.exerciseId, x])), [settingRows]);

  if (profile === undefined || dayRows === undefined || logs === undefined || overrides === undefined || settingRows === undefined) {
    return <div className="splash"><ThemedLogo height={64} /></div>;
  }
  if (profile === null || editing) {
    return <Onboarding existing={profile ?? undefined} onDone={() => setEditing(false)} />;
  }

  return (
    <TimerProvider>
      <main className="main">
        <div className="hint-wrap"><HomeScreenHint compact /></div>
        {tab === 'heute' && <DayPage profile={profile} date={date} setDate={setDate} days={days} logs={logs} today={today} overrides={overrides} settings={settings} />}
        {tab === 'buch' && <BookView profile={profile} days={days} logs={logs} today={today} onOpen={(d) => { setDate(d); setTab('heute'); }} />}
        {tab === 'uebungen' && <Catalog overrides={overrides} settings={settings} />}
        {tab === 'mehr' && <More profile={profile} onEdit={() => setEditing(true)} days={days} logs={logs} />}
      </main>
      <nav className="tabbar">
        {([['heute', 'Heute', '◉'], ['buch', 'Buch', '▦'], ['uebungen', 'Übungen', '⚲'], ['mehr', 'Mehr', '≡']] as [Tab, string, string][]).map(([k, l, i]) => (
          <button key={k} type="button" className={cls('tab', tab === k && 'on')} onClick={() => { if (k === 'heute' && tab === 'heute') setDate(today); setTab(k); }}>
            <span className="tab-icon">{i}</span>
            <span>{l}</span>
          </button>
        ))}
      </nav>
    </TimerProvider>
  );
}
