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

Eine Messung ist verdächtig, wenn sie weit von der üblichen Temperatur ihres eigenen Moduls
entfernt ist. Sie mit dem Mittelwert des ganzen Gewächshauses zu vergleichen ist unfair: Kepler ist
immer kühl, jede Kepler-Messung wirkte also zu niedrig. Du brauchst den Mittelwert jedes Moduls
neben jeder Messung, und dann ziehst du ihn ab.

`groupby(...).mean()` kann das nicht: Es liefert eine Zeile pro Gruppe, also fünf Zeilen, und die
Messungen sind weg. <DocLink api="api.typing.SeriesGroupBy.transform" /> berechnet denselben
Gruppenwert, liefert ihn aber **für jede Zeile**: ein Ergebnis so lang wie die Tabelle, mit
demselben Index und in der ursprünglichen Reihenfolge.

```python
readings.assign(module_mean=readings.groupby("module_id")["temp_c"].transform("mean"))
```

Geh es Schritt für Schritt durch: die Gruppen, die Spalte, und dann der Mittelwert des Moduls, in
jede Zeile zurückgeschrieben.

<StepPlayer code={frames.deviation} start="transform" />

Drei Dinge fallen auf:

- Das Ergebnis hat 30 Werte, einen pro Messung, wo `.mean()` nur 5 liefert. Jede ARI-Zeile bekommt
  denselben Wert 27.27, jede KEP-Zeile 19.85. Die Zeilen werden nicht nach Gruppen umsortiert, das
  Ergebnis passt also zur Tabelle und lässt sich direkt mit <DocLink api="DataFrame.assign" /> als
  neue Spalte einfügen.
- Platos Sensor fiel um 06:20 aus. Diese Zeile hat kein `temp_c`, bekommt aber trotzdem Platos
  Mittelwert (21.14, über fünf gültige Messungen): Der fehlende Wert wird bei der Rechnung
  übersprungen, nicht im Ergebnis.
- Das Ergebnis ist eine Series mit dem Namen `temp_c`, wie die Spalte, aus der sie stammt. Die
  Funktion wird als String übergeben: `"mean"`, `"sum"`, `"max"`, `"size"` und so weiter.

Jetzt in echtem pandas, die Abweichung jeder Messung vom Mittelwert ihres Moduls:

<PythonPanel code={examples.deviation} />

`temp_c - module_mean` rechnet Zeile für Zeile, weil beide Series denselben Index haben. Die größte
Abweichung ist die Heizungsstörung von Aristarchus um 06:50: 31.8 °C bei einem Modulmittel von
27.27, also +4.53. Platos fehlende Messung hat die Abweichung `NaN`, die ans Ende sortiert wird.

<TryThis>

- Gib `readings.groupby("module_id")["temp_c"].mean()` neben dem `transform`-Ergebnis aus und
  vergleiche die Längen: 5 gegen 30.
- Sortiere stattdessen aufsteigend: Welche Messung liegt am weitesten unter dem Mittelwert ihres
  Moduls? Denk daran, dass `NaN` zuletzt kommt.
- Probier `"max"`, `"median"` oder `"size"` statt `"mean"` und lies die neue Spalte. `"size"`
  schreibt die Zeilenzahl des Moduls in jede Zeile.
- Teile statt zu subtrahieren: `readings["temp_c"] / module_mean` zeigt jede Messung relativ zu
  ihrem Modul.

</TryThis>

## Der Anteil an der Gruppensumme

`transform` ist nicht nur für Mittelwerte da. Mit `"sum"` legt es die Summe jeder Pflanzung neben
jede ihrer Ernten, und die Division durch sie ergibt den **Anteil** dieser Ernte an ihrer
Pflanzung:

<PythonPanel code={examples.share} />

Pflanzung 3 hat in drei Ernten 26.4 kg geliefert: 9.6 kg sind 0.364 davon, jede der beiden Ernten
mit 8.4 kg 0.318. Die Anteile einer Pflanzung ergeben immer 1, das prüft die letzte Zeile: acht
Pflanzungen, achtmal `1.0`. Die Pflanzungen 5 und 6 wurden nur einmal geerntet, ihre einzige
Ernte hat also den Anteil 1.0. Das Ergebnis behält alle 15 Zeilen; `.sum()` pro Pflanzung hätte acht
übrig gelassen.

<TryThis>

- Bilde einen z-Wert, die Abweichung in Einheiten der Streuung des eigenen Moduls:
  `(readings["temp_c"] - module_mean) / readings.groupby("module_id")["temp_c"].transform("std")`.
  Welche Messung hat den höchsten? Es ist wieder die Heizungsstörung von ARI, mit 2.01.
- Repariere den Ausfall: `readings["temp_c"].fillna(module_mean)` füllt Platos fehlende Messung von
  06:20 mit Platos Mittelwert, 21.14. Wie viele fehlende Werte bleiben übrig?

</TryThis>

<SqlCompare pair={sql.deviation}>

`transform` ist eine Fensterfunktion: `AVG(temp_c) OVER (PARTITION BY module_id)` berechnet den
Modulmittelwert und behält jede Zeile. `GROUP BY module_id` würde die Zeilen auf eine pro Modul
zusammenfassen, genau wie `.mean()`. `AVG` überspringt `NULL` wie `mean` `NaN`, und die
`NULL`-Zeile bekommt trotzdem den Durchschnitt ihres Moduls.

</SqlCompare>

**Fazit:** `groupby(...)[col].transform("mean")` berechnet einen Gruppenwert und liefert ihn für
jede Zeile: gleiche Länge, gleicher Index, ursprüngliche Reihenfolge. Nimm es, wenn du jede Zeile
mit ihrer eigenen Gruppe vergleichen willst, und `.mean()`, wenn du eine Zeile pro Gruppe willst. Mit `"sum"` bekommst du genauso den Anteil
einer Zeile an ihrer Gruppe.
