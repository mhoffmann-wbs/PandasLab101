<script>
	import StepPlayer from '#lib/viz/StepPlayer.svelte';
	import PythonPanel from '#lib/python/PythonPanel.svelte';
	import DocLink from '#lib/ui/DocLink.svelte';
	import TryThis from '#lib/ui/TryThis.svelte';
	import examples from './examples.ts';
	import frames from './frames.ts';
</script>

Die kg pro Pflanzung und Güteklasse, wie `groupby(["planting_id", "grade"])["kg"].sum()` sie liefert,
sind eine Series mit MultiIndex (<DocLink api="MultiIndex" />): lang und schmal, 13 Zeilen. Für einen
Bericht willst du lieber eine Zeile pro Pflanzung und eine Spalte pro Güteklasse. Genau das macht <DocLink api="Series.unstack" />: Es verschiebt die **letzte Indexebene** in die Spalten.

```python
harvests.groupby(["planting_id", "grade"])["kg"].sum().unstack()
```

Geh es Schritt für Schritt durch. Die ersten Schritte bauen die Series mit MultiIndex, der letzte
löst sie auf:

<StepPlayer code={frames.unstack} start="reshape" />

Das fällt auf:

- Das Ergebnis ist ein DataFrame mit 8 Zeilen (den Pflanzungen) und 3 Spalten, `A`, `B` und `C`.
  Die Werte der verschobenen Ebene werden zu den Spaltenbeschriftungen, sortiert. Die Spalten heißen
  `grade`: Der Name der Ebene bleibt als Name des Spaltenindex erhalten.
- Nur 13 der 24 Zellen haben einen Wert. Eine Kombination, die nicht vorkam, hat keinen Eintrag in
  der Series, die Zelle ist also `NaN`: Pflanzung 1 hat nie ein C geliefert. Wegen der `NaN` sind
  die Spalten `float64`, wie schon vorher.
- Ernte 14 (ohne Güteklasse) fehlt weiterhin. `groupby` hat sie lange vor dem Umformen verworfen.

`NaN` für "nichts geerntet" ist nicht immer, was du willst. `fill_value` füllt die Lücken beim
Auflösen:

```python
harvests.groupby(["planting_id", "grade"])["kg"].sum().unstack(fill_value=0)
```

<StepPlayer code={frames.fill} start="reshape" />

Die Lücken sind jetzt `0.0`; die Spalten bleiben `float64`, weil die Summen Gleitkommazahlen sind.
Mit `size()` statt `sum()` ergibt dasselbe Muster eine **Zähltabelle**, und dort sind die Nullen
ganze Zahlen:

<StepPlayer code={frames.count} start="reshape" />

Nun die Gegenrichtung. <DocLink api="DataFrame.stack" /> verschiebt die Spaltenbeschriftungen als
neue innere Ebene zurück in den Index, aus einer breiten Tabelle wird eine lange Series. Hier kommt
die breite Tabelle von <DocLink api="DataFrame.pivot_table" /> (aus dem vorigen Modul); sie
hat dieselbe Form wie die aufgelöste Tabelle oben.

```python
harvests.pivot_table(index="planting_id", columns="grade", values="kg", aggfunc="sum").stack()
```

<StepPlayer code={frames.stack} start="reshape" />

Beachte, dass das Ergebnis 24 Zeilen hat, eine pro Zelle, **einschließlich der `NaN`-Zellen**:
`stack` wirft leere Kombinationen nicht weg. Um genau die 13 Paare zurückzubekommen, die vorkamen,
entfernst du sie mit <DocLink api="Series.dropna" />: `.stack().dropna()`. Das Ergebnis ist wieder
eine Series mit MultiIndex, dessen Ebenen `planting_id` und `grade` heißen.

Jetzt in echtem pandas:

<PythonPanel code={examples.roundtrip} />

`table.columns` zeigt die drei Beschriftungen und den Namen `grade`. `table.stack()` hat 24 Zeilen,
und nach `dropna()` sind die 13 Werte des ursprünglichen `per_grade` wieder da, in derselben
Reihenfolge.

<TryThis>

- Löse eine andere Ebene auf: `per_grade.unstack(0)` (oder `unstack("planting_id")`) legt die
  Pflanzungen in die Spalten. Das Ergebnis hat 3 Zeilen (die Güteklassen) und 8 Spalten.
- Löse mit `fill_value=0` auf und rechne `.sum()`: Die Spaltensummen sind A 45.5, B 85.9, C 13.3. Mit
  `NaN` sind sie gleich, weil `sum` `NaN` überspringt.
- Zähle statt zu summieren: `harvests.groupby(["planting_id", "grade"]).size().unstack(fill_value=0)`.
  Pflanzung 3 hat 2 A-Ernten.
- `unstack` funktioniert auch bei einem DataFrame mit MultiIndex, siehe
  <DocLink api="DataFrame.unstack" />: Es fügt die Ebene als neue innere Ebene der Spaltenbeschriftungen
  hinzu, die Spalten werden also zu einem MultiIndex.
- Unstack braucht eindeutige Labels: `harvests.set_index(["planting_id", "grade"])["kg"].unstack()` löst
  `ValueError: Index contains duplicate entries, cannot reshape` aus, weil Pflanzung 3 zwei A-Ernten hat. Nach
  `groupby(...).sum()` kommt jedes Paar nur einmal vor.
- Nimm das Modul als dritte Ebene dazu (lade auch `plantings`): `harvests.merge(plantings, on="planting_id").groupby(["module_id", "planting_id", "grade"])["kg"].sum()`
  hat 13 Werte. `unstack()` verschiebt weiterhin nur die letzte Ebene (`grade`) und ergibt 8 Zeilen mit
  zweistufigem Zeilenindex; `unstack("planting_id")` verschiebt stattdessen die mittlere.

</TryThis>

## Eine flache Tabelle für den Bericht

Die entstapelte Tabelle hat `planting_id` noch als Index und den Namen `grade` am Spaltenindex. Um sie als
einfache Tabelle weiterzugeben, mit `planting_id` als Spalte, rufst du <DocLink api="DataFrame.reset_index" />
auf. Der Name `grade` bleibt an den Spalten hängen und steht in der Kopfzeile. Entferne ihn
mit <DocLink api="DataFrame.rename_axis" /> und `columns=None`:

<PythonPanel code={examples.flat} />

Das fällt auf:

- Nach `reset_index()` heißen die Spalten `planting_id`, `A`, `B`, `C`, und der Index ist ein einfaches 0 bis 7.
  Der Name `grade` hängt noch am Spaltenindex und steht am Anfang der Kopfzeile.
- `rename_axis(columns=None)` entfernt nur diesen Namen. Die Werte ändern sich nicht, die Reihenfolge der
  Spalten auch nicht.
- Die Reihenfolge der beiden Aufrufe ist egal: `rename_axis(columns=None).reset_index()` ergibt dieselbe Tabelle.

**Fazit:** `unstack()` verschiebt die letzte Indexebene in die Spalten (sortiert, benannt nach der
Ebene), `stack()` verschiebt die Spalten zurück in eine innere Indexebene. Eine Kombination, die nie
vorkam, wird beim Auflösen zu `NaN`; `fill_value` füllt sie. `stack()` behält `NaN`-Zellen, mit
`.dropna()` bekommst du nur die vorgekommenen Kombinationen zurück. Für einen flachen Bericht folgen
`reset_index()` und `rename_axis(columns=None)`.
