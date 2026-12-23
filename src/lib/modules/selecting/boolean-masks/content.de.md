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

Die Botanikerinnen und Botaniker wollen wissen, wann ein Anbaumodul wärmer als 22 °C war. In einer
Tabellenkalkulation würdest du die Temperaturspalte filtern. In pandas sind es zwei Schritte: Stell
jeder Zeile eine Ja/Nein-Frage und behalte die Zeilen, die mit Ja antworten.

Die Frage ist ein Vergleich: `readings["temp_c"] > 22`. pandas vergleicht jeden Wert der Spalte auf
einmal mit 22 und liefert eine Series aus `True` und `False`, eine pro Zeile, mit demselben Index wie
die Tabelle. So eine Series heißt **boolesche Maske**. Schreib sie in eckige Klammern,
`readings[maske]`, und pandas behält genau die Zeilen, in denen die Maske `True` ist.

Geh es Schritt für Schritt durch: die Tabelle, der Vergleich, der Filter.

<StepPlayer code={frames.hot} start="compute" />

Zwei Dinge fallen im Filterschritt auf:

- Der Index behält seine Labels. Nach Label 11 kommt 18: Die Zeilen 12 bis 17 (Kepler, das kühlste
  Modul) sind nicht durchgekommen. Ein Filter nummeriert die Zeilen nie neu.
- Zeile 26 ist Plato um 06:20, als sein Sensor ausfiel, deshalb ist `temp_c` dort `NaN`. Ein fehlender
  Wert ist nie größer als 22: Die Maske sagt `False`, und die Zeile verschwindet ohne Warnung.

Jetzt läuft derselbe Code in echtem pandas:

<PythonPanel code={examples.hot} />

Die erste Ausgabe zeigt die Maske selbst, die ersten 8 Werte über <DocLink api="Series.head" />:
dtype `bool`, benannt nach der Spalte, aus der sie stammt. Die zweite zeigt die 15 Zeilen, die
durchgekommen sind: Tycho ab 06:30, ganz Copernicus und ganz Aristarchus.

<TryThis>

- Ändere `22` in `25`. Welche Module bleiben übrig?
- Ergänze `print(hot.sum())`. <DocLink api="Series.sum" /> zählt `True` als 1, du bekommst also die
  Zahl der Zeilen, die durchkommen.
- Filtere andersherum: `readings[readings["temp_c"] <= 22]`. Ergeben beide Ergebnisse zusammen alle
  30 Zeilen? Welche Zeile fehlt, und warum?
- Masken funktionieren auch mit Text: `readings[readings["module_id"] == "PLA"]` liefert Platos sechs
  Messungen.

</TryThis>

## Text und Lücken

Ein Vergleich mit `==` funktioniert bei Text genau wie `>` bei Zahlen: `readings["module_id"] == "KEP"`
ist `True` für Keplers sechs Messungen. Kepler hat außerdem eine Lücke: Um 06:40 hat sein
CO₂-Sensor nichts geschrieben. Mit `==` findest du eine Lücke nicht, denn `NaN` ist nichts gleich,
nicht einmal sich selbst. Frag stattdessen mit <DocLink api="Series.isna" />, oder
mit <DocLink api="Series.notna" /> für das Gegenteil. Beide liefern eine Maske.

<PythonPanel code={examples.text} />

Die erste Ausgabe ist Keplers CO₂-Spalte: fünf ganze Zahlen und ein `NaN`. Die Spalte ist
`float64`, obwohl die Zahlen ganz sind, denn `NaN` ist ein Float und eine einzige Lücke macht die
ganze Spalte zum Float. Die zweite Ausgabe filtert mit `isna()` und findet genau diese Messung,
Label 16. Die letzte Zahl zählt die Messungen mit CO₂-Wert: 29 von 30.

<TryThis>

- Probiere `readings[readings["co2_ppm"] == float("nan")]`. Wie viele Zeilen kommen zurück? Warum?

</TryThis>

<SqlCompare pair={sql.hot}>

Aus der Maske wird die `WHERE`-Klausel: Auch SQL stellt jeder Zeile die Frage und behält die
Zeilen, die mit Ja antworten. Platos Aussetzer verhält sich genauso. `NULL > 22` ist weder wahr noch
falsch, sondern unbekannt, und `WHERE` behält nur wahre Zeilen, also bekommst du dieselben 15
Zeilen. Einen Index gibt es in SQL nicht: `reading_id` ist eine gewöhnliche Spalte, und ohne
`ORDER BY` verspricht die Datenbank keine Reihenfolge.

</SqlCompare>

**Fazit:** Ein Vergleich auf einer Spalte liefert eine boolesche Maske, und `df[maske]` behält die
Zeilen, in denen sie `True` ist. Der Index bleibt, wie er war, und eine Zeile mit `NaN` fällt bei jedem
Vergleich durch, außer bei `!=`.
