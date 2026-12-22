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
- Ranke die Textspalte: `harvests["grade"].rank()`. Was bekommt Ernte 14, und was bei
  `na_option="top"`?
- Nimm `kg.rank(pct=True)` und sieh dir die größte und die kleinste Ernte an.

</TryThis>

<SqlCompare pair={sql.place}>

Ränge sind in SQL eine Fensterfunktion: `RANK() OVER (ORDER BY kg DESC)`. `RANK()` ist
`method="min"`: Die Ernten 4 und 11 wiegen beide 8,4 kg und teilen sich Platz 6, die nächste ist 8.
`DENSE_RANK()` ist `method="dense"`, `ROW_NUMBER()` kommt `method="first"` nahe. pandas' Standard,
`method="average"`, hat keine Fensterfunktion.

</SqlCompare>

**Fazit:** `rank` macht aus Werten Plätze, als Floats und in der ursprünglichen Zeilenreihenfolge.
`method` entscheidet, was gleiche Werte bekommen, `ascending=False` macht den größten Wert zum
Ersten, und `NaN` bleibt `NaN`, solange du `na_option` nicht setzt.
