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

Zwei Messungen im Gewächshaus-Log haben eine Lücke. Platos Sensor fiel um 06:20 aus und
protokollierte weder Temperatur noch Luftfeuchte. Keplers CO2-Sonde lieferte um 06:40 keinen Wert.
In der CSV sind das leere Felder. Beim Laden mit `read_csv` markiert pandas jede Lücke als **NaN**
("not a number"), die übliche Markierung für einen fehlenden Wert in einer Float-Spalte.

Wie viele Lücken jede Spalte hat, erfährst du, indem du mit <DocLink api="DataFrame.isna" /> jede
Zelle fragst "fehlst du?" und die `True`s pro Spalte mit `sum()` addierst. Geh es Schritt für Schritt
durch:

<StepPlayer code={frames.count} start="reduce" />

Jetzt derselbe Code in echtem pandas, dazu ein paar weitere Stellen, an denen Lücken auftauchen:

<PythonPanel code={examples.missing} />

Was die Ausgabe zeigt:

- Drei Spalten haben genau eine Lücke: `temp_c`, `humidity_pct` und `co2_ppm`. Dahinter stehen
  Messung 17 (Kepler, kein CO2) und Messung 27 (Plato, keine Temperatur und keine Luftfeuchte).
- `co2_ppm` enthält ganze Zahlen wie 790, ist aber `float64`. NaN ist ein Float, deshalb wird eine
  Spalte mit Lücke zu Float. Darum stand in Platos Zeile `823.0`.
- Auch eine Textspalte kann Lücken haben. Ernte 14 hat keine Güteklasse, in der `str`-Spalte steht `NaN`.
- `None` in einer Liste wird in einer Float-Series zu NaN, `pd.Series([1.0, None, 3.0])` hat also
  in der Mitte ein NaN.
- `s == np.nan` ist überall `False`, auch bei der Lücke. NaN ist nichts gleich, nicht einmal sich
  selbst. Teste deshalb nie mit `==` auf fehlende Werte, sondern mit `isna()` (die Series-Variante
  ist <DocLink api="Series.isna" />). Das Gegenstück ist `notna()`.
- Die letzte Tabelle zeigt `<NA>` statt `NaN`. `astype("Int64")` liefert eine **nullable**
  Integer-Spalte, die die ganzen Zahlen als Integer behält und die Lücke
  mit <DocLink api="NA" /> markiert. Der Leitfaden <DocLink guide="missing_data" /> erklärt, wann pandas
  welche Markierung benutzt.

<TryThis>

- Zähle die vorhandenen Werte: `readings["temp_c"].notna().sum()`. Es sollten 29 sein.
- Addiere alle Lücken der Tabelle mit `readings.isna().sum().sum()`.
- Führe `(readings["temp_c"] == np.nan).sum()` aus und vergleiche mit
  `readings["temp_c"].isna().sum()`. Eines von beiden ist falsch. Welches?
- Zeige nur die Zeilen, in denen `humidity_pct` eine Lücke hat.
- Sieh dir den Anteil fehlender Werte je Spalte an mit `readings.isna().mean().round(3)`. Die drei
  Spalten mit einer Lücke zeigen 0.033 (1 von 30 Messungen), alle anderen 0.0.

</TryThis>

<SqlCompare pair={sql.gaps}>

`isna()` ist `IS NULL`. Schreib nicht `= NULL`: Ein Vergleich mit `NULL` ist nie wahr, nicht
einmal für `NULL` selbst, also liefert `WHERE temp_c = NULL` gar keine Zeilen. Beide Abfragen finden
dieselben zwei Messungen: Kepler um 06:40 ohne CO₂ und Plato um 06:20 ohne Temperatur.

</SqlCompare>

**Fazit:** Ein fehlender Wert ist `NaN` (oder `pd.NA` bei nullable Typen), und eine Lücke macht aus
einer Integer-Spalte eine Float-Spalte. Er ist nie gleich irgendetwas, teste also mit `isna()` /
`notna()` und zähle Lücken mit `isna().sum()`.
