<script>
	import StepPlayer from '#lib/viz/StepPlayer.svelte';
	import PythonPanel from '#lib/python/PythonPanel.svelte';
	import DocLink from '#lib/ui/DocLink.svelte';
	import TryThis from '#lib/ui/TryThis.svelte';
	import examples from './examples.ts';
	import frames from './frames.ts';
	import SqlCompare from '#lib/editor/SqlCompare.svelte';
	import sql from './sql.ts';
</script>

Wenn du weißt, wo die Lücken sind, hast du zwei Möglichkeiten: die betroffenen Zeilen wegwerfen oder
etwas Sinnvolles einsetzen. Beides hängt davon ab, was die Daten bedeuten.

Die Methode <DocLink api="DataFrame.dropna" /> entfernt jede Zeile mit einer Lücke. Standardmäßig genügt eine
Lücke irgendwo in der Zeile. Das Argument `subset` begrenzt, welche Spalten zählen:
`readings.dropna(subset=["temp_c"])` schaut nur auf die Temperatur. Geh es Schritt für Schritt durch:

<StepPlayer code={frames.drop} start="dropna" />

Die Zeile von Plato um 06:20 ist weg, und der Index springt von 25 auf 27, denn Entfernen nummeriert
nie neu. Die andere Lücke, Keplers fehlendes CO2, spielt hier keine Rolle, diese Zeile bleibt.

Die andere Möglichkeit ist Füllen. <DocLink api="DataFrame.fillna" /> nimmt einen einzelnen Wert oder
ein Dict, das pro Spalte einen Wert angibt. Für ein Sensor-Log gibt es oft eine bessere Füllung als
eine Konstante: die vorherige Messung. <DocLink api="Series.ffill" /> („forward fill“) trägt den
letzten Wert nach vorn, <DocLink api="Series.bfill" /> („backward fill“) nimmt stattdessen den
nächsten.

<StepPlayer code={frames.ffill} start="fill" />

Platos fehlende Temperatur um 06:20 übernimmt den Wert von 06:10, 20.8. Lass es in pandas laufen,
zusammen mit den anderen Varianten:

<PythonPanel code={examples.fix} />

- `readings.dropna()` ohne Argumente entfernt 2 Zeilen (30 → 28), weil es eine Lücke in jeder Spalte
  zählt. Mit `subset=["temp_c"]` verschwindet nur 1 Zeile (30 → 29). Mit `how="all"` fallen nur
  Zeilen weg, in denen alle Spalten leer sind.
- `ffill` füllt Zeile 26 mit 20.8. Der Mittelwert der ganzen Spalte (über
  <DocLink api="Series.mean" />) würde dort 23.0 einsetzen, einen Wert, der zu Platos kühlem Modul
  viel schlechter passt als die eigenen Nachbarn. Forward Fill ergibt nur Sinn, wenn die
  Reihenfolge etwas bedeutet, etwa in einer Zeitreihe. Bei einer Tabelle voneinander unabhängiger
  Ernten wäre es Unsinn.
- `fillna` mit Dict füllt pro Spalte: Nach dem Füllen von `temp_c` und `humidity_pct` bleibt nur die
  Lücke in `co2_ppm`.
- Füllst du mit einem Wert des falschen Typs, ändert sich der Spaltentyp:
  `harvests["grade"].fillna(0)` macht aus der `str`-Spalte `object`, eine Mischung aus Buchstaben und
  einer Zahl. `fillna("n/a")` bleibt `str`.

<TryThis>

- Nimm `bfill()` statt `ffill()`. Ändert sich Platos Wert von 06:20? Warum (nicht)?
- Führe `readings.dropna(how="all").shape` aus. Wie viele Zeilen bleiben, und warum?
- Fülle alle drei Lücken mit einem Dict:
  `readings.fillna({"temp_c": 0, "humidity_pct": 0, "co2_ppm": 0})`. Was macht das mit den
  Durchschnitten? Ist 0 ein guter Platzhalter für „unbekannt“?

</TryThis>

<SqlCompare pair={sql.fill}>

`fillna` ist `COALESCE`: Es liefert das erste Argument, das nicht `NULL` ist. In SQL kannst du
nicht „alle Spalten, aber diese gefüllt“ sagen, also zählst du jede Spalte auf und packst die zu
füllende ein. `dropna(subset=["temp_c"])` ist schlicht `WHERE temp_c IS NOT NULL`.

</SqlCompare>

**Fazit:** `dropna` entfernt Zeilen mit Lücken (`subset` und `how` bestimmen, welche), `fillna` setzt
einen Wert ein (ein Dict füllt pro Spalte), und `ffill`/`bfill` übernehmen einen Nachbarwert, was nur
bei geordneten Daten passt. Wähle die Füllung so, dass sie nichts erfindet, was die Daten nie gesagt
haben.
