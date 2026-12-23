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

Jedes Anbaumodul der Selene Greenhouse sollte zwischen 06:00 und 06:50 sechs Messungen
protokollieren. Hat jeder Sensor geliefert? Zwei Methoden zählen pro Gruppe, und sie beantworten
verschiedene Fragen: <DocLink api="api.typing.DataFrameGroupBy.size" /> zählt die **Zeilen** jeder
Gruppe, egal ob sie fehlende Werte enthalten. <DocLink api="api.typing.DataFrameGroupBy.count" />
zählt die **vorhandenen Werte**, Spalte für Spalte.

```python
readings.groupby("module_id").size()
readings.groupby("module_id").count()
```

Zuerst `size()`: eine Zahl pro Gruppe.

<StepPlayer code={frames.size} start="aggregate" />

- Jedes Modul hat 6 Zeilen, `size()` ist also überall 6. Es schaut in keine Spalte, deshalb ist das
  Ergebnis eine Series mit dem Modul als Index und ohne Namen.
- Lücken verrät es nicht: Eine Zeile mit fehlendem `temp_c` ist trotzdem eine Zeile.

Jetzt `count()`: eine Zahl pro Gruppe und pro Spalte.

<StepPlayer code={frames.count} start="result" />

- Das Ergebnis ist ein DataFrame mit einer Spalte für jede Nicht-Schlüsselspalte: `reading_id`,
  `taken_at`, `temp_c`, `humidity_pct` und `co2_ppm`.
- Platos Sensor fiel um 06:20 aus: PLA hat 5 bei `temp_c` und `humidity_pct`. Kepplers CO2-Sensor
  verpasste 06:40: KEP hat 5 bei `co2_ppm`. Alles andere ist 6.

Wo `count()` kleiner ist als `size()`, fehlen Werte. Jetzt in echtem pandas:

<PythonPanel code={examples.sensors} />

Wählst du zuerst eine Spalte, bekommst du die Series-Variante: <DocLink api="api.typing.SeriesGroupBy.count" />
zählt nur diese eine Spalte.

<TryThis>

- Zähle eine Spalte: `by_module["co2_ppm"].count()` ist eine Series mit dem Namen `co2_ppm`.
  Welches Modul hat 5?
- Verlange eine Tabelle statt einer Series: `readings.groupby("module_id", as_index=False).size()`
  liefert einen DataFrame, dessen Zählspalte `size` heißt.
- Fehlende Schlüssel: Vergleiche `harvests.groupby("grade").size()` mit
  `harvests.groupby("grade", dropna=False).size()` (lade die Tabelle mit
  `pd.read_csv("harvests.csv")`). Die unbewertete Ernte 14 bildet eine eigene `NaN`-Gruppe mit
  1 Zeile.
- Vergleiche `harvests["grade"].value_counts()` mit `harvests.groupby("grade").size()`. Beide geben 7,
  5 und 2. `value_counts` sortiert nach Anzahl, die größte zuerst, und nennt das Ergebnis `count`;
  `size()` sortiert nach Schlüssel und hat keinen Namen. (Bei dieser Spalte stimmen die beiden
  Reihenfolgen zufällig überein.)
- Zähle die verschiedenen Werte pro Gruppe: `harvests.groupby("planting_id")["grade"].nunique()`
  (<DocLink api="api.typing.SeriesGroupBy.nunique" />). Pflanzung 8 bekommt 1: Ihre Ernte ohne
  Güteklasse zählt nicht mit. Mit `dropna=False` bei `nunique` wird daraus 2.

</TryThis>

## Wie viel fehlt?

Wo `count()` kleiner ist als `size()`, fehlen Werte, und die Lücke lässt sich als Verhältnis
ausrechnen. `1 - count() / size()` ist der **Anteil fehlender Werte** pro Gruppe und Spalte. `count()`
ist eine Tabelle und `size()` eine Series, die Division muss die Zeilen also zuordnen:
Die Methode <DocLink api="DataFrame.div" /> mit `axis=0` teilt jede Spalte durch die Series und ordnet sie über
den Modul-Index zu.

<PythonPanel code={examples.missing} />

Fast alles ist 0.0. Bei Plato fehlt ein Sechstel von `temp_c` und `humidity_pct` (0.167), bei Kepler
ein Sechstel von `co2_ppm`. Pro Gruppe sagt dir das mehr als der Anteil für die ganze Tabelle: Der
Ausfall steckt in zwei Modulen und verteilt sich nicht gleichmäßig auf alle fünf.

<SqlCompare pair={sql.size}>

`COUNT(*)` ist `size()`: Es zählt Zeilen. `COUNT(temp_c)` ist `count()` für diese Spalte: Es
überspringt `NULL`, Plato bekommt also 5. Mit `as_index=False` bleibt der Schlüssel eine Spalte,
wie in SQL, und die Zählspalte heißt `size`.

</SqlCompare>

**Fazit:** `size()` zählt die Zeilen pro Gruppe, `count()` die nicht fehlenden Werte pro Spalte.
Unterscheiden sich beide, fehlt ein Wert: Vergleiche sie, um zu sehen, welcher Sensor nicht
geliefert hat. `1 - count() / size()` macht aus der Lücke einen Anteil.
