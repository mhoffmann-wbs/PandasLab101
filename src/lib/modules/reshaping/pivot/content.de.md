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

Das Sensorprotokoll `readings` ist **lang**: eine Zeile pro Modul und Zeitpunkt, 30 Zeilen für 5
Module zu 6 Zeitpunkten. Zum Speichern und Gruppieren ist das die richtige Form, zum Vergleichen
nicht. Um die fünf Temperaturen nebeneinander zu sehen, willst du eine Zeile pro Zeitpunkt und eine
Spalte pro Modul. Das ist eine **breite** Tabelle, und <DocLink api="DataFrame.pivot" /> baut sie aus
drei Spaltennamen:

```python
readings.pivot(index="taken_at", columns="module_id", values="temp_c")
```

- `index=` ist die Spalte, deren Werte die **Zeilen** werden.
- `columns=` ist die Spalte, deren Werte die neuen **Spaltenköpfe** werden.
- `values=` ist die Spalte, die die **Zellen** füllt.

Geh es Schritt für Schritt durch und achte darauf, wie jedes Paar `(taken_at, module_id)` seine Zelle
findet:

<StepPlayer code={frames.wide} start="reshape" />

Das fällt auf:

- Das Ergebnis hat 6 Zeilen und 5 Spalten, 30 Zellen für 30 Messwerte. Jede Messung landet in genau
  einer Zelle.
- Zeilen und Spalten sind **sortiert**: die Zeitpunkte aufsteigend, die Spalten `ARI`, `COP`, `KEP`,
  `PLA`, `TYC`, nicht in der Reihenfolge, in der die Module im Protokoll stehen (`TYC` zuerst).
- Der Spaltenindex hat einen **Namen**, `module_id`. Er steht über den Zeilenbeschriftungen. Der
  Zeilenindex heißt `taken_at`, und `taken_at` ist keine Spalte mehr.
- Ein Paar ohne Messung wird zu `NaN`. Plato um 06:20 ist hier `NaN`, weil diese Messung keine
  Temperatur hat. Fehlte die Zeile ganz, wäre die Zelle genauso `NaN`.

Jetzt in echtem pandas:

<PythonPanel code={examples.wide} />

Die letzte Zeile zeigt den Weg zurück zu einer einfachen Tabelle: <DocLink api="DataFrame.reset_index" />
macht den Index `taken_at` wieder zu einer normalen Spalte. Die Spaltennamen bleiben, wie sie waren
(`ARI` usw.); nur der Name des Spaltenindex, `module_id`, hängt noch an ihnen.

### pivot aggregiert nicht

`pivot` platziert Werte, es fasst sie nicht zusammen. Jedes Paar `(index, columns)` darf nur **einmal**
vorkommen. Bei Pflanzung 3 gibt es zwei Ernten der Güteklasse A, deshalb scheitert das hier:

```python
harvests.dropna().pivot(index="planting_id", columns="grade", values="kg")
```

<StepPlayer code={examples.duplicates} start="reshape" />

pandas wirft `ValueError: Index contains duplicate entries, cannot reshape`. Es weigert sich, zwischen
9.6 und 8.4 kg zu wählen. Entweder entfernst du die Duplikate vorher, oder du sagst, wie sie
zusammengefasst werden sollen, und dafür ist <DocLink api="DataFrame.pivot_table" /> da, das nächste
Modul.

### Die Umkehrung von melt

`pivot` macht <DocLink api="DataFrame.melt" /> rückgängig. Der Dienstplan hat eine Spalte pro
Wochentag. Schmilz ihn zu einer langen Tabelle, wirf die freien Tage weg und pivotiere zurück:

<StepPlayer code={frames.roundtrip} start="reshape" />

