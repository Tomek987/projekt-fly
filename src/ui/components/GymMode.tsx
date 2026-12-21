import { useEffect, useRef, useState, type ReactNode } from 'react';
import { cls } from '../util';

type WakeLock = { release: () => Promise<void> };

/** Hält den Bildschirm an, solange der Gym-Modus offen ist (wo das iPhone es erlaubt). */
function useWakeLock() {
  useEffect(() => {
    let lock: WakeLock | undefined;
    const nav = navigator as Navigator & { wakeLock?: { request: (t: 'screen') => Promise<WakeLock> } };
    const req = async () => {
      try {
        if (document.visibilityState === 'visible') lock = await nav.wakeLock?.request('screen');
      } catch {
        /* nicht unterstützt */
      }
    };
    req();
    document.addEventListener('visibilitychange', req);
    return () => {
      document.removeEventListener('visibilitychange', req);
      lock?.release().catch(() => {});
    };
  }, []);
}

/** Eine Übung pro Bildschirm, wischen oder Pfeile zum Wechseln. */
export function GymMode({ titles, render, done, onClose }: {
  titles: string[]; render: (i: number) => ReactNode; done: ReactNode; onClose: () => void;
}) {
  const [i, setI] = useState(0);
  const total = titles.length + 1; // + Abschluss-Seite
  const start = useRef<{ x: number; y: number } | null>(null);
  const body = useRef<HTMLDivElement>(null);
  useWakeLock();

  const go = (n: number) => {
    setI(Math.max(0, Math.min(total - 1, n)));
    body.current?.scrollTo({ top: 0 });
  };

  useEffect(() => {
    document.body.classList.add('no-scroll');
    return () => document.body.classList.remove('no-scroll');
  }, []);

  return (
    <div className="gym-mode">
      <div className="gym-head">
        <button type="button" className="gym-close" onClick={onClose}>✕ Ende</button>
        <div className="gym-pos">{i < titles.length ? `Übung ${i + 1} / ${titles.length}` : 'Geschafft'}</div>
        <div className="gym-dots">
          {Array.from({ length: total }, (_, k) => <button key={k} type="button" aria-label={`Seite ${k + 1}`} className={cls('dot', k === i && 'on', k === total - 1 && 'last')} onClick={() => go(k)} />)}
        </div>
      </div>
      <div
        className="gym-body"
        ref={body}
        onTouchStart={(e) => { start.current = { x: e.touches[0].clientX, y: e.touches[0].clientY }; }}
        onTouchEnd={(e) => {
          if (!start.current) return;
          const dx = e.changedTouches[0].clientX - start.current.x;
          const dy = e.changedTouches[0].clientY - start.current.y;
          start.current = null;
          if (Math.abs(dx) > 70 && Math.abs(dx) > Math.abs(dy) * 1.5) go(i + (dx < 0 ? 1 : -1));
        }}
      >
        {i < titles.length ? render(i) : done}
      </div>
      <div className="gym-foot">
        <button type="button" className="gym-nav" disabled={i === 0} onClick={() => go(i - 1)}>‹ {i > 0 ? shorten(titles[i - 1]) : ''}</button>
        <button type="button" className="gym-nav next" disabled={i === total - 1} onClick={() => go(i + 1)}>
          {i < titles.length - 1 ? shorten(titles[i + 1]) : 'Fertig'} ›
        </button>
      </div>
    </div>
  );
}

function shorten(s: string) {
  return s.length > 16 ? s.slice(0, 15) + '…' : s;
}
