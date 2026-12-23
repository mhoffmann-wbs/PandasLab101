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

Die Küche will das Ernteprotokoll nur der ergiebigen Pflanzungen: derjenigen, die insgesamt mehr als
15 kg geliefert haben. Eine Zeilenmaske kann das nicht entscheiden. Eine einzelne Ernte mit 9.6 kg
weiß nicht, was der Rest ihrer Pflanzung gebracht hat. Die Entscheidung gehört zur ganzen Gruppe und
gilt für alle ihre Zeilen auf einmal.

Dafür ist <DocLink api="api.typing.DataFrameGroupBy.filter" /> da. Du gibst eine Funktion mit;
pandas ruft sie einmal pro Gruppe auf und übergibt ihr die Gruppe als kleinen DataFrame. Liefert die
Funktion `True`, bleiben die Zeilen der Gruppe. Liefert sie `False`, verschwinden alle.

```python
harvests.groupby("planting_id").filter(lambda g: g["kg"].sum() > 15)
```

Geh es Schritt für Schritt durch: die Tabelle, das Aufteilen nach Pflanzung, der Test pro Gruppe, die
Zeilen, die übrig bleiben.

<StepPlayer code={frames.big} start="groupfilter" />

Das fällt auf:

- Die Funktion läuft einmal pro Pflanzung, also achtmal, nicht einmal pro Zeile. Darin ist `g` die
  Ernten dieser Pflanzung mit allen Spalten, `g["kg"].sum()` ist also die Summe der Pflanzung.
- Sie muss genau ein `True` oder `False` zurückgeben. Alles andere, etwa `len(g)`, löst einen
  `TypeError` aus.
- Das Ergebnis ist nicht eine Zeile pro Gruppe. Es sind die ursprünglichen Zeilen mit allen Spalten,
  ihren ursprünglichen Index-Labels und in ursprünglicher Reihenfolge. Hier bleiben 7 von 15 Zeilen,
  aus den Pflanzungen 1, 3, 5 und 6.
- Die Zeilen einer Pflanzung bleiben oder gehen gemeinsam. Ernte 1 (9.6 kg) bleibt, weil Pflanzung 3
  zusammen 26.4 kg bringt. Ernte 5 (5.5 kg) geht, weil Pflanzung 2 nur 10.4 kg erreicht.

Jetzt in echtem pandas:

<PythonPanel code={examples.big} />

Die erste Ausgabe zeigt die Summen pro Pflanzung, also die Zahlen, die die Funktion mit 15
vergleicht. Die Pflanzungen 1 (27.4), 3 (26.4), 5 (41.0) und 6 (22.5) bestehen.

Dieselben Zeilen bekommst du auf einem zweiten Weg: Berechne die Gruppensumme jeder Zeile mit
`transform` (<DocLink api="api.typing.SeriesGroupBy.transform" />) und nimm sie als gewöhnliche Maske,
`harvests[harvests.groupby("planting_id")["kg"].transform("sum") > 15]`. `filter` sagt es in einem
Schritt; die Maske ist praktisch, wenn du die Summe auch als Spalte brauchst.

<TryThis>

- Behalte Pflanzungen, die mindestens zweimal geerntet wurden: `lambda g: len(g) >= 2`. Sechs
  Pflanzungen bestehen, 13 Zeilen. Mit `&gt;= 3` bleibt nur Pflanzung 3.
- Ändere die Schwelle. Bei 10 kg bestehen sechs Pflanzungen (11 Zeilen), bei 25 kg drei (6 Zeilen).
  Pflanzung 2 hat genau 10.4 kg, ist also bei 10 dabei und bei 15 draußen.
- Schreibe die Transform-Maske von oben und vergleiche das Ergebnis mit `big`: `.equals(big)` ist
  `True`.
- Gib statt eines Bools eine Zahl zurück, `lambda g: len(g)`, und lies den `TypeError`.
- Finde die Pflanzungen, die noch eine Ernte ohne Güteklasse haben: `lambda g: g["grade"].isna().any()`.
  Du bekommst die Ernten 8 und 14, beide von Pflanzung 8: Der Filter liefert alle Zeilen einer
  Pflanzung, mit und ohne Güteklasse.
- Filtere auf den Gruppenmittelwert statt auf die Summe: `lambda g: g["kg"].mean() > 12`. Nur die
  Pflanzungen 1, 5 und 6 bestehen (4 Zeilen). Pflanzung 3 hat insgesamt 26.4 kg, aber nur einen
  Mittelwert von 8.8.

</TryThis>

<SqlCompare pair={sql.big}>

In SQL ist der Gruppentest `HAVING`, aber `HAVING` allein liefert eine Zeile pro Pflanzung. Um die
Ernte-Zeilen zurückzubekommen, findet die Unterabfrage die bestehenden Pflanzungen (`GROUP BY
planting_id HAVING SUM(kg) > 15`), und die äußere Abfrage wählt mit `IN` jede Ernte dieser
Pflanzungen aus. pandas erledigt beides in einem Aufruf; `ORDER BY harvest_id` passt nur zur
ursprünglichen Zeilenreihenfolge von pandas.

</SqlCompare>

**Fazit:** `df.groupby("key").filter(func)` ruft `func` einmal pro Gruppe auf und behält alle Zeilen
der Gruppen, für die sie `True` liefert. Das Ergebnis hat die ursprünglichen Zeilen, Spalten, den
Index und die Reihenfolge; nimm es, wenn die Entscheidung über Behalten oder Verwerfen von der
ganzen Gruppe abhängt.
