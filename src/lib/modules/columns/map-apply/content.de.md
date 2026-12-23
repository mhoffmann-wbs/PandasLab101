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

Ernten werden mit `A`, `B` oder `C` bewertet. Für einen Qualitätswert willst du Zahlen: 3 Punkte für
ein A, 2 für ein B, 1 für ein C. Das ist ein **Nachschlagen**: Jeder Wert wird durch einen anderen aus
einer Tabelle ersetzt.

Das macht <DocLink api="Series.map" /> mit einem Dict: `harvests["grade"].map({"A": 3, "B": 2, "C": 1})`.
Für jeden Wert sucht pandas den Schlüssel und gibt den passenden Wert zurück.

<StepPlayer code={frames.grades} start="compute" />

Ernte 14 wurde noch nicht bewertet, ihre Güteklasse ist also `NaN`. `NaN` ist kein Schlüssel des Dicts, und
**ein Wert, der kein Schlüssel ist, wird zu `NaN`**. Dadurch wird das ganze Ergebnis `float64`: Eine
`int64`-Spalte kann keinen fehlenden Wert enthalten, aus 3, 2, 1 werden also 3.0, 2.0, 1.0.

Das allgemeine Werkzeug ist <DocLink api="Series.apply" />: Es ruft eine Python-Funktion **einmal pro
Wert** auf. `harvests["kg"].apply(lambda kg: kg * 2)` funktioniert, und ebenso jede Funktion, die du
selbst schreibst, mit `if`, `else` und allem, was Python erlaubt.

<PythonPanel code={examples.grades} />

Der erste Block zeigt die letzten vier Punktwerte: 2.0, 1.0, `NaN` für Ernte 14, 3.0, dazu den dtype
`float64`. Der zweite gibt `True` aus: `apply` mit `kg * 2` liefert genau das, was
`harvests["kg"] * 2` liefert. Der dritte sortiert jede Ernte mit einer eigenen Funktion in `small`
(11) oder `big` (4) ein.

Weil beide Varianten übereinstimmen, nimm die schnellere. `apply` führt Python-Code Zeile für Zeile
aus und ist bei großen Tabellen deshalb viel langsamer als ein vektorisierter Ausdruck, den pandas in
kompiliertem Code ausführt. Nimm `apply`, wenn es keinen vektorisierten Weg gibt, und Arithmetik,
Vergleiche, `.str`, `map` oder `where`, wenn es einen gibt. Im letzten Beispiel wäre die
vektorisierte Version `np.where(harvests["kg"] > 10, "big", "small")`.

## Eine Series als Nachschlagetabelle

Ein Dict ist nicht die einzige Nachschlagetabelle. `map` nimmt auch eine Series und schlägt jeden Wert
in deren **Index** nach. Die Tabelle `modules` enthält die Grundfläche jedes Moduls. Mit `module_id`
als Index wird die Spalte `area_m2` zu einem Nachschlagen von Modulcode zu Fläche.

<PythonPanel code={examples.lookup} />

Jede der 30 Messungen findet ihr Modul, also hat `area_m2` keine Lücken, und die Spalte ist `float64`
wie die Spalte, aus der sie stammt. Ein Code, der nicht im Index steht, ergäbe `NaN`, wie bei einem
Dict. Die letzte Zeile gibt `True` aus: `map(area)` und `map(area.to_dict())` liefern dasselbe.

<TryThis>

- Lass `"C"` im Dict weg: `harvests["grade"].map({"A": 3, "B": 2})`. Die Ernten 11 und 13 werden
  ebenfalls `NaN`, es fehlen also 3 Werte.
- Mach aus der Güteklasse Text: `harvests["grade"].map({"A": "excellent", "B": "good", "C": "fair"})`.
- Ersetze das Dict durch eine Funktion: `harvests["grade"].map(lambda g: g.lower())` löst einen
  `AttributeError` aus, weil die fehlende Güteklasse ein Float ist. Welche Lösung würdest du wählen?
- Rufe <DocLink api="DataFrame.apply" /> mit `axis=1` auf, um eine Funktion einmal pro **Zeile**
  auszuführen: `harvests.apply(lambda row: row["kg"] * 2, axis=1)`. Das Ergebnis ist wieder gleich
  `harvests["kg"] * 2`, aber für jede Zeile entsteht ein Python-Objekt, und das ist der langsamste Weg.

</TryThis>

<SqlCompare pair={sql.points}>

`map` mit einem Dict ist ein `CASE`, das eine Spalte mit mehreren Werten vergleicht. Ohne `ELSE`
bekommt ein Wert, der nicht aufgeführt ist, `NULL`, so wie `map` `NaN` liefert: Ernte 14 hat in
beiden keine Güteklasse und keine Punkte. Zu `apply` mit deiner eigenen Python-Funktion gibt es kein
SQL-Gegenstück; dort schreibst du die Logik als Ausdruck.

</SqlCompare>

**Fazit:** `map` mit einem Dict ist ein Nachschlagen, und ein Wert ohne Schlüssel wird zu `NaN`.
`apply` ruft pro Wert eine Funktion auf und kann alles, aber wo du dasselbe vektorisiert schreiben
kannst, tu es: Das Ergebnis ist gleich und der Code viel schneller.
