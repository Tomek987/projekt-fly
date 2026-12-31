import { Card, Sketch } from '../components/basics';

export function Help() {
  return (
    <div className="page">
      <h1 className="page-title">Legende & Hilfe</h1>

      <Card title="„3 × 8–12“">
        <p>3 Sätze à 8 bis 12 Wiederholungen. Bei „/ Seite“ bzw. „/ Bein“ gilt die Zahl pro Seite.</p>
      </Card>

      <Card title="Reserve 3 · 2 · 1 · 0">
        <div className="circles static">{[3, 2, 1, 0].map((r) => <span key={r} className="circle">{r}</span>)}</div>
        <p>Wie viele saubere Wiederholungen hättest du am Ende noch geschafft? <b>3</b> = locker, <b>0</b> = es ging nichts mehr. Die Ziel-Reserve steht bei jeder Übung.</p>
      </Card>

      <Card title="Nächstes Mal ↑ · → · ↓">
        <div className="boxes static"><span className="dbox">↑</span><span className="dbox">→</span><span className="dbox">↓</span></div>
        <ul className="plain">
          <li><b>↑</b> Alle Sätze an der oberen Zahl → mehr Gewicht: +5 kg bei Po & Beinen, +2,5 kg beim Oberkörper.</li>
          <li><b>→</b> Im Zielbereich → gleiches Gewicht, mehr Wiederholungen versuchen.</li>
          <li><b>↓</b> Unter der unteren Zahl oder Technik nicht sauber → weniger Gewicht.</li>
        </ul>
        <p><b>2× ↑ in Folge</b> (und Reserve nicht 0): Beim nächsten Mal springt das Gewicht stärker – Beine & Po <b>+10 %</b>, Oberkörper, Arme und Rumpf <b>+5 %</b> (auf die Stufe gerundet). Bei nur einem ↑ gibt es eine kleine Stufe (2,5 oder 5 kg).</p>
        <p>Die App schlägt den Pfeil vor (rot umrandet). Ein Tipp auf einen anderen Pfeil überschreibt den Vorschlag. Beim nächsten Mal steht das neue Gewicht schon da – „Übernehmen“ trägt es ein.</p>
      </Card>

      <Card title="Einheiten A · B · C · R">
        <ul className="plain">
          <li><b>A</b> Po & Beine schwer + Rücken</li>
          <li><b>B</b> Oberkörper & Haltung + leichte Po-Arbeit</li>
          <li><b>C</b> Ganzkörper, zweiter Po-Tag (Fr oder Sa)</li>
          <li><b>R</b> Ruhetag mit Morgen-Mobility · <b>S</b> Sonntag mit Check-in</li>
        </ul>
      </Card>

      <Card title="Phasen & Deload">
        <ul className="plain">
          <li><b>Einstieg (Woche 1–3):</b> Technik lernen, Startgewichte finden. 2 Sätze, Satz 3 ist grau („ab Woche 4“). Reserve 3.</li>
          <li><b>Blöcke:</b> volle Sätze, Reserve 2 bis 1.</li>
          <li><b>Deload:</b> Erholungswoche – 2 Sätze mit ca. 40 % weniger Gewicht. Danach geht es mit dem alten Gewicht weiter.</li>
          <li><b>Endspurt:</b> die letzten Wochen bis zum Ziel, Reserve 1.</li>
        </ul>
      </Card>

      <Card title="Sonderfälle">
        <ul className="plain">
          <li><b>Training verpasst:</b> fällt aus, wird nicht nachgeholt. „Letztes Mal“ zeigt die letzte gemachte Einheit.</li>
          <li><b>Krank:</b> pausieren. Danach die erste Woche ruhig angehen: weniger Sätze, mehr Reserve.</li>
          <li><b>Schlecht geschlafen:</b> trotzdem trainieren, aber mehr Reserve lassen (3).</li>
          <li><b>Schmerz:</b> Übung markieren, auslassen oder tauschen, ggf. ärztlich abklären.</li>
        </ul>
      </Card>

      <Card title="Stepper-Regel">
        <p>15 Min. locker bis mittel, Sprechen muss möglich sein. Nicht auf die Griffe stützen. An Tag A eine niedrigere Stufe.</p>
      </Card>

      <Card title="Ausgefülltes Beispiel">
        <div className="example">
          <Sketch name="hipthrust" size={72} />
          <div>
            <b>Po-Heben an der Bank</b> <span className="gym">Hip Thrust</span>
            <div>Vorgabe 3 × 8–12 · Letztes Mal 60 kg × 12 · 12 · 11 →</div>
            <div>Heute: 60 kg × <b>12 · 12 · 12</b> · Reserve <b>1</b></div>
            <div>Nächstes Mal: <b className="red-text">↑</b> → die App schlägt <b>65 kg</b> vor.</div>
          </div>
        </div>
      </Card>

      <Card title="Pause-Timer">
        <p>Tipp auf ⏱ neben einem Satz startet 75 Sek. Pause (±15 Sek. möglich). Am Ende piept es – Ton am iPhone einschalten, Lautlos-Schalter aus.</p>
      </Card>

      <p className="muted small center">Projekt FLY ersetzt keine ärztliche Beratung und stellt keine Diagnosen.</p>
    </div>
  );
}
