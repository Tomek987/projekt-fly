import { useLiveQuery } from 'dexie-react-hooks';
import { useEffect, useMemo, useState } from 'react';
import { todayISO, type ISODate } from '../domain/dates';
import type { Check, Photo, DayLog, ExerciseLog, ExerciseSettings, PlanOverride, Profile as ProfileT } from '../domain/types';
import type { CheckSlot } from '../domain/checkins';
import { Profile } from './screens/Profile';
import { BeforeAfter } from './screens/BeforeAfter';
import { CheckForm } from './screens/CheckForm';
import { SaveBadge } from './components/Saving';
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

type Tab = 'heute' | 'buch' | 'uebungen' | 'profil' | 'mehr';
type ProfNav = { page: 'main' | 'vn' | 'check'; slot?: CheckSlot; back?: 'main' | 'vn' | 'day' | 'menu' };

export function App() {
  const profile = useLiveQuery(() => db.profile.get('me').then((p) => p ?? null), []);
  const dayRows = useLiveQuery(() => db.days.toArray(), []);
  const logs = useLiveQuery(() => db.logs.toArray(), []);
  const overrides = useLiveQuery(() => db.plan.toArray(), []);
  const settingRows = useLiveQuery(() => db.exSettings.toArray(), []);
  const checkRows = useLiveQuery(() => db.checks.toArray(), []);
  const [nav, setNav] = useState<ProfNav>({ page: 'main' });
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
  }, [tab, date, nav]);

  const days = useMemo(() => new Map<string, DayLog>((dayRows ?? []).map((d) => [d.date, d])), [dayRows]);
  const checks = useMemo(() => new Map<string, Check>((checkRows ?? []).map((c) => [c.id, c])), [checkRows]);
  const settings = useMemo(() => new Map<string, ExerciseSettings>((settingRows ?? []).map((x) => [x.exerciseId, x])), [settingRows]);

  if (profile === undefined || dayRows === undefined || logs === undefined || overrides === undefined || settingRows === undefined || checkRows === undefined) {
    return <div className="splash"><ThemedLogo height={64} /></div>;
  }
  if (profile === null || editing) {
    return <Onboarding existing={profile ?? undefined} onDone={() => setEditing(false)} />;
  }

  const openCheck = (slot: CheckSlot, back: ProfNav['back']) => { setNav({ page: 'check', slot, back }); setTab('profil'); };
  const openVN = (back: ProfNav['back']) => { setNav({ page: 'vn', back }); setTab('profil'); };

  return (
    <TimerProvider>
      <SaveBadge />
      <main className="main">
        <div className="hint-wrap"><HomeScreenHint compact /></div>
        {tab === 'heute' && <DayPage profile={profile} date={date} setDate={setDate} days={days} logs={logs} today={today} overrides={overrides} settings={settings} checks={checks} onOpenCheck={(s) => openCheck(s, 'day')} />}
        {tab === 'buch' && <BookView profile={profile} days={days} logs={logs} today={today} onOpen={(d) => { setDate(d); setTab('heute'); }} />}
        {tab === 'uebungen' && <Catalog overrides={overrides} settings={settings} />}
        {tab === 'profil' && (
          <ProfileTab
            nav={nav} setNav={setNav} profile={profile} days={days} logs={logs} overrides={overrides} checks={checks}
            onEditPlan={() => setEditing(true)} onOpenCheck={openCheck}
            leave={(back) => { setNav({ page: 'main' }); if (back === 'day') setTab('heute'); if (back === 'menu') setTab('mehr'); }}
          />
        )}
        {tab === 'mehr' && <More profile={profile} days={days} logs={logs} checks={checks} onBeforeAfter={() => openVN('menu')} />}
      </main>
      <nav className="tabbar">
        {([['heute', 'Heute', '◉'], ['buch', 'Buch', '▦'], ['uebungen', 'Übungen', '⚲'], ['profil', 'Profil', PERSON], ['mehr', 'Mehr', '≡']] as [Tab, string, React.ReactNode][]).map(([k, l, i]) => (
          <button key={k} type="button" className={cls('tab', tab === k && 'on')} onClick={() => { if (k === 'heute' && tab === 'heute') setDate(today); if (k === 'profil') setNav({ page: 'main' }); setTab(k); }}>
            <span className="tab-icon">{i}</span>
            <span>{l}</span>
          </button>
        ))}
      </nav>
    </TimerProvider>
  );
}

const PERSON = (
  <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden><circle cx="12" cy="8" r="4.2" fill="currentColor" /><path d="M3.5 21c.8-4.6 4.2-7 8.5-7s7.7 2.4 8.5 7z" fill="currentColor" /></svg>
);

function ProfileTab({ nav, setNav, profile, days, logs, overrides, checks, onEditPlan, onOpenCheck, leave }: {
  nav: ProfNav; setNav: (n: ProfNav) => void; profile: ProfileT; days: Map<string, DayLog>; logs: ExerciseLog[]; overrides: PlanOverride[];
  checks: Map<string, Check>; onEditPlan: () => void; onOpenCheck: (s: CheckSlot, back: ProfNav['back']) => void; leave: (back: ProfNav['back']) => void;
}) {
  // Fotos nur laden, wenn sie gebraucht werden
  const photos = useLiveQuery((): Promise<Photo[]> => (nav.page === 'main' ? Promise.resolve([]) : db.photos.toArray()), [nav.page]) ?? [];
  if (nav.page === 'check' && nav.slot) {
    const back = nav.back ?? 'main';
    return (
      <CheckForm
        slot={nav.slot} check={checks.get(nav.slot.id)} photos={photos} profile={profile} days={days} startCheck={checks.get('start')}
        onBack={() => (back === 'vn' ? setNav({ page: 'vn', back: 'main' }) : back === 'main' ? setNav({ page: 'main' }) : leave(back))}
      />
    );
  }
  if (nav.page === 'vn') {
    const back = nav.back ?? 'main';
    return (
      <BeforeAfter
        profile={profile} checks={checks} photos={photos} days={days} logs={logs} overrides={overrides}
        backLabel={back === 'menu' ? 'Zurück zum Menü' : 'Zurück zum Profil'}
        onOpen={(s) => onOpenCheck(s, 'vn')}
        onBack={() => (back === 'menu' ? leave('menu') : setNav({ page: 'main' }))}
      />
    );
  }
  return (
    <Profile
      profile={profile} days={days} checks={checks} onEditPlan={onEditPlan}
      onBeforeAfter={() => setNav({ page: 'vn', back: 'main' })} onOpenCheck={(s) => onOpenCheck(s, 'main')}
    />
  );
}
