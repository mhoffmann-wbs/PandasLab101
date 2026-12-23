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

Du willst eine Tabelle mit den geernteten Kilogramm pro Pflanzung, mit einer Spalte je Güteklasse.
Das `pivot` aus dem vorigen Modul kann das nicht: Pflanzung 3 hat zwei A-Ernten, und `pivot`
wirft bei einem Paar, das doppelt vorkommt, einen `ValueError`. <DocLink api="DataFrame.pivot_table" /> ist ein `pivot`, das aggregiert: Es fasst zuerst alle
Zeilen mit demselben Paar (Index, Spalte) mit `aggfunc` zusammen und verteilt das Ergebnis dann.

```python
harvests.pivot_table(index="planting_id", columns="grade", values="kg", aggfunc="sum")
```

Geh es Schritt für Schritt durch. Die Zeilen werden nach dem Paar (`planting_id`, `grade`)
gruppiert, `kg` wird pro Paar summiert, und die zweite Indexebene `grade` wandert in die Spalten.

<StepPlayer code={frames.kg} start="reshape" />

Das fällt auf:

- Pflanzung 3 hat jetzt `18.0` unter `A`: Die zwei A-Ernten mit 9.6 und 8.4 kg wurden addiert.
  Der Standardwert von `aggfunc` ist `"mean"`; ohne `aggfunc="sum"` stünde in derselben Zelle `9.0`.
  Sag also, was du meinst.
- Paare, die nie vorkamen, sind `NaN`: Pflanzung 1 hat keine C-Ernte. Wegen der `NaN` sind alle
  Spalten `float64`.
- Die Ernte ohne Güteklasse (Ernte 14, Pflanzung 8, 1.9 kg) fehlt. Ein `NaN`-Schlüssel fällt weg,
  wie bei `groupby`; die Tabelle ergibt also 144.7 kg und nicht die 146.6 kg aus `harvests`.
- `pivot_table` ist dasselbe wie `harvests.groupby(["planting_id", "grade"])["kg"].sum().unstack()`:
  ein `groupby` über zwei Schlüssel, dann `unstack` für den zweiten. Nimm, was dir lesbarer
  erscheint.

Eine Zelle, die nie gefüllt wurde, ist nicht dasselbe wie eine Zelle mit null. Wenn null die
ehrliche Antwort ist, sag es mit `fill_value`:

```python
harvests.pivot_table(index="planting_id", columns="grade", values="kg", aggfunc="sum", fill_value=0)
```

<StepPlayer code={frames.filled} start="reshape" />

Jetzt in echtem pandas, zusammen mit <DocLink api="crosstab" />, das zählt, wie oft jedes Paar
vorkommt:

<PythonPanel code={examples.kg} />

Aus den `NaN`-Zellen sind `0.0` geworden, und die Spalten sind weiterhin `float64`, weil die
Summen Dezimalzahlen sind. `pd.crosstab(harvests["planting_id"], harvests["grade"])` nimmt statt
einer Tabelle die beiden Spalten selbst und zählt die Paare: eine `int64`-Tabelle mit `0`, wo ein
Paar nie vorkam. Auch hier fehlt die Ernte ohne Güteklasse. Lies die Tabellen zuerst mit <DocLink api="read_csv" /> ein, wie im Panel oben.

<TryThis>

- Entferne `aggfunc="sum"` und sieh dir Pflanzung 3, Güteklasse A an: Der Mittelwert ist `9.0`.
- Zähle statt zu summieren: `values="harvest_id", aggfunc="count", fill_value=0` ergibt dieselbe
  Tabelle wie `crosstab`, wieder `int64`.
- Pro Modul statt pro Pflanzung:
  `harvests.merge(plantings, on="planting_id").pivot_table(index="module_id", columns="grade", values="kg", aggfunc="sum", fill_value=0)`
  hat fünf Zeilen; Tycho (`TYC`) hat nur B, 41.0 kg.
- Mit `margins=True` kommen eine Zeile und eine Spalte `All` dazu. Die Gesamtsumme ist 144.7.

</TryThis>

## Mehrere Zahlen pro Zelle

`aggfunc` nimmt auch eine **Liste**. Verbinde die Ernten mit ihren Pflanzungen und frag nach Summe, Anzahl
und größter Ernte pro Modul in einer Tabelle:

<PythonPanel code={examples.stats} />

Das fällt auf:

- Die Spalten sind ein **MultiIndex** mit zwei Ebenen: oben die Funktion (`sum`, `count`, `max`), darunter
  die Wertspalte `kg`. Eine Liste mehrerer Funktionen fügt die Funktion immer als Ebene hinzu.
- `stats["count"]` wählt eine Funktion und gibt eine Tabelle mit der Spalte `kg` zurück;
  `stats[("sum", "kg")]` wählt eine einzelne Spalte als Series.
- Ohne `columns="grade"` fällt die Ernte ohne Güteklasse nicht heraus: Die fünf Summen ergeben 146.6 kg, die ganze
  Ernte, und `count` zählt 15 Ernten.

<TryThis>

- Gib mit einem Dict jeder Spalte ihre eigene Funktion:
  `values=["kg", "plants"], aggfunc={"kg": "sum", "plants": "max"}` hat die Spalten `kg` und `plants`
  und keine zusätzliche Ebene.
- Benenne die Summenzeile und -spalte mit `margins=True, margins_name="total"` statt `All`.
- Nimm zwei Zeilenschlüssel, `index=["module_id", "planting_id"]`, zusammen mit `columns="grade"` und
  `fill_value=0`: 8 Zeilen, eine pro Pflanzung, mit dem Modul als äußerer Zeilenebene.
- Zeig Anteile statt Anzahlen: `pd.crosstab(merged["module_id"], merged["grade"], normalize="index")` lässt
  jede Zeile zu 1 summieren. Tycho hat 1.0 unter `B`.

</TryThis>

<SqlCompare pair={sql.kg}>

SQL hat kein Pivot-Schlüsselwort, das alle Datenbanken teilen. Die portable Form ist die **bedingte
Aggregation**: ein `SUM(CASE WHEN … END)` pro Spalte und `GROUP BY` auf den Index. Ein `CASE` ohne
`ELSE` liefert `NULL`, das `SUM` überspringt; ein Paar, das nie vorkam, ist also `NULL`, so wie
pandas `NaN` hat. Der Unterschied: Die Spalten stehen fest in der Abfrage, du musst die
Güteklassen im Voraus kennen, während `pivot_table` sie in den Daten findet.

</SqlCompare>

**Fazit:** `pivot_table` ist `pivot` plus eine Aggregation, doppelte Paare sind also kein Problem.
Gib `aggfunc` an (Standard ist `"mean"`), rechne mit `NaN` für Paare, die nie vorkamen, und
setze `fill_value`, wenn null die richtige Antwort ist. Zeilen mit einem `NaN`-Schlüssel fallen
weg. Für reine Paarzählungen ist `crosstab` die Abkürzung.
