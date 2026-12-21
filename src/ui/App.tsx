import { useLiveQuery } from 'dexie-react-hooks';
import { useEffect, useMemo, useState } from 'react';
import { todayISO, type ISODate } from '../domain/dates';
import type { DayLog } from '../domain/types';
import { db } from '../data/db';
import { ThemedLogo } from './components/basics';
import { TimerProvider } from './components/Timer';
import { BookView } from './screens/BookView';
import { DayPage } from './screens/DayPage';
import { Help } from './screens/Help';
import { More } from './screens/More';
import { Onboarding } from './screens/Onboarding';
import { cls } from './util';
import { HomeScreenHint } from './components/HomeScreenHint';

type Tab = 'heute' | 'buch' | 'hilfe' | 'mehr';

export function App() {
  const profile = useLiveQuery(() => db.profile.get('me').then((p) => p ?? null), []);
  const dayRows = useLiveQuery(() => db.days.toArray(), []);
  const logs = useLiveQuery(() => db.logs.toArray(), []);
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

  if (profile === undefined || dayRows === undefined || logs === undefined) {
    return <div className="splash"><ThemedLogo height={64} /></div>;
  }
  if (profile === null || editing) {
    return <Onboarding existing={profile ?? undefined} onDone={() => setEditing(false)} />;
  }

  return (
    <TimerProvider>
      <main className="main">
        <div className="hint-wrap"><HomeScreenHint compact /></div>
        {tab === 'heute' && <DayPage profile={profile} date={date} setDate={setDate} days={days} logs={logs} today={today} />}
        {tab === 'buch' && <BookView profile={profile} days={days} logs={logs} today={today} onOpen={(d) => { setDate(d); setTab('heute'); }} />}
        {tab === 'hilfe' && <Help />}
        {tab === 'mehr' && <More profile={profile} onEdit={() => setEditing(true)} />}
      </main>
      <nav className="tabbar">
        {([['heute', 'Heute', '◉'], ['buch', 'Buch', '▦'], ['hilfe', 'Legende', '?'], ['mehr', 'Mehr', '≡']] as [Tab, string, string][]).map(([k, l, i]) => (
          <button key={k} type="button" className={cls('tab', tab === k && 'on')} onClick={() => { if (k === 'heute' && tab === 'heute') setDate(today); setTab(k); }}>
            <span className="tab-icon">{i}</span>
            <span>{l}</span>
          </button>
        ))}
      </nav>
    </TimerProvider>
  );
}
