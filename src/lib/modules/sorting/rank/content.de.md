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

Sortieren sagt dir die Reihenfolge, aber nicht den Platz. Die Botaniker wollen eine Spalte „place“:
1 für die größte Ernte, 2 für die nächste und so weiter. <DocLink api="Series.rank" /> berechnet sie,
und mit `ascending=False` bekommt der größte Wert Platz 1.

```python
harvests["kg"].rank(method="min", ascending=False)
```

Das Ergebnis ist eine neue Spalte neben der ursprünglichen, in der ursprünglichen Zeilenreihenfolge,
du kannst sie also mit <DocLink api="DataFrame.assign" /> anhängen. Geh es Schritt für Schritt durch:
die Tabelle, dann die neue Spalte `place`.

<StepPlayer code={frames.place} start="compute" />

Die Ernten 4 und 11 wiegen beide 8.4 kg, welchen Platz bekommen sie? Das entscheidet `method`. Hier,
von der größten an gerechnet, mit den beiden gleichen Werten auf den Plätzen 6 und 7:

| method                 | die beiden 8.4 bekommen | der nächste Wert bekommt |
| ---------------------- | ----------------------- | ------------------------ |
| `"average"` (Standard) | 6.5 und 6.5             | 8                        |
| `"min"`                | 6 und 6                 | 8                        |
| `"max"`                | 7 und 7                 | 8                        |
| `"dense"`              | 6 und 6                 | 7                        |
| `"first"`              | 6 und 7                 | 8                        |

`"min"` ist die Sportwertung: zweimal Silber, dann wird Bronze übersprungen. `"dense"` überspringt
keinen Platz. `"first"` löst den Gleichstand nach der Reihenfolge des Auftretens auf, jeder Platz
wird also genau einmal vergeben.

<PythonPanel code={examples.place} />

Die Tabelle zeigt die acht größten Ernten nach Platz; die beiden 8.4 haben beide 6, die nächste
hat 8. Die letzte Zeile gibt `float64` aus: `rank` liefert immer Floats, auch ohne Gleichstand,
weil `"average"` halbe Plätze ergeben kann.

Fehlende Werte bleiben fehlend: `NaN` rein, `NaN` raus. Willst du sie trotzdem einreihen, setzt
`na_option="top"` sie an den Anfang, `na_option="bottom"` ans Ende. Mit `pct=True` bekommst du den
Platz als Anteil der Zeilen (0 bis 1, das Perzentil) statt als Zahl.

<TryThis>

- Entferne `method="min"` und gib die beiden Zeilen mit 8.4 aus. Welchen Platz bekommen sie?
- Probiere `method="dense"` und `method="first"`. Welche Plätze haben die Ernten 4 und 11?
- Vergib Plätze in der Textspalte: `harvests["grade"].rank()`. Was bekommt Ernte 14, und was bei
  `na_option="top"`?
- Nimm `kg.rank(pct=True)` und sieh dir die größte und die kleinste Ernte an.

</TryThis>

## Plätze innerhalb einer Gruppe

Ein Platz über die ganze Tabelle ist nicht immer, was du willst. Welche Ernte ist die größte jeder
Pflanzung? Dafür brauchst du einen Platz, der für jede Pflanzung wieder bei 1 beginnt. Das
Gruppieren selbst (<DocLink api="DataFrame.groupby" />) ist das Thema des nächsten Kapitels; hier ist
es eine Vorschau. Neu ist nur, dass `rank` innerhalb jeder Gruppe läuft:

<PythonPanel code={examples.inPlanting} />

Die erste Tabelle ist Pflanzung 3 mit ihren drei Ernten: 9.6 kg ist Platz 1, und die beiden Ernten
mit 8.4 kg, 4 und 11, bekommen 2 und 3. Sie liegen gleichauf, und `method="first"` gibt jeder einen
eigenen Platz. Die zweite Tabelle behält die Zeilen mit Platz 1: eine Ernte pro Pflanzung, acht
Zeilen insgesamt. Mit `method="min"` würde ein Gleichstand um Platz 1 zwei Zeilen in diese Tabelle
bringen; `"first"` lässt immer genau eine übrig.

<TryThis>

- Ändere `method="first"` in `method="min"` und vergleiche die Plätze von Pflanzung 3. Was bekommen
  die Ernten 4 und 11 jetzt?
- Nimm `ascending=True` und filtere auf Platz 1: Du bekommst die kleinste Ernte pro Pflanzung. Wie
  viele der acht sind Ernte 14?

</TryThis>

<SqlCompare pair={sql.place}>

Ränge sind in SQL eine Fensterfunktion: `RANK() OVER (ORDER BY kg DESC)`. `RANK()` ist
`method="min"`: Die Ernten 4 und 11 wiegen beide 8.4 kg und teilen sich Platz 6, die nächste ist 8.
`ROW_NUMBER()` kommt `method="first"` nahe. pandas' Standard, `method="average"`, hat keine
Fensterfunktion.

</SqlCompare>

<SqlCompare pair={sql.dense}>

`DENSE_RANK()` ist `method="dense"`: Die beiden 8.4-kg-Ernten teilen sich weiter Platz 6, aber die
nächste Ernte bekommt 7, nicht 8. Kein Platz wird übersprungen, die Plätze zählen also die
verschiedenen Gewichte. Ein Unterschied im Typ: SQL liefert ganze Zahlen, pandas `6.0`, `7.0`, … als
Floats, wie jedes `rank`.

</SqlCompare>

**Fazit:** `rank` macht aus Werten Plätze, als Floats und in der ursprünglichen Zeilenreihenfolge.
`method` entscheidet, was gleiche Werte bekommen, `ascending=False` macht den größten Wert zum
Ersten, und `NaN` bleibt `NaN`, solange du `na_option` nicht setzt. In einem `groupby` beginnen die
Plätze für jede Gruppe neu.
