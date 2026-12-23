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

Eine einzelne Temperaturmessung rauscht. Um den Trend zu sehen, mittelst du jede Messung mit ihren
Nachbarn, und die Nachbarschaft wandert mit der Zeile mit: ein **gleitendes
Fenster**. <DocLink api="Series.rolling" /> baut dieses Fenster, und eine Kennzahl
wie <DocLink api="api.typing.Rolling.mean" /> fasst es zu einem Wert pro Zeile zusammen.

```python
readings.query("module_id == 'TYC'")["temp_c"].rolling(3).mean()
```

Jede Zeile bekommt den Mittelwert aus sich selbst und den zwei Zeilen darüber. Geh es Schritt für
Schritt durch und verschieb das Fenster mit den Pfeilen unter der Tabelle Zeile für Zeile.

<StepPlayer code={frames.tyc} start="window" />

Zwei Dinge fallen auf:

- Die ersten beiden Zeilen sind `NaN`. Ein Fenster der Größe 3 braucht 3 Werte (`min_periods` ist
  standardmäßig die Fenstergröße), und Zeile 0 und 1 haben nur einen und zwei. Mit
  `min_periods=1` bekommst du den Mittelwert über die vorhandenen Zeilen.
- Das Ergebnis ist so lang wie die Eingabe und behält den Index, wie bei `transform`. Das Fenster
  schaut nur zurück: Zeile 2 ist der Mittelwert der Zeilen 0 bis 2, nichts aus der Zukunft fließt
  ein.

<PythonPanel code={examples.window} />

Mit `rolling(3)` liegt die Tycho-Temperatur in Zeile 2 bei 21.7 und in Zeile 5 bei 22.23. Mit
`min_periods=1` ist die erste Zeile einfach ihr eigener Wert, 21.8, und die zweite der Mittelwert
aus zwei Werten, 21.7.

## Ausreißer: Mittelwert oder Median

Gleitende Mittelwerte reagieren auf jeden Wert im Fenster, auch auf einen falschen. Am 12. März um
03:00 sprang die Heizung in Aristarchus in der stündlichen Woche auf 33.1 °C. Ein **zentriertes**
Fenster, `rolling(5, center=True)`, hat zwei Zeilen auf jeder Seite der aktuellen.
Vergleiche <DocLink api="api.typing.Rolling.mean" /> mit <DocLink api="api.typing.Rolling.median" />:

<StepPlayer code={frames.median} start="window" />

<PythonPanel code={examples.spike} />

Der Mittelwert verschmiert den Ausreißer über fünf Stunden: Jedes Fenster von 01:00 bis 05:00
enthält ihn, und die Mittelwerte von 01:00 bis 04:00 liegen alle bei mindestens 26.9, obwohl keine
andere Messung von 00:00 bis 05:00 über 25.5 liegt. Der Median ignoriert ihn: Um 03:00 ist er 25.5,
ein wirklich gemessener Wert, und die fünf Mediane bleiben zwischen 25.4 und 26.6. An den Rändern
der Tabelle ist ein zentriertes Fenster unvollständig, die ersten zwei und die letzten zwei Zeilen
sind deshalb `NaN`.

## Fenster in Zeit

`rolling(3)` zählt **Zeilen** und nimmt dabei an, dass es pro Zeitschritt eine Zeile gibt. Hat der
Logger eine Lücke, stimmt das nicht mehr. Auf einem `DatetimeIndex` lässt ein Text wie `"3h"` das
Fenster die letzten drei Stunden abdecken, egal wie viele Zeilen darin liegen. Keplers Logger war am 11. März von 13:00 bis 15:00 offline:

<StepPlayer code={frames.gap} start="window" />

<PythonPanel code={examples.gap} />

Um 16:00 reicht das 3-Zeilen-Fenster über die Lücke hinweg bis 11:00 und 12:00 zurück, der
„3-Stunden-Mittelwert“ mittelt also stillschweigend über fünf Stunden: 19.9. Das `"3h"`-Fenster um
16:00 enthält nur die Messung von 16:00 selbst (`n_in_3h` ist 1.0) und ergibt 19.6. Wo ein Fenster
zu wenige Zeilen hat, siehst du das mit <DocLink api="api.typing.Rolling.count" />. Ein Zeitfenster
braucht einen sortierten `DatetimeIndex` (oder `on="taken_at"`).

<TryThis>

- Füge dem Tycho-`rolling(3).mean()` `center=True` hinzu. Welche Zeilen sind jetzt `NaN`?
- Nimm `rolling(3).median()` auf der Tycho-Reihe und vergleiche mit dem Mittelwert: In Zeile 3 ist
  der Median 21.7 und der Mittelwert 21.83.
- Mach das Fenster um den Ausreißer breiter, `rolling(7, center=True).median()`: Ist der Median um
  03:00 immer noch 25.5?
- Nimm `rolling("6h").count()` auf Keplers Reihe aus dem Beispiel: Wie viele Zeilen enthält das
  Fenster um 16:00?

</TryThis>

<SqlCompare pair={sql.moving}>

Der Rahmen einer Fensterfunktion ist dieselbe Idee: `ROWS BETWEEN 2 PRECEDING AND CURRENT ROW` ist
das Fenster aus 3 Zeilen, und `ORDER BY taken_at` sortiert sie. `PARTITION BY module_id` startet das
Fenster für jedes Modul neu, so wie du in pandas vor `rolling` ein `groupby` setzen würdest. Der
Rahmen enthält immer die vorhandenen Zeilen und entspricht damit `min_periods=1`: Die erste Zeile
mittelt nur sich selbst.

</SqlCompare>

**Fazit:** `rolling(n)` gibt jeder Zeile eine Kennzahl über ein gleitendes Fenster von Zeilen, und
die ersten Zeilen sind `NaN`, bis das Fenster voll ist (außer du setzt `min_periods`). Nimm den
Median, um Ausreißer draußen zu halten, `center=True`, um in beide Richtungen zu schauen, und ein
Zeitfenster wie `"3h"`, wenn die Zeilen nicht gleichmäßig verteilt sind.
