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

Der Anbaubericht soll jede Pflanzung mit ihren Ernten auflisten, auch die Pflanzungen 9 und 10, die
erst kürzlich gesät wurden und noch keine Ernte haben. Ein einfaches `merge`
(<DocLink api="DataFrame.merge" />) tut das nicht:

```python
plantings.merge(harvests, on="planting_id")
```

Standardmäßig ist `merge` ein **Inner Join** (`how="inner"`): Eine Zeile bleibt nur erhalten, wenn
ihr Schlüssel in der anderen Tabelle einen Partner hat. Geh es Schritt für Schritt durch und achte
auf den Match-Schritt: Die Pflanzungen 9 und 10 haben 0 Partner und gehen ohne jede Warnung verloren.

<StepPlayer code={frames.inner} start="match" />

Das Ergebnis hat 15 Zeilen, eine pro Ernte. Mit `how="left"` bleibt jede Zeile der linken Tabelle
erhalten, und `indicator=True` fügt eine Spalte `_merge` hinzu, die sagt, woher jede Zeile kommt:

```python
plantings.merge(harvests, on="planting_id", how="left", indicator=True)
```

<StepPlayer code={frames.left} start="merge" />

Das fällt auf:

- Das Ergebnis hat 17 Zeilen: die 15 Treffer plus die Pflanzungen 9 und 10. Ihre Ernte-Spalten
  (`harvest_id`, `harvested`, `kg`, `grade`) sind mit `NaN` aufgefüllt.
- `harvest_id` war `int64` und ist jetzt `float64`: Eine Integer-Spalte kann kein `NaN` enthalten,
  also wandelt pandas sie um. Die Textspalte `grade` bleibt `str`; nur die Ganzzahlen ändern ihren Typ.
- `_merge` ist eine `category`-Spalte. Sie sagt `both` für die 15 Treffer und `left_only` für die
  beiden Pflanzungen ohne Partner. Sie könnte auch `right_only` sagen; hier hat keine Ernte eine
  fehlende Pflanzung.
- Die Zeilenreihenfolge folgt der linken Tabelle: Jede Pflanzung steht in ihrer ursprünglichen
  Reihenfolge, mit ihren Ernten in der Reihenfolge der rechten Tabelle.

Die vier Werte von `how` unterscheiden sich nur darin, welche Zeilen ohne Partner sie behalten:

| `how=`    | behält                                                                    |
| --------- | ------------------------------------------------------------------------- |
| `"inner"` | nur Zeilen, deren Schlüssel in beiden Tabellen vorkommt (Standard)        |
| `"left"`  | alle Zeilen der linken Tabelle                                            |
| `"right"` | alle Zeilen der rechten Tabelle                                           |
| `"outer"` | alle Zeilen beider Tabellen; das Ergebnis ist nach dem Schlüssel sortiert |

Jetzt in echtem pandas:

<PythonPanel code={examples.report} />

Die Form ist `(17, 10)`. Der Filter `_merge == "left_only"` findet genau die beiden Pflanzungen ohne
Ernte, und <DocLink api="DataFrame.dtypes" /> zeigt den oben beschriebenen Typwechsel. Nachdem du die
Tabellen mit <DocLink api="read_csv" /> gelesen hast, ist das das Muster, um Zeilen ohne Partner zu
finden: mit `indicator=True` mergen und dann nach `_merge` filtern.

<TryThis>

- Ändere `how="left"` auf `"right"`. Jede Ernte hat eine Pflanzung, du bekommst also 15 Zeilen und
  kein `NaN` in den Pflanzungs-Spalten.
- Behalte alle: `crew.merge(rota, on="crew_id", how="outer", indicator=True)` (lade `crew` und
  `rota` mit `pd.read_csv`). Das Besatzungsmitglied mit crew_id 1 (die Kommandantin) hat keine Zeile im
  Dienstplan, diese Zeile ist deshalb `left_only`.
- Tausche die Tabellen: `rota.merge(crew, on="crew_id", how="right")` hat dieselben Zeilen wie
  `crew.merge(rota, on="crew_id", how="left")`; nur die Spaltenreihenfolge ist anders (erst die Rota-Spalten).
- Welche Kultur wurde nie gepflanzt? `crops.merge(plantings, on="crop_id", how="left")` hat 11
  Zeilen; die Spinat-Zeile (Kultur 4) hat `NaN` in `planting_id`, und die Spalte ist jetzt `float64`.

</TryThis>

## Ein Dienstplan ohne Lücken

Wer arbeitet diese Woche wo? `crew` listet alle, `rota` nur die Leute mit Schichten. Ein Left-Merge behält
die ganze Crew. Die Kommandantin hat keine Zeile in `rota`, also sind alle ihre Rota-Spalten `NaN`, genau wie
die freien Tage, die in `rota` leer sind. <DocLink api="DataFrame.fillna" /> macht aus beiden dasselbe Wort:

<PythonPanel code={examples.rota} />

Das fällt auf:

- Das Ergebnis hat 6 Zeilen, eine pro Crew-Mitglied. Die linke Tabelle entscheidet, wer dabei ist; `rota`
  hat nur 5 Zeilen.
- Vor `fillna` stand `NaN` für zwei Dinge: "gar keine Rota-Zeile" (die Kommandantin) und "freier Tag" (eine Lücke
  in einer vorhandenen Zeile). Danach steht beides als `off` da. Willst du die beiden unterscheiden, tu es
  vor dem Auffüllen, zum Beispiel mit `indicator=True`.
- `fillna("off")` hat jede Spalte gefüllt, auch `shift`. Um nur die Wochentage zu füllen, übergib ein Dict mit den
  gewünschten Spalten: `fillna({"mon": "off", ...})`.

<SqlCompare pair={sql.left}>

Die `how=`-Werte entsprechen den SQL-Join-Arten: `inner` ist `INNER JOIN`, `left` ist `LEFT JOIN`,
`right` ist `RIGHT JOIN` und `outer` ist `FULL OUTER JOIN`. SQL füllt Zeilen ohne Partner mit `NULL`
auf, so wie pandas sie mit `NaN` auffüllt. Ein Unterschied: Eine SQL-Spalte behält ihren
deklarierten Typ (`harvest_id` bleibt eine Ganzzahl, mit `NULL`s darin), während pandas sie in
`float64` umwandeln musste. Außerdem braucht SQL das `ORDER BY`, um die Reihenfolge zu garantieren,
die pandas von selbst liefert.

</SqlCompare>

**Fazit:** `merge` ist standardmäßig ein Inner Join und verwirft Zeilen ohne Partner stillschweigend.
Mit `how="left"`, `"right"` oder `"outer"` behältst du sie; sie kommen mit `NaN` aufgefüllt zurück,
was Integer-Spalten zu `float64` macht. Mit `indicator=True` siehst du, von welcher Seite jede Zeile kam.