Du bekommst die Tabelle der Module pro Crew-Mitglied und Tag, aber die Tagesspalten kommen
**alphabetisch sortiert** zurück: `fri`, `mon`, `sat`, `sun`, `thu`, `tue`, `wed`. Die ursprüngliche
Reihenfolge `mon` bis `sun` ist weg, weil `pivot` die Beschriftungen sortiert. Wähle die Spalten in
der gewünschten Reihenfolge aus: `wide[["mon", "tue", "wed", "thu", "fri", "sat", "sun"]]`.

<TryThis>

- Tausche die Rollen: `readings.pivot(index="module_id", columns="taken_at", values="temp_c")` ergibt
  5 Zeilen (eine pro Modul) und 6 Spalten (eine pro Zeitpunkt).
- Lass `values=` weg. Alle übrigen Spalten werden auf einmal ausgebreitet, und der Spaltenindex hat
  zwei Ebenen: oben der alte Spaltenname, darunter das Modul.
- Wirf die Messung ohne Temperatur vorher mit <DocLink api="DataFrame.dropna" /> weg:
  `readings.dropna(subset=["temp_c"]).pivot(index="taken_at", columns="module_id", values="temp_c")`.
  Das Ergebnis ist identisch, mit demselben `NaN` für Plato um 06:20: jetzt ein fehlendes Paar statt
  eines fehlenden Werts.

</TryThis>

## Eine Woche als Raster

`pivot` formt eine Tabelle auch zu einem Kalender. `readings_week` hat eine Zeile pro Modul und Stunde.
Nimm die Zeilen von Kepler, schneide Datum und Stunde mit <DocLink api="Series.str" /> aus dem Text
`taken_at` und pivotiere den Tag in die Zeilen und die Stunde in die Spalten:

<PythonPanel code={examples.grid} />

Das fällt auf:

- 7 Tage mal 24 Stunden, 168 Zellen für Keplers 165 Messwerte: Die Tabelle ist ein **Raster**, das du mit
  dem Auge absuchen oder an eine Heatmap übergeben kannst.
- Die 3 leeren Zellen sind die Logger-Lücke. Kepler war am 11. März von 13:00 bis 15:00 offline: Für diese
  Stunden gibt es keine Zeilen, und `pivot` macht aus jedem fehlenden Paar `NaN`. In der langen Tabelle ist die
  Lücke unsichtbar, im Raster fällt sie auf.
- Die Stunden sind Text (`"00"` bis `"23"`), sie sortieren also richtig und `"11":"16"` schneidet einen
  Spaltenbereich heraus.

<TryThis>

- Baue dasselbe Raster für `"ARI"`. Welcher Tag hat ein Maximum von 33.1? `grid.max(axis=1)` zeigt es: der 12. März, der Heizungs-Ausreißer, in der Spalte `"03"`.
- Übergib eine Liste, `values=["temp_c", "humidity_pct"]`, und die Spalten bekommen zwei Ebenen: oben den
  Wertnamen, darunter die Stunde.

</TryThis>

<SqlCompare pair={sql.wide}>

PostgreSQL und SQLite haben kein `PIVOT`. Der übliche Weg ist die **bedingte Aggregation**: ein
`MAX(CASE WHEN module_id = … THEN temp_c END)` pro neuer Spalte, gruppiert nach dem Zeilenschlüssel.
Das Aggregat sorgt nur dafür, dass die eine passende Zeile pro Gruppe zur Zelle wird, und die
Spaltenliste muss von Hand ausgeschrieben werden. `pivot` findet die neuen Spalten selbst, und es
weist doppelte Paare ab, statt stillschweigend das `MAX` zu nehmen.

</SqlCompare>

**Fazit:** `pivot(index=, columns=, values=)` macht aus lang breit: Die Werte von `columns=` werden zu
sortierten Spaltenköpfen, der Name dieser Spalte hängt am Spaltenindex. Fehlende Paare werden `NaN`.
`pivot` aggregiert nie, ein doppeltes Paar löst einen `ValueError` aus; dafür gibt es `pivot_table`.
`reset_index()` holt die Zeilenbeschriftungen als Spalte zurück.
