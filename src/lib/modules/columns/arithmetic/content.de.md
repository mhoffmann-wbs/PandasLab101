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

Die Missionskontrolle auf der Erde liest den Gewächshausbericht in Fahrenheit. Die Umrechnung ist
`°C × 1,8 + 32`. Du könntest über die 30 Messungen laufen und sie einzeln umrechnen. In pandas
schreibst du die Formel einmal hin, mit der Spalte darin, und sie gilt für jede Zeile.

`readings["temp_c"] * 1.8 + 32` multipliziert jeden Wert mit 1,8 und addiert dann 32 zu jedem
Ergebnis. Heraus kommt eine neue Series mit demselben Index wie die Tabelle. An `readings` ändert
sich nichts.

<StepPlayer code={frames.fahrenheit} start="compute" />

Schau dir Zeile 26 an (Plato, 06:20). Sein Sensor ist ausgefallen, deshalb ist `temp_c` dort `NaN`.
Fehlender Wert rein heißt fehlender Wert raus: `NaN * 1.8 + 32` ist wieder `NaN`. Die Rechnung
bricht weder ab noch überspringt sie die Zeile.

Zwei Spalten werden **zeilenweise** verrechnet, zugeordnet über den Index. Die Temperaturspanne, die
eine Pflanze mag, ist `crops["temp_max_c"] - crops["temp_min_c"]`: pro Zeile das Maximum minus das
Minimum derselben Zeile.

<StepPlayer code={frames.span} start="compute" />

Jetzt in echtem pandas:

<PythonPanel code={examples.fahrenheit} />

Der erste Block zeigt die Fahrenheit-Werte der ersten vier Zeilen, danach den von Zeile 26: `nan`.
Der zweite Block ist die Spanne pro Pflanze: 6.0, 6.0, 7.0, 8.0 und der dtype `float64`.

Der Operator `/` liefert immer `float64`, auch wenn die Division aufgeht. `plantings["plants"]` ist
`int64`, aber durch 2 geteilt kommen Floats heraus: 12.0, 15.0, 30.0. Willst du ganze Zahlen, nimm
`//`.

Die letzte Ausgabe rundet die Fahrenheit-Werte mit <DocLink api="Series.round" />: `.round(1)`
behält eine Nachkommastelle. Aus 71.24 wird 71.2, aus 71.96 wird 72.0. Mehr zu Operatoren und
Ausrichtung steht im Guide <DocLink guide="basics" />.

<TryThis>

- Rechne in Kelvin um: `readings["temp_c"] + 273.15`. Was kommt für Zeile 26 heraus?
- Vertausche die beiden Spalten bei der Spanne: `crops["temp_min_c"] - crops["temp_max_c"]`. Es
  erscheinen dieselben Zahlen, mit Minus davor.
- Führe `pd.Series([0.5, 1.5, 2.5, 3.5]).round()` aus. Du bekommst 0, 2, 2, 4 und nicht 1, 2, 3, 4:
  NumPy rundet einen Gleichstand zur nächsten geraden Zahl.
- Probiere `plantings["plants"] // 2`. Welchen dtype bekommst du?
- Rechne CO2 von ppm in Prozent um mit `readings["co2_ppm"] / 10_000`. Der erste Wert ist 0.0832, und
  Zeile 16, Keplers fehlendes CO2, bleibt `NaN`.

</TryThis>

<SqlCompare pair={sql.fahrenheit}>

Rechnen mit Spalten ist ein Ausdruck nach `SELECT`, für jede Zeile berechnet. Ein `NULL` ergibt
`NULL`, wie `NaN` in pandas. Die Namen unterscheiden sich: pandas behält am Ergebnis den Namen
`temp_c`, ein Ausdruck hat in SQL
keinen richtigen Namen, also gibt `AS` ihm einen. Eine
Falle: In PostgreSQL und SQLite schneidet die Division zweier ganzer Zahlen die Nachkommastellen ab,
während pandas' `/` immer eine Gleitkommazahl liefert.

</SqlCompare>

**Fazit:** Ein Rechenausdruck auf einer Spalte gilt für alle Zeilen auf einmal. `NaN` bleibt `NaN`,
zwei Spalten werden zeilenweise verrechnet, und `/` liefert immer Floats.
