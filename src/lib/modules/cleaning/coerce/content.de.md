<script>
	import StepPlayer from '#lib/viz/StepPlayer.svelte';
	import PythonPanel from '#lib/python/PythonPanel.svelte';
	import DocLink from '#lib/ui/DocLink.svelte';
	import TryThis from '#lib/ui/TryThis.svelte';
	import examples from './examples.ts';
	import frames from './frames.ts';
</script>

Die Missionskontrolle hat die Packliste `earth_manifest.csv` von Hand getippt. `Qty` enthält Text wie
`"25 kg"`, `"80g"` und `"unknown"`, und `Shipped` mischt Datumsformate. pandas liest das alles als
Text (`str`), du kannst die Mengen also weder addieren noch nach Datum sortieren. Zwei Funktionen
wandeln um: <DocLink api="to_numeric" /> und <DocLink api="to_datetime" />.

Standardmäßig sind sie streng. Ein einziger Wert, der sich nicht umwandeln lässt, stoppt alles mit
einem `ValueError`. Das Argument `errors="coerce"` ändert das: Jeder Wert, der sich nicht umwandeln
lässt, wird stattdessen zu `NaN`.

Probiere es zuerst an der rohen `Qty`-Spalte, dann nach dem Entfernen der Einheit mit
der Methode <DocLink api="Series.str.replace" />:

<StepPlayer code={frames.plain} start="compute" />
<StepPlayer code={frames.clean} start="compute" />

Die rohe Spalte wird zu 7 NaN, selbst beim sauber aussehenden `"25 kg"`, denn eine Zahl mit Einheit
ist keine Zahl. Erst nach `.str.replace(" kg", "")` bleiben `25`, `0.5` und `6` erhalten. Lass es in
pandas laufen:

<PythonPanel code={examples.numbers} />

`coerce` meckert nie, also musst du selbst prüfen, was verschluckt wurde. Schau dir die Zeilen an,
die nach der Umwandlung `NaN` sind, vorher aber Text hatten: `80g` (ohne Leerzeichen, das Replace
hat es verfehlt), `200 pcs` und `unknown`. Die ersten beiden lassen sich durch weiteres Aufräumen
retten. `unknown` ist wirklich eine Lücke. Zähle die neuen NaN vorher und nachher mit
`isna().sum()`.

Datumswerte funktionieren genauso, brauchen aber mehr Sorgfalt:

<PythonPanel code={examples.dates} />

- Ohne Argumente übernimmt `to_datetime` das Format des ersten Werts (`2041-03-02`) und löst bei
  `03/02/2041` einen `ValueError` aus, weil es nicht passt.
- Mit `errors="coerce"` allein überleben nur die Werte im Format des ersten. `03/02/2041` und beide
  `2 Mar 2041`-Zeilen werden zu `NaT` („not a time“, das NaN für Datumswerte), obwohl es völlig
  korrekte Datumsangaben sind.
- `format="mixed"` rät das Format jedes Werts einzeln, deshalb lassen sich alle außer `n/a` lesen.
  Vorsicht: `03/02/2041` ist mehrdeutig. pandas liest es mit dem Monat zuerst, also als 2. März.
  Schreibt deine Quelle den Tag zuerst, ist das falsch, und kein Fehler warnt dich.

Das Ergebnis hat den dtype `datetime64[us]`, einen echten Datumstyp, mit dem du sortieren,
subtrahieren und gruppieren kannst.

<TryThis>

- Entferne die Einheit allgemeiner:
  `pd.to_numeric(manifest["Qty"].str.extract(r"([\d.]+)", expand=False))` holt mit
  <DocLink api="Series.str.extract" /> die führende Zahl heraus. Wie viele Lücken bleiben? Stimmt das
  Ergebnis für `80g` (das sind Gramm, nicht kg)?
- Kombiniere `format="mixed"` mit `errors="coerce"`. Ändert sich das Ergebnis für diese Datei? Wann
  würde es das?
- Führe `pd.to_numeric(manifest["Qty"], errors="coerce").isna().sum()` aus und vergleiche mit den 3
  Lücken nach dem Aufräumen. Was lernst du daraus für die Kontrolle eines Coerce?

</TryThis>

## Einheiten im Text

Die erste `str.extract`-Aufgabe hat `80g` als 80 gelesen, und das ist falsch: Die Einheit entscheidet,
was die Zahl bedeutet. Hol Zahl und Einheit **getrennt** mit zwei Gruppen heraus und rechne dann nach der
Einheit um. Das Muster `r"([\d.]+)\s*([a-zA-Z]+)"` nimmt Ziffern und Punkte, optionale Leerzeichen und
dann Buchstaben. Bei zwei Gruppen liefert <DocLink api="Series.str.extract" /> eine Tabelle mit zwei
Spalten. Teile die Zahl durch 1 bei `kg` und durch 1000 bei `g`, wobei <DocLink api="Series.map" /> den
Teiler aus der Einheit nachschlägt.

<PythonPanel code={examples.units} />

`80g` wird zu 0.08 kg, `25 kg` bleibt 25.0. `200 pcs` hat eine Zahl, aber seine Einheit steht nicht im
Dict, also liefert `map` `NaN` und die Division ebenfalls: Stück sind keine Kilogramm, und `NaN` ist die
richtige Antwort. `unknown` hat gar keine Ziffern, beide Gruppen sind `NaN`. Nur bei 2 von 7 Zeilen
fehlt das Gewicht, nicht bei 3, und die Gewichte ergeben zusammen 32.08 kg (`sum` überspringt `NaN`).

**Fazit:** `to_numeric` und `to_datetime` brechen beim ersten schlechten Wert ab. `errors="coerce"`
macht schlechte Werte stattdessen zu `NaN` / `NaT`, zähle also die neuen Lücken, um zu sehen, was du
verloren hast. Bei Datumswerten in mehreren Formaten nimm `format="mixed"` und achte auf
mehrdeutige wie `03/02/2041`.
