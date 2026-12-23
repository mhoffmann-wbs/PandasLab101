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

Die Küche will wissen, wie viele kg jeder Güteklasse pro Pflanzung geerntet wurden. Ein
Schlüssel reicht dafür nicht: `groupby("planting_id")` vermischt die Güteklassen, `groupby("grade")`
vermischt die Pflanzungen. Gib eine **Liste von Schlüsseln** an, und jede vorkommende Kombination
wird zu einer eigenen Gruppe.

```python
harvests.groupby(["planting_id", "grade"])["kg"].sum()
```

Geh es Schritt für Schritt bis zum Ergebnis durch:

<StepPlayer code={frames.sum} start="result" />

Vier Dinge fallen auf:

- Pflanzung 1 mit Güteklasse A ist eine Gruppe, Pflanzung 1 mit Güteklasse B eine andere. Es gibt 13 Gruppen,
  eine pro Kombination, die **vorkommt**: Pflanzung 5 lieferte nie eine A, also gibt es dafür keine
  Zeile.
- Die Gruppen sind nach dem ersten Schlüssel sortiert, dann nach dem zweiten: erst `planting_id`,
  dann `grade`.
- Das Ergebnis hat einen **MultiIndex** (<DocLink api="MultiIndex" />): eine Indexebene pro
  Schlüssel. pandas druckt ein wiederholtes äußeres Label nur einmal und lässt die Zellen darunter
  leer. Pflanzung 3 hat zwei A-Ernten, 9.6 und 8.4 kg, die in einer Zeile zu 18.0 summiert werden.
- Ernte 14 (Pflanzung 8) hat noch keine Güteklasse. Ein fehlender Schlüssel legt eine Zeile in keine
  Gruppe, ihre 1.9 kg fehlen also im Ergebnis. Pflanzung 8 zeigt nur die bewerteten 2.4 kg.

Die Schlüssel sind jetzt Indexebenen, keine Spalten. Oft willst du sie als normale Spalten
zurückhaben, um das Ergebnis zu filtern, zu verbinden oder zu exportieren. Es gibt zwei Wege zu
einer flachen Tabelle:

- Danach verschiebt <DocLink api="Series.reset_index" /> jede Indexebene zurück in eine Spalte und
  nummeriert die Zeilen 0, 1, 2 und so weiter. Aus der Series wird ein DataFrame.
- `as_index=False` in <DocLink api="DataFrame.groupby" /> macht dasselbe schon beim Gruppieren.

<StepPlayer code={frames.flat} start="result" />

Beide liefern dieselbe Tabelle: die Spalten `planting_id`, `grade` und `kg` und einen einfachen
Index von 0 bis 12.

Jetzt in echtem pandas:

<PythonPanel code={examples.grades} />

Die ausgegebenen `index.names` sind `['planting_id', 'grade']`: Jede Ebene hat einen Namen, vom
jeweiligen Schlüssel übernommen. Die letzte Ausgabe ist die flache Version, erzeugt mit
`reset_index()`.

<TryThis>

- Wähle eine Gruppe aus dem MultiIndex mit einem Tupel: `per_grade.loc[(3, "A")]` liefert 18.0. Ein
  einzelnes Label, `per_grade.loc[3]`, liefert alle Güteklassen von Pflanzung 3 als Series.
- Gruppiere mit `as_index=False` und vergleiche: `harvests.groupby(["planting_id", "grade"],
as_index=False)["kg"].sum()`. Ist das Ergebnis gleich `per_grade.reset_index()`?
- Vertausche die Schlüssel: `groupby(["grade", "planting_id"])`. Die Gruppen bleiben dieselben, sind
  aber jetzt zuerst nach Güteklasse sortiert.
- Füge `dropna=False` zu `groupby` hinzu. Es erscheint eine Gruppe `(8, NaN)` mit 1.9 kg.

</TryThis>

## Einen Schlüssel auf die Spalten verteilen

Eine Tabelle mit einer Zeile für jede Kombination ist lang. Für einen Bericht willst du sie oft
breit: eine Zeile pro Pflanzung und eine Spalte pro Güteklasse. Das ist ein anderes Thema, Umformen,
und kommt in Kapitel 8; hier eine Vorschau mit <DocLink api="Series.unstack" />. Es nimmt die
innerste Indexebene und macht ihre Werte zu Spalten:

<PythonPanel code={examples.wide} />

Die äußere Ebene, `planting_id`, bleibt der Index; die innere, `grade`, wird zu den Spalten `A`, `B`
und `C`. Die Tabelle hat 8 Zeilen und 3 Spalten, das sind 24 Zellen für 13 Gruppen. Die 11
Kombinationen, die nie vorkamen, sind `NaN`: Pflanzung 5 hat zum Beispiel nur ein B geliefert.

<TryThis>

- Ergänze `fill_value=0` bei `unstack()`. Wohin sind die `NaN`-Zellen verschwunden?
- Benenne mehrere Ergebnisse für zwei Schlüssel auf einmal:
  `harvests.groupby(["planting_id", "grade"]).agg(total=("kg", "sum"), n=("kg", "size"))`. Wie
  groß sind Summe und Anzahl für Pflanzung 3 und Güteklasse A?

</TryThis>

<SqlCompare pair={sql.grades}>

`GROUP BY planting_id, grade` ist die Liste der Schlüssel, `SUM(kg)` die Aggregation. SQL kennt
keinen Index, die Schlüssel sind von Anfang an Spalten, wie bei `as_index=False` in pandas. Das
`WHERE` braucht es für dasselbe Ergebnis: Das `GROUP BY` von SQL behält `NULL` als eigene Gruppe,
ohne `WHERE` gäbe es also eine zusätzliche Zeile für Pflanzung 8 mit der Güteklasse `NULL`. pandas
verwirft fehlende Schlüssel standardmäßig (`dropna=True`).

</SqlCompare>

**Fazit:** `groupby(["a", "b"])` bildet eine Gruppe pro vorkommender Kombination der Schlüssel und
liefert ein Ergebnis mit MultiIndex, sortiert nach `a`, dann nach `b`. `reset_index()` oder
`as_index=False` macht die Schlüssel wieder zu Spalten, und `unstack()` verteilt den letzten Schlüssel auf die
Spalten. Zeilen mit fehlendem Schlüssel gehören zu
keiner Gruppe.
