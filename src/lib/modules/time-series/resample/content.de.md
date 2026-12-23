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

Eine Messung pro Stunde ist zu fein, um eine Woche auf einen Blick zu lesen: allein Kepler hat 165
Zeilen. Du willst eine Zahl pro Tag. Das ist ein `groupby`, dessen Gruppen Zeitfächer statt Werte
sind. <DocLink api="DataFrame.resample" /> macht genau das: Jede Zeile kommt in das Fach, in das
ihre Zeit fällt (ein Tag, sechs Stunden, …), jedes Fach wird **mit seinem Beginn beschriftet**, und
eine Aggregation wie <DocLink api="api.typing.Resampler.mean" /> liefert eine Zeile pro Fach. Die
Tabelle braucht einen Datetime-Index (oder du gibst die Spalte mit `on=` an).

```python
kep.resample("D")["temp_c"].mean()
```

Geh es Schritt für Schritt durch: Die Zeilen werden in Tagesfächer sortiert, dann wird jedes Fach
gemittelt.

<StepPlayer code={frames.daily} start="group" />

Das Ergebnis hat 7 Zeilen für 165 Messungen. Jede trägt Mitternacht ihres Tages als Beschriftung,
`2041-03-08` steht also für den Mittelwert von 2041-03-08 00:00 bis 23:00. Die Regel `"D"` ist ein
Tag, `"6h"` sechs Stunden, `"30min"` eine halbe Stunde. pandas 3 schreibt Stunden mit kleinem `h`:
`"H"` löst einen `ValueError` aus.

Ein Unterschied zu `groupby` ist wichtig. `groupby` kennt nur Gruppen, die in den Daten vorkommen,
`resample` erzeugt dagegen **jedes Fach** zwischen erster und letzter Zeit, auch Fächer ohne eine
einzige Zeile. Der Logger von KEP war am 2041-03-11 von 13:00 bis 15:00 offline, deshalb hat ein
stündliches Resampling drei Fächer ohne Zeilen:

<StepPlayer code={frames.gap} start="aggregate" />

Was ein leeres Fach zeigt, hängt von der Aggregation ab: `mean` ist `NaN` (nichts zu mitteln),
`count` ist 0 und `sum` ist 0.0. Die Lücke versteckt sich nicht mehr zwischen zwei Zeilen, sie ist
eine sichtbare Zeile. Ein `groupby` auf die Stunde hätte sie übersprungen.

Jetzt in echtem pandas:

<PythonPanel code={examples.daily} />

KEPs Woche hat 7 Tagesfächer, und die Tagesmittel schwanken kaum (19.50 bis 19.60 °C). Die Spalte
`count` zeigt, warum 2041-03-11 anders ist: 21 Messungen statt 24, wegen der drei fehlenden
Stunden. In der Stundentabelle sind `count` 0, `mean` `NaN` und `sum` 0.0 für 13:00, 14:00 und
15:00. Die `"6h"`-Fächer beginnen um Mitternacht: 00:00, 06:00, 12:00 und 18:00, in der Woche
28 Stück.

<TryThis>

- Nimm `kep.resample("h")["temp_c"].count()`: 168 Fächer für 165 Zeilen. Vergleiche mit
  `kep.groupby(kep.index.floor("h"))["temp_c"].count()`, das nur 165 Gruppen hat.
- Ersetze `"D"` durch `"6h"` und `.mean()` durch `.max()`. Wie hoch ist die Höchsttemperatur pro
  Tag?
- Hol die Zeit mit `kep.reset_index()` aus dem Index und resample mit
  `.resample("D", on="taken_at")`. Das Ergebnis ist identisch.
- Probiere `resample("H")` und lies die Fehlermeldung: pandas 3 schlägt die Kleinschreibung vor.

</TryThis>

## Ein Zeitfach und ein weiterer Schlüssel

`resample` arbeitet immer nur auf einer Tabelle. Willst du das Tagesmaximum **pro Modul**, könntest du
jedes Modul einzeln resamplen. <DocLink api="Grouper" /> erledigt das in einem `groupby`: Es steht in der
Liste der Schlüssel und sagt „fasse diese Spalte nach Zeit zusammen“, neben einem normalen Schlüssel:

<PythonPanel code={examples.grouper} />

Das Ergebnis hat einen Index mit zwei Ebenen, `module_id` und `taken_at`, und 35 Zeilen: 5 Module mal 7 Tage.
Die Tagesmaxima sind fast konstant (KEP hat an jedem Tag 20.1), außer bei ARI am 2041-03-12 mit 33.1, dem
Heizungsausschlag. `unstack("module_id")` macht die Module zu Spalten. Stellst du den `Grouper` an die erste
Stelle, vertauschen sich die Ebenen des Index. Für ein einzelnes Modul sind die Zahlen dieselben wie bei
`resample("D")`.

Ein Unterschied zu `resample`: Dort entstehen leere Fächer. Hier, in einem `groupby` mit einem weiteren
Schlüssel, nicht: KEP hat 165 Stundengruppen, eine pro vorhandener Zeile, wo `resample("h")` 168 ergab.

<SqlCompare pair={sql.daily}>

In SQL bildest du die Fächer selbst: `date_trunc('day', taken_at)` in PostgreSQL (in SQLite
`datetime(taken_at, 'start of day')`) kürzt jeden Zeitstempel auf seine Mitternacht, und `GROUP BY`
sammelt die Zeilen jedes Tages. Für KEPs Woche ist das Ergebnis gleich, weil jeder Tag Messungen
hat. Der Unterschied zeigt sich in der Lücke: `GROUP BY` bildet nur Gruppen für Zeilen, die es gibt.
Gruppierst du KEPs Stunden von 10:00 bis 18:00 am 2041-03-11, bekommst du 6 Zeilen, mit
`resample("h")` dagegen 9, die drei leeren Stunden eingeschlossen.

</SqlCompare>

**Fazit:** `resample(rule)` sortiert Zeilen nach Zeit in Fächer, beschriftet jedes mit seinem Beginn
und aggregiert es, eine Zeile pro Fach. Anders als `groupby` erzeugt es auch die leeren Fächer:
`count` 0, `mean` `NaN`, `sum` 0.0. Nutze `"D"`, `"6h"`, `"30min"` und `"h"` klein geschrieben.
