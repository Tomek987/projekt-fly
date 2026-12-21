import { isInAppBrowser, needsHomeScreen } from '../env';

/** Warnhinweis, wenn die App nicht über das Home-Bildschirm-Icon läuft. */
export function HomeScreenHint({ compact }: { compact?: boolean }) {
  if (!needsHomeScreen()) return null;
  const inApp = isInAppBrowser();
  return (
    <div className="homescreen-hint">
      <b>Achtung: Du bist nicht in der FLY-App.</b>
      {inApp ? (
        <p>Du hast den Link in einer anderen App geöffnet (z. B. WhatsApp). Dort wird nichts dauerhaft gespeichert. Öffne den Link in <b>Safari</b>.</p>
      ) : (
        <p>Du bist im Safari-Browser. Was du hier einträgst, sieht die FLY-App auf dem Home-Bildschirm nicht.</p>
      )}
      {!compact && (
        <ol>
          <li>In <b>Safari</b> unten auf <b>Teilen</b> tippen (Quadrat mit Pfeil).</li>
          <li><b>„Zum Home-Bildschirm“</b> → „Hinzufügen“.</li>
          <li>Safari schließen und nur noch über das <b>FLY-Icon</b> öffnen. Dort deine Daten eingeben.</li>
        </ol>
      )}
    </div>
  );
}
