<script>
	import StepPlayer from '#lib/viz/StepPlayer.svelte';
	import PythonPanel from '#lib/python/PythonPanel.svelte';
	import DocLink from '#lib/ui/DocLink.svelte';
	import TryThis from '#lib/ui/TryThis.svelte';
	import SqlCompare from '#lib/editor/SqlCompare.svelte';
	import examples from './examples.ts';
	import frames from './frames.ts';
	import sql from './sql.ts';
</script>

Der morgendliche Klimabericht will drei Zahlen pro Anbaumodul: die mittlere Temperatur, die
Höchsttemperatur und wie viele Temperaturmessungen es gab. Drei zusammengeklebte `groupby`-Aufrufe
würden gehen, aber es gibt einen besseren Weg: <DocLink api="api.typing.DataFrameGroupBy.agg" />
berechnet mehrere Aggregationen in einem Aufruf. Mit der **benannten Aggregation** (named
aggregation) wählst du den Namen jeder Ergebnisspalte selbst.

```python
readings.groupby("module_id").agg(mean_temp=("temp_c", "mean"), max_temp=("temp_c", "max"), readings=("temp_c", "count"))
```

Jedes Schlüsselwort ist der Name einer Ausgabespalte. Sein Wert ist ein Tupel `(column, function)`:
welche Spalte gelesen wird und welche Aggregation darauf läuft, angegeben als Name der Funktion.

<StepPlayer code={frames.report} start="aggregate" />

Das fällt auf:

- Das Ergebnis ist ein **DataFrame**, keine Series: eine Spalte pro Schlüsselwort, in der
  Reihenfolge, in der du sie geschrieben hast. Die Gruppenschlüssel sind sein Index, mit dem Namen
  `module_id`.
- Dieselbe Spalte kann mehrere Ausgaben speisen (`temp_c` wird dreimal verwendet), und jede Ausgabe
  bekommt ihre eigene Funktion.
- Platos Sensor fiel um 06:20 aus, deshalb liefert `count` für PLA 5 und für alle anderen 6.
  `count` überspringt fehlende Werte, genau wie `mean` und `max`.

Jetzt in echtem pandas:

<PythonPanel code={examples.report} />

Zwei andere Formen erledigen dasselbe mit weniger Benennung. Auf einer Spalte liefert eine Liste von
Funktionsnamen eine Ergebnisspalte pro Funktion, benannt nach ihr:
`by_module["temp_c"].agg(["mean", "max"])` (<DocLink api="api.typing.SeriesGroupBy.agg" />). Ein Dict
ordnet jeder Spalte eine Funktion zu: `by_module.agg({"temp_c": "mean", "co2_ppm": "max"})`. Die
benannte Aggregation ist meist am klarsten, weil das Ergebnis schon die Namen trägt, die der Bericht
braucht.

<TryThis>

- Füge eine vierte Ausgabe hinzu: `median_hum=("humidity_pct", "median")`. Die Ausgaben können
  verschiedene Spalten lesen. Für ARI liegt die mediane Luftfeuchtigkeit bei 74.15.
- Führe `by_module["temp_c"].agg(["mean", "max"])` aus. Die Spalten heißen `mean` und `max`, nach den
  Funktionen.
- Führe `by_module.agg({"temp_c": "mean", "co2_ppm": "max"})` aus. Eine Funktion pro Spalte, und die
  Spalten behalten die Namen `temp_c` und `co2_ppm`. Für ARI ist der höchste CO2-Wert 1026.0 ppm.
- Ändere in `readings=` `"count"` zu `"size"`. PLA zeigt jetzt 6: `size` zählt Zeilen, auch die mit
  der fehlenden Temperatur (siehe nächstes Modul).
- Richte ein Schlüsselwort auf eine Spalte, die es nicht gibt, etwa `("nope", "mean")`. pandas wirft
  einen `KeyError`.

</TryThis>

<SqlCompare pair={sql.report}>

In SQL ist jede Aggregation ein weiterer Ausdruck in der `SELECT`-Liste, und der Alias nach `AS`
übernimmt die Rolle des Schlüsselworts. `COUNT(temp_c)` überspringt `NULL` genau wie `count` `NaN`
überspringt, während `COUNT(*)` jede Zeile zählen würde. Wie zuvor verspricht erst `ORDER BY` die
Reihenfolge, die pandas von sich aus liefert.

</SqlCompare>

**Fazit:** `df.groupby("key").agg(name=("col", "func"), ...)` berechnet mehrere Aggregationen auf
einmal und liefert einen DataFrame, dessen Index die Gruppenschlüssel sind, mit einer Spalte pro
Schlüsselwort. Listen und Dicts von Funktionen gehen auch, aber die benannte Aggregation benennt die
Ergebnisse so, wie du sie willst.
