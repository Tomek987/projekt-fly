import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from 'react';

interface TimerApi {
  start: (seconds: number, label?: string) => void;
  stop: () => void;
  running: boolean;
}

const Ctx = createContext<TimerApi>({ start: () => {}, stop: () => {}, running: false });
export const useTimer = () => useContext(Ctx);

let audio: AudioContext | undefined;
function unlockAudio() {
  try {
    const AC = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!audio && AC) audio = new AC();
    if (audio?.state === 'suspended') audio.resume();
  } catch {
    /* kein Ton möglich */
  }
}

function beep(times = 3) {
  if (!audio) return;
  const now = audio.currentTime;
  for (let i = 0; i < times; i++) {
    const o = audio.createOscillator();
    const g = audio.createGain();
    o.frequency.value = 880;
    o.type = 'square';
    g.gain.setValueAtTime(0.0001, now + i * 0.35);
    g.gain.exponentialRampToValueAtTime(0.25, now + i * 0.35 + 0.02);
    g.gain.exponentialRampToValueAtTime(0.0001, now + i * 0.35 + 0.25);
    o.connect(g).connect(audio.destination);
    o.start(now + i * 0.35);
    o.stop(now + i * 0.35 + 0.3);
  }
}

/** Satz-Pause-Timer. Ton + (wo möglich) Vibration am Ende. */
export function TimerProvider({ children }: { children: ReactNode }) {
  const [end, setEnd] = useState<number | null>(null);
  const [label, setLabel] = useState<string | undefined>();
  const [now, setNow] = useState(Date.now());
  const [done, setDone] = useState(false);
  const fired = useRef(false);

  const start = useCallback((seconds: number, l?: string) => {
    unlockAudio();
    fired.current = false;
    setDone(false);
    setLabel(l);
    setEnd(Date.now() + seconds * 1000);
    setNow(Date.now());
  }, []);
  const stop = useCallback(() => {
    setEnd(null);
    setDone(false);
  }, []);

  useEffect(() => {
    if (end === null) return;
    const id = window.setInterval(() => setNow(Date.now()), 250);
    return () => window.clearInterval(id);
  }, [end]);

  const left = end === null ? 0 : Math.max(0, Math.ceil((end - now) / 1000));
  useEffect(() => {
    if (end !== null && left === 0 && !fired.current) {
      fired.current = true;
      setDone(true);
      beep(3);
      try {
        navigator.vibrate?.([300, 150, 300, 150, 300]);
      } catch {
        /* iPhone kann nicht vibrieren */
      }
    }
  }, [left, end]);

  const mm = Math.floor(left / 60);
  const ss = String(left % 60).padStart(2, '0');

  return (
    <Ctx.Provider value={{ start, stop, running: end !== null }}>
      {children}
      {end !== null && (
        <div className={'timer-bar' + (done ? ' done' : '')} role="timer">
          <div className="timer-main">
            <span className="timer-label">{done ? 'Pause vorbei – nächster Satz!' : label ?? 'Pause'}</span>
            <span className="timer-time">{done ? 'LOS' : `${mm}:${ss}`}</span>
          </div>
          {!done && (
            <div className="timer-actions">
              <button type="button" onClick={() => setEnd((e) => (e ? Math.max(Date.now(), e - 15000) : e))}>−15</button>
              <button type="button" onClick={() => setEnd((e) => (e ? e + 15000 : e))}>+15</button>
            </div>
          )}
          <button type="button" className="timer-stop" onClick={stop}>{done ? 'OK' : 'Stopp'}</button>
        </div>
      )}
    </Ctx.Provider>
  );
}
