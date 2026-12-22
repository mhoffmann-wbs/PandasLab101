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

Eine neue Tabelle liegt vor dir, und du weißt noch nichts über sie. Bevor du filterst oder rechnest,
wirf einen ersten Blick darauf: Wie groß ist sie, wie sehen die Zeilen aus, welche Typen hat pandas
gewählt, und wo sind Lücken? Vier Aufrufe beantworten das. Hier am Sensorprotokoll.

Zuerst die Zeilen. <DocLink api="DataFrame.head" /> zeigt die ersten, <DocLink api="DataFrame.tail" />
die letzten Zeilen; beide nehmen die Zeilenzahl als Argument (Standard ist 5). Das Dateiende lohnt
einen Blick, denn Protokolle wachsen unten, und dort geht zuerst etwas schief.

<StepPlayer code={frames.tail} />

Dann die Tabelle als Ganzes, in echtem pandas:

<PythonPanel code={examples.look} />

Die Methode <DocLink api="DataFrame.info" /> gibt eine Zusammenfassung aus und liefert nichts zurück, also
brauchst du kein `print` drumherum. Die nützlichste Spalte ist **Non-Null Count**: Die Tabelle hat
30 Einträge, aber `temp_c`, `humidity_pct` und `co2_ppm` haben nur 29 Werte, die nicht fehlen. Jede
hat eine Lücke (ein Sensorausfall). Die Spalte **Dtype** bestätigt, was `read_csv` geraten hat:
`taken_at` ist noch `str`, und `co2_ppm` ist wegen der Lücke `float64`. Die letzte Zeile zeigt,
wie viel Speicher die Tabelle belegt.

Die Methode <DocLink api="DataFrame.describe" /> fasst jede numerische Spalte zusammen: `count`, `mean`, `std`,
Minimum, Quartile (`25%`, `50%`, `75%`) und Maximum. Schau zuerst auf die Zeile `count`. Sie ist 30
für `reading_id`, aber 29 für die drei Sensorspalten: `describe` überspringt fehlende Werte, die
Lücken zeigen sich also auch hier. Dann die Extreme: Das höchste `temp_c` ist 31.8, der Heizungsfehler
in Aristarchus, weit über dem Median von 22.2. Er zieht auch den Mittelwert nach oben, auf 23.03.
Spalten mit Text wie `module_id` fehlen in der Ausgabe.

<TryThis>

- Gib `readings.head(10)` und `readings.tail(1)` aus. Zu welchem Modul gehört die letzte Zeile?
- Gib `readings["co2_ppm"].count()` aus. <DocLink api="Series.count" /> zählt die vorhandenen
  Werte: 29, dieselbe Zahl wie in `info()`.
- Gib `readings["temp_c"].describe()` aus. <DocLink api="Series.describe" /> liefert dieselbe
  Zusammenfassung für eine einzelne Spalte, als Series.

</TryThis>

<SqlCompare pair={sql.first}>

Aus `head(3)` wird `LIMIT 3`. Ein Unterschied zählt: Eine Tabelle in einer Datenbank hat keine
feste Reihenfolge, „die ersten drei Zeilen“ bedeutet also erst mit `ORDER BY` etwas. pandas behält
die Zeilen in der Reihenfolge der Datei, und der Index zählt sie; SQL braucht eine Spalte, nach der
es sortiert, hier `reading_id`.

</SqlCompare>

**Fazit:** `head` und `tail` zeigen Zeilen, `info` zeigt Dtypes und Non-Null-Zahlen, `describe` zeigt
die Zahlen. Eine Non-Null-Zahl unter der Zeilenzahl heißt: fehlende Werte. Dasselbe gilt für ein
`count` in `describe`, das kleiner ist als die anderen.
