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

Eine boolesche Maske wählt Zeilen nach einer Bedingung. Manchmal weißt du stattdessen, _wo_ die
Zeilen stehen: „die Zeilen mit den Labels 5 bis 11“, „die ersten drei Zeilen“, „die Temperatur
von Zeile 3“. Dafür hat pandas zwei Indexer, und sie unterscheiden sich in einer Frage: Was
bedeutet die Zahl in den Klammern?

- Das Indexieren mit <DocLink api="DataFrame.loc" /> arbeitet mit **Labels**: den Werten des Index.
- Das Indexieren mit <DocLink api="DataFrame.iloc" /> arbeitet mit **Positionen**: 0 für die erste Zeile, 1 für die
  zweite, wie bei einer Python-Liste.

Bei einer frischen Tabelle sehen beide gleich aus, weil die Labels 0, 1, 2, … den Positionen
entsprechen. Der Unterschied zeigt sich nach einem Filter. Starte deshalb mit der Tabelle der
Messungen über 22 °C. Ihre Labels sind 3 bis 11 und 18 bis 23: 15 Zeilen, Positionen 0 bis 14.

Zuerst nach Label: `.loc[5:11]` auf der gefilterten Tabelle.

<StepPlayer code={frames.byLabel} start="loc" />

Der Slice läuft von Label 5 bis Label 11, und Label 11 ist **eingeschlossen**. Das ergibt 7 Zeilen.
Jetzt dieselben Zahlen als Positionen:

<StepPlayer code={frames.byPosition} start="iloc" />

`.iloc[5:11]` nimmt die Positionen 5 bis 10, und Position 11 ist **ausgeschlossen**, genau wie bei
`mylist[5:11]`. Das ergibt 6 Zeilen, und es sind andere Zeilen: Die Labels 3, 4, 5, 6, 7 belegen
die Positionen 0 bis 4, also ist Position 5 die Zeile mit Label 8.

Zeilen und Spalten passen in einen Aufruf, `df.loc[rows, columns]`: Der erste Teil wählt Zeilen,
der zweite Spalten, als Name, als Liste von Namen oder als Slice von Namen.

<StepPlayer code={frames.rowsAndColumns} start="loc" />

Alle drei in echtem pandas:

<PythonPanel code={examples.pick} />

Die erste Tabelle trägt die Labels 5 bis 11. Die zweite beginnt bei Label 8 und endet bei 19 und
überspringt die Zeilen, die der Filter entfernt hat. Die dritte hat nur zwei Spalten und die Zeilen
3 bis 6.

Halte diese Regeln auseinander:

| Regel                                  | `.loc`      | `.iloc`      |
| -------------------------------------- | ----------- | ------------ |
| wählt nach                             | Label       | Position     |
| Slice `a:b`                            | enthält `b` | ohne `b`     |
| fehlendes Label bzw. fehlende Position | `KeyError`  | `IndexError` |
| Spalten                                | per Name    | per Position |

`.loc` nimmt für die Zeilen auch eine Maske, du kannst also Zeilen eines Filters und Spalten
zusammen wählen: `readings.loc[readings["temp_c"] > 25, ["module_id", "temp_c"]]`.

<TryThis>

- Auf der gefilterten Tabelle löst `hot.loc[0]` einen `KeyError` aus: Es gibt kein Label 0.
  `hot.iloc[0]` funktioniert und liefert die erste Zeile, die mit Label 3.
- `hot.loc[0:3]` schlägt dagegen nicht fehl. Es liefert eine Zeile (Label 3). Bei einem
  sortierten Index braucht ein Slice keine exakten Labels, er nimmt alles zwischen den Grenzen.
- Gib die letzte Zeile mit `readings.iloc[-1]` aus. Negative Positionen zählen vom Ende, wie bei
  Listen.
- Wähle die ersten drei Zeilen und die ersten zwei Spalten mit `readings.iloc[:3, :2]`.
- Führe `readings.loc[readings["temp_c"] > 25, ["module_id", "temp_c"]]` aus. Wie viele Zeilen
  kommen zurück?

</TryThis>

## Listen, Spaltenbereiche und Text-Labels

Ein Label muss keine Zahl sein, und du musst auch keinen Bereich angeben. `.loc` nimmt noch drei
weitere Dinge:

- **Eine Liste von Labels**: `readings.loc[[5, 2, 9]]` liefert genau diese Zeilen, **in der
  Reihenfolge der Liste**. Ein Label, das es nicht gibt, lässt den ganzen Aufruf mit einem
  `KeyError` scheitern.
- **Einen Bereich von Spaltennamen**: `readings.loc[:, "taken_at":"humidity_pct"]`. Das erste `:`
  steht für alle Zeilen, und der Spaltenbereich schließt sein Ende ein, wie der Zeilenbereich.
- **Text-Labels**: Nach <DocLink api="DataFrame.set_index" /> mit `"module_id"` sind die Labels die
  Modul-IDs, und `by_module.loc["KEP"]` liefert alle Zeilen mit diesem Label.

<PythonPanel code={examples.more} />

Die erste Tabelle hat die Zeilen 5, 2 und 9, in dieser Reihenfolge. Die zweite hat drei Spalten,
von `taken_at` bis `humidity_pct`, und kein `reading_id`. Die dritte hat Keplers sechs Zeilen: Ein
Index darf ein Label wiederholen, und ein Label wählt dann alle Zeilen, die es tragen. Weil
`module_id` in den Index gewandert ist, ist es keine Spalte mehr. `.loc["KEP"]` auf einer Tabelle
mit eindeutigem Index würde stattdessen eine einzelne Zeile liefern.

<SqlCompare pair={sql.slice}>

`iloc[5:11]` zählt Positionen: ab Position 5 bis ausschließlich 11. In SQL ist das `OFFSET 5`
(fünf Zeilen überspringen) und `LIMIT 6` (dann sechs nehmen). Positionen ergeben nur in einer festen
Reihenfolge Sinn, darum sortiert die Abfrage zuerst nach `reading_id`. Ein Gegenstück zu `loc` gibt
es in SQL nicht: Ohne Index filterst du mit `WHERE` auf einer Spalte.

</SqlCompare>

**Fazit:** `.loc` wählt nach Label und schließt das Ende eines Slices ein, `.iloc` wählt nach
Position und schließt es aus. Nach einem Filter stimmen beide nicht mehr überein, entscheide dich
also, was du meinst.
