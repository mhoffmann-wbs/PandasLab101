<script>
	import StepPlayer from '#lib/viz/StepPlayer.svelte';
	import PythonPanel from '#lib/python/PythonPanel.svelte';
	import DocLink from '#lib/ui/DocLink.svelte';
	import TryThis from '#lib/ui/TryThis.svelte';
	import examples from './examples.ts';
	import frames from './frames.ts';
</script>

Jede Sensormessung im Selene Greenhouse hat eine Temperatur. Wenn du diese eine Spalte aus der
Tabelle `readings` herausgreifst, hältst du den Grundbaustein von pandas in der Hand: eine
**Series**. Sie ist mehr als eine Liste von Zahlen. Eine Series besteht aus vier Teilen:

- den **Werten**, hier den Temperaturen,
- dem **Index**, einem Label pro Wert. Ohne weitere Angabe nummeriert pandas die Zeilen 0, 1, 2, …,
- einem **Namen**, hier dem Namen der Spalte, aus der sie stammt: `temp_c`,
- einem **dtype** für alle Werte. `temp_c` hat Nachkommastellen, also `float64`.

Geh es Schritt für Schritt durch: die Tabelle, dann die Spalte, die aus ihr herausgegriffen wird.

<StepPlayer code={frames.temp} />

Der Index wandert mit den Werten. Das unterscheidet eine Series von einer normalen Python-Liste: Jeder
Wert trägt sein Label bei sich, und Operationen auf einer Series richten sich nach dem Label, nicht
nach der Position.

Jetzt in echtem pandas:

<PythonPanel code={examples.temp} />

Die Spalte kommt mit eckigen Klammern aus der Tabelle, `readings["temp_c"]`. Danach fragt das
Beispiel die Series nach ihren Teilen:

- die ersten sechs Zeilen, über <DocLink api="Series.head" />,
- der Index, <DocLink api="Series.index" />: `RangeIndex(start=0, stop=30, step=1)`, die Labels 0 bis 29,
  gespeichert als Start, Stopp und Schrittweite statt als 30 einzelne Zahlen,
- dtype und Name, <DocLink api="Series.dtype" /> und <DocLink api="Series.name" />: `float64` und `temp_c`,
- die Werte, <DocLink api="Series.values" />: die Werte allein, ohne Labels (die ersten drei),
- ein einzelner Wert, über sein Label mit <DocLink api="Series.loc" /> nachgeschlagen: Label `3` ist
  die vierte Messung von Tycho, 22.2 °C. Label und Position sind hier zufällig dasselbe, aber es
  sind zwei verschiedene Dinge; Kapitel 2 greift das wieder auf.

<TryThis>

- Schlag Label 26 mit `temp.loc[26]` nach. Das ist Plato um 06:20, als sein Sensor ausfiel, du
  bekommst also `nan`: Ein fehlender Wert ist ein ganz normaler Float.
- Vergleiche `len(temp)` mit `temp.count()`. <DocLink api="Series.count" /> zählt nur die Werte, die
  nicht fehlen: 30 Zeilen, 29 Werte.
- Gib `type(temp)` und dann `type(readings)` aus. Das eine ist eine Series, das andere ein DataFrame,
  das Thema des nächsten Moduls.
- Gib `readings["co2_ppm"].dtype` aus. Es ist `float64`, obwohl jeder CO₂-Wert in der Datei eine
  ganze Zahl ist. Der eine Ausfall bei Label 16 (`readings["co2_ppm"].loc[16]` ist `nan`) macht die
  ganze Spalte zu Floats.

</TryThis>

## Eine Series aus einem Dict

Für eine Series brauchst du keine Tabelle. Ein Dict ist schon fast eine: Die Schlüssel werden zum
Index, die Werte zu den Werten. Hier sind drei Module mit ihrer Fläche in m², die Modul-ID dient als
Label:

<PythonPanel code={examples.areas} />

Die Labels sind jetzt Text, nicht mehr 0, 1, 2. Der Index ist ein gewöhnlicher <DocLink api="Index" />
aus `str`, kein `RangeIndex`, und die Reihenfolge des Dicts bleibt erhalten. Ein Nachschlagen über das
Label, `areas.loc["KEP"]`, liefert Keplers 25.0. In der Ausgabe fehlt die Zeile `name`, weil niemand
einen Namen gesetzt hat.

**Fazit:** Eine Series besteht aus Werten plus Index, Name und einem dtype. Eine Spalte aus einer
Tabelle ist eine Series, die den Index der Tabelle behält, und fehlende Werte bleiben als `NaN`
darin.
