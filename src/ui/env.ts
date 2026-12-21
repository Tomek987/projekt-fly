/** Läuft die App als Icon vom Home-Bildschirm (nicht im Safari-Tab)? */
export function isStandalone(): boolean {
  const nav = navigator as Navigator & { standalone?: boolean };
  return nav.standalone === true || window.matchMedia?.('(display-mode: standalone)').matches === true;
}

export function isIOS(): boolean {
  const ua = navigator.userAgent;
  return /iPhone|iPad|iPod/.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
}

/** In einer App wie WhatsApp oder Instagram geöffnet (eigener Mini-Browser)? */
export function isInAppBrowser(): boolean {
  return /FBAN|FBAV|Instagram|WhatsApp|Line\/|GSA\/|Claude/i.test(navigator.userAgent);
}

/** Auf dem iPhone, aber nicht über das Icon geöffnet → Daten landen in einem anderen Speicher. */
export function needsHomeScreen(): boolean {
  return isIOS() && !isStandalone();
}

/** Prüft, ob der Speicher funktioniert (z. B. nicht im privaten Modus blockiert). */
export async function storageWorks(): Promise<boolean> {
  try {
    const key = '__fly_test__';
    localStorage.setItem(key, '1');
    localStorage.removeItem(key);
    if (!('indexedDB' in window)) return false;
    return true;
  } catch {
    return false;
  }
}
