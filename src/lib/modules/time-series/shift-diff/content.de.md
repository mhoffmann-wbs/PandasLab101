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

Wie stark hat sich die Temperatur seit der letzten Messung verändert? Dafür muss jede Zeile einen
Blick auf die Zeile davor werfen. Genau das tut <DocLink api="Series.shift" />: Es verschiebt die Werte
um eine Zeile nach unten, sodass jede Zeile den Wert ihrer Vorgängerin neben dem eigenen sieht (die
erste Zeile bekommt `NaN`, davor steht nichts). <DocLink api="Series.diff" /> ist die Abkürzung für die
Subtraktion: `s.diff()` ist `s - s.shift()`, die Änderung gegenüber der Zeile davor.

```python
readings["temp_c"].diff()
```

Geh es Schritt für Schritt durch. Das ist die ganze Tabelle, und darin steckt eine Falle: Das Log
`readings` enthält sechs Messungen pro Modul, ein Modul nach dem anderen.

<StepPlayer code={frames.whole} />

Sieh dir die erste COP-Zeile an. Ihre „Zeile davor“ ist die letzte TYC-Messung, also ein anderes
Modul, und das Ergebnis 2.4 ist keine Änderung von irgendetwas. Dasselbe passiert bei der ersten
KEP-, ARI- und PLA-Zeile. Die Lösung: nur innerhalb eines Moduls vergleichen, also erst gruppieren und
dann die Differenz bilden. Die erste Zeile jedes Moduls hat keine Vorgängerin und wird `NaN`, und das
ist ehrlich.

```python
readings.groupby("module_id")["temp_c"].diff()
```

<StepPlayer code={frames.grouped} start="transform" />

Wie `transform` liefert auch das gruppierte `diff` ein Ergebnis für jede Zeile, in der ursprünglichen
Reihenfolge, es kann also direkt in eine neue Spalte gehen. (<DocLink api="api.typing.SeriesGroupBy.diff" />
gibt es am Gruppenobjekt, `shift` ebenso.)

Jetzt in echtem pandas. Die Ausgabe zeigt die drei Zeilen rund um die Grenze zwischen TYC und COP,
mit der falschen und der richtigen Spalte nebeneinander:

<PythonPanel code={examples.change} />

Das kannst du ablesen:

- Zeile 6, die erste COP-Messung, zeigt in `whole` den Wert `2.4` (24.6 minus TYCs 22.2) und in
  `per_module` ein `NaN`. Überall sonst innerhalb eines Moduls sind beide Spalten gleich.
- Die Version über die ganze Tabelle erfindet an jeder Grenze eine Änderung: 2.4 für COP, -4.8 für KEP,
  6.1 für ARI und -10.6 für PLA, und von den Grenzen ist nur die allererste Zeile der Tabelle `NaN`. Die
  gruppierte Version hat am Anfang aller fünf Module ein `NaN`.
- Platos fehlende Messung um 06:20 kostet zwei Differenzen: die Zeile selbst (nichts zu subtrahieren)
  und die Zeile danach (nichts, wovon man subtrahieren könnte). Darum hat das gruppierte Ergebnis 7
  `NaN` und nicht 5.
- `shift` und `diff` machen aus einer Integer-Spalte `float64`: `reading_id` ist `int64`,
  `reading_id.shift()` ist `float64`, weil der erste Wert `NaN` ist und `NaN` eine Fließkommazahl ist.

Die zweite Anwendung ist, Lücken in einer Zeitreihe zu finden. Auf Datumswerten liefert `diff` Dauern
(eine `timedelta64`-Spalte), und ein <DocLink api="Timedelta" /> lässt sich wie eine Zahl vergleichen.
`readings_week.csv` ist stündlich. Hier die `taken_at`-Spalte von Kepler, differenziert:

<StepPlayer code={frames.gap} />

<PythonPanel code={examples.gaps} />

Kepler hat 165 Zeilen, und bei 163 davon ist `diff` 1 Stunde. Die erste ist `NaT` (not a time, das
`NaN` der Datumswerte), und eine beträgt 4 Stunden: Die Zeile vom 2041-03-11 16:00 folgt auf 12:00,
weil der Logger von 13:00 bis 15:00 offline war. `gap > pd.Timedelta("1h")` ist die Maske, die sie
findet.

<TryThis>

- Gib `readings["temp_c"].shift(-1)` aus. Eine negative Zahl verschiebt die Werte stattdessen nach
  oben: Jede Zeile sieht die nächste Messung.
- Vergleiche `readings["temp_c"].diff(2)` mit dem gruppierten `diff(2)`. Das Argument ist der Abstand
  in Zeilen. Wie viele `NaN` hat das gruppierte?
- Rechne die Kepler-Lücke in Stunden um: `kep["gap"] / pd.Timedelta("1h")` ergibt eine normale Zahl,
  das Maximum ist 4.0.
- Ändere die Schwelle auf `pd.Timedelta("30min")`. Welche Zeilen kommen jetzt durch?

</TryThis>

<SqlCompare pair={sql.change}>

`LAG(temp_c)` ist `shift()`: der Wert der vorigen Zeile innerhalb des Fensters. `PARTITION BY module_id`
ist das `groupby`, die erste Zeile jedes Moduls bekommt also `NULL`, wie `NaN`, und `ORDER BY taken_at`
legt fest, was „vorher“ heißt. SQL hat keine eigene Zeilenreihenfolge, du musst sie immer angeben.
pandas nimmt die Reihenfolge der Tabelle.

</SqlCompare>

**Fazit:** `shift()` verschiebt Werte um eine Zeile nach unten, und `diff()` ist `x - x.shift()`, die
Änderung gegenüber der Zeile davor. Bei einer Tabelle mit mehreren Einheiten nimmst du
`groupby(...)[col].diff()`, sonst wird die erste Zeile jeder Einheit mit der letzten Zeile der
darüberliegenden verglichen. Auf Zeitstempeln liefert `diff()` Dauern, und ein Vergleich mit
`pd.Timedelta` findet die Lücken.
