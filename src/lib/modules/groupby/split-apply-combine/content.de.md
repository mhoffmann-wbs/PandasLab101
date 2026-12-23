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

Welches Anbaumodul läuft am wärmsten? `readings["temp_c"].mean()` liefert eine Zahl für das ganze
Gewächshaus, du willst aber eine Zahl pro Modul. Das ist die häufigste Frage in der Datenarbeit:
dieselbe Rechnung, einmal für jede Gruppe von Zeilen.

pandas beantwortet sie in drei Schritten, bekannt als **split, apply, combine** (aufteilen, anwenden,
zusammenführen):

1. **Aufteilen**: die Zeilen nach einer Schlüsselspalte in Gruppen teilen,
   mit <DocLink api="DataFrame.groupby" />.
2. **Anwenden**: eine Rechnung auf jede Gruppe für sich, hier den Mittelwert von `temp_c`.
3. **Zusammenführen**: die Ergebnisse zu einer neuen Tabelle, eine Zeile pro Gruppe.

```python
readings.groupby("module_id")["temp_c"].mean()
```

Geh es Schritt für Schritt durch: die Tabelle, das Aufteilen in Gruppen, die Spalte, die berechnet
wird, der Mittelwert pro Gruppe.

<StepPlayer code={frames.mean} start="group" />

Drei Dinge fallen auf:

- `groupby` allein berechnet nichts. Es teilt die Zeilen nur in Gruppen (hier fünf, jede in einer
  Farbe) und wartet auf eine Rechnung.
- Die Gruppen kommen nach ihrem Schlüssel sortiert heraus: ARI, COP, KEP, PLA, TYC. Der Schlüssel
  wird zum **Index** des Ergebnisses, mit dem Namen `module_id`, und das Ergebnis ist eine Series
  mit dem Namen der Spalte, `temp_c`.
- Platos Sensor fiel um 06:20 aus. Wie bei `Series.mean` wird der fehlende Wert übersprungen, Platos
  Mittelwert läuft also über fünf Messungen: 21.14.

Jetzt in echtem pandas:

<PythonPanel code={examples.mean} />

Die erste Ausgabe zeigt, was `groupby` zurückgibt: ein `DataFrameGroupBy`-Objekt, keine Tabelle.
Erst <DocLink api="api.typing.SeriesGroupBy.mean" /> macht daraus Zahlen. Aristarchus ist mit
durchschnittlich 27.27 °C am wärmsten, Kepler mit 19.85 °C am kühlsten.

<TryThis>

- Tausche `.mean()` gegen `.max()` (<DocLink api="api.typing.SeriesGroupBy.max" />). Aristarchus
  erreicht 31.8 °C: die Heizungsstörung um 06:50, die auch seinen Mittelwert hochzieht.
- Sortiere das Ergebnis: `by_module["temp_c"].mean().sort_values(ascending=False)`. Welches Modul
  kommt nach ARI und COP auf Platz drei?
- Gruppiere eine andere Tabelle: `harvests.groupby("grade")["kg"].sum()` (lade sie mit
  `pd.read_csv("harvests.csv")`). Ernte 14 ist noch nicht bewertet, ihre 1.9 kg sind deshalb in
  keiner Gruppe. Mit `dropna=False` in `groupby` erscheint eine Gruppe `NaN`.
- Probier `by_module.mean()`, ohne eine Spalte zu wählen. pandas wirft einen `TypeError`: Der
  Mittelwert liefe über jede Spalte, und `taken_at` ist Text.
  Dagegen überspringt <DocLink api="api.typing.DataFrameGroupBy.mean" /> mit `numeric_only=True`
  die Textspalten.
- Eine Vorschau auf Kapitel 7: Ernten gehören zu Pflanzungen und Pflanzungen zu Modulen. Lade
  beide Tabellen, verbinde sie mit <DocLink api="DataFrame.merge" /> und gruppiere dann nach Modul:
  `harvests.merge(plantings, on="planting_id").groupby("module_id")["kg"].sum()`. Welches Modul hat
  am meisten geerntet, und wie viele kg?

</TryThis>

## Ein schneller Überblick pro Gruppe

`mean` liefert eine Zahl. Willst du die ganze Form einer Gruppe sehen, rufst
du <DocLink api="Series.describe" /> auf der gruppierten Spalte auf. Es berechnet acht Kennzahlen für
jede Gruppe auf einmal und liefert eine Zeile pro Gruppe:

<PythonPanel code={examples.describe} />

Die Spalten sind `count`, `mean`, `std`, `min`, die Quartile `25%`, `50%` und `75%` sowie `max`.
Alles, was das Modul oben Aufruf für Aufruf berechnet hat, steht in dieser Tabelle. Zwei Dinge fallen
auf: `count` ist bei Plato 5, weil der fehlende Wert wieder übersprungen wird, und Aristarchus sticht
heraus. Sein Maximum von 31.8 liegt weit über dem dritten Quartil von 26.78, und sein Mittelwert, 27.27,
liegt über dem Median von 26.55. Das ist wieder die Heizungsstörung, sichtbar, ohne eine einzige Zeile
anzusehen.

<SqlCompare pair={sql.mean}>

Split-apply-combine ist `GROUP BY` in SQL: `AVG(temp_c)` läuft einmal pro `module_id`, und `AVG`
überspringt `NULL` genau wie `mean` `NaN` überspringt. pandas sortiert die Gruppen von sich aus; SQL
braucht `ORDER BY`, um eine Reihenfolge zu versprechen. In pandas landet der Schlüssel im Index, in
SQL ist er eine normale Spalte des Ergebnisses.

</SqlCompare>

**Fazit:** `df.groupby("key")["col"].mean()` teilt die Zeilen nach `key`, berechnet den Mittelwert
von `col` in jeder Gruppe und führt die Ergebnisse zu einer Series zusammen, deren Index die
sortierten Schlüssel sind. Fehlende Werte werden übersprungen, und Zeilen mit fehlendem Schlüssel
gehören zu keiner Gruppe. `describe()` pro Gruppe ist der schnelle Überblick über alle
Gruppen auf einmal.
