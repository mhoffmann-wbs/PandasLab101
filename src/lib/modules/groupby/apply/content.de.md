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

Mission Control fragt, wie ungleichmäßig die Ernten jeder Güteklasse ausfallen: der Abstand zwischen
der schwersten und der leichtesten Ernte pro Güteklasse. `agg` kennt `"max"` und `"min"`, aber für
„max minus min“ gibt es keinen Namen. Du brauchst auch keinen. Überall, wo `agg` einen
Funktionsnamen nimmt, nimmt es auch eine eigene Funktion, ein `lambda` oder ein `def`.

## agg mit deiner Funktion: ein Wert pro Gruppe

pandas ruft deine Funktion einmal pro Gruppe auf und übergibt ihr die Werte der Gruppe als Series.
Der eine Wert, den sie zurückgibt, wird zur Zeile der Gruppe im Ergebnis.

```python
harvests.groupby("grade")["kg"].agg(lambda s: s.max() - s.min())
```

Geh es Schritt für Schritt durch: die Tabelle, das Aufteilen nach Güteklasse, die Spalte, die
Funktion pro Gruppe.

<StepPlayer code={frames.spread} start="aggregate" />

Das fällt auf:

- Die Lambda-Funktion läuft dreimal, einmal pro Güteklasse. Die Ernte ohne Güteklasse (14, 1.9 kg)
  gehört wie bei jedem groupby zu keiner Gruppe und wird der Funktion nie übergeben.
- `s` ist eine Series: die `kg`-Werte einer Güteklasse, mit ihren ursprünglichen Index-Labels. Was
  auf einer Series funktioniert, funktioniert auch in der Lambda-Funktion.
- Die Funktion muss einen Wert zurückgeben. Gibt sie eine ganze Series zurück, etwa
  `lambda s: s * 2`, kommt `ValueError: Must produce aggregated value`.
- Güteklasse B streut mit 39.6 kg am weitesten: Ihre Ernten reichen von 1.4 kg bis 41.0 kg.
  Güteklasse C hat zwei Ernten, 3.5 kg auseinander.

Jetzt in echtem pandas, auch mit einem `def`, in einer Liste und als benannte Aggregation
(<DocLink api="api.typing.SeriesGroupBy.agg" />):

<PythonPanel code={examples.spread} />

In einer Liste heißt die Spalte wie die Funktion, `spread`. Ein `lambda` hat keinen eigenen Namen:
allein in einer Liste heißt seine Spalte `<lambda>`, und in einer Liste mit mehreren Funktionen
nummeriert pandas die Lambdas, `<lambda_0>`, `<lambda_1>` und so weiter. Eine benannte Aggregation
(`spread=…`) umgeht beides.

pandas leitet den dtype des Ergebnisses aus den Werten ab, die deine Funktion zurückgibt, nicht aus
der Spalte. Ein Lambda, das das Label der schwersten Ernte liefert, `lambda s: s.idxmax()`, ergibt
`int64`-Labels (9, 5 und 10), obwohl `kg` eine float-Spalte ist.

## apply: die ganze Gruppe, beliebiges Ergebnis

Jetzt will Mission Control die zwei schwersten Ernten jeder Güteklasse, als vollständige Zeilen. Das
ist nicht ein Wert pro Gruppe, und `agg` kann keine Zeilen zurückgeben. Das kann die Methode
`apply` (<DocLink api="api.typing.DataFrameGroupBy.apply" />). Sie übergibt deiner Funktion jede
Gruppe als DataFrame und fügt zusammen, was zurückkommt.

```python
harvests.groupby("grade").apply(lambda g: g.nlargest(2, "kg"))
```

<StepPlayer code={frames.top} start="apply" />

Das fällt auf:

- `g` sind die Zeilen der Gruppe mit allen Spalten außer dem Schlüssel. In pandas 3 bekommt die
  Funktion die Spalte `grade` nie. Das alte `include_groups=True` löst einen `ValueError` aus, und
  `include_groups=False` schreibt nur den Standard aus.
- Jeder Aufruf gibt zwei Zeilen zurück. pandas stapelt sie Gruppe für Gruppe und setzt den
  Gruppenschlüssel vor das eigene Label jeder Zeile, der Index hat also zwei Ebenen: `('A', 9)`,
  `('A', 0)`, `('B', 5)`, `('B', 11)`, `('C', 10)` und `('C', 12)`.
- Innerhalb jeder Gruppe behalten die Zeilen ihre Reihenfolge, die schwerste zuerst, denn so hat
  `nlargest` sie zurückgegeben.

<PythonPanel code={examples.top} />

Mit `groupby(..., group_keys=False)` kommt der Schlüssel nicht dazu, und die Zeilen behalten nur ihre
eigenen Labels: 9, 0, 5, 11, 10 und 12.

Was `apply` baut, hängt davon ab, was deine Funktion zurückgibt. Es gibt drei Fälle:

<PythonPanel code={examples.shapes} />

1. **Ein Wert pro Gruppe** ergibt eine Series mit den Gruppen als Index, wie bei `agg`. Die Funktion
   liest hier zwei Spalten auf einmal, das Datum der Zeile mit dem größten `kg`-Wert. Eine Funktion
   auf den Werten einer Spalte kann das nicht: Die schwerste Ernte von B war am 2041-03-08.
2. **Eine Series mit denselben Labels in jeder Gruppe**: Die Labels werden zu Spalten, eine Zeile pro
   Gruppe. `n` kommt als `7.0` heraus, nicht als `7`: Die Series `{"n": 7, "kg": 45.5}` enthält schon
   floats, denn eine Series hat nur einen dtype.
3. **Zeilen** (ein DataFrame oder eine Series, deren Labels sich pro Gruppe unterscheiden) werden
   wie oben mit dem Schlüssel davor gestapelt. Güteklasse C hat keine Ernte über 10 kg und steuert
   deshalb keine Zeilen bei.

## Warum es langsam ist, und was du stattdessen nimmst

`sum`, `max` und die anderen eingebauten Aggregationen laufen in kompiliertem Code über alle Gruppen
auf einmal. Deine Funktion ist Python. pandas muss jede Gruppe herausschneiden, eine Series oder
einen DataFrame für sie bauen und deine Funktion aufrufen, einmal pro Gruppe. Bei drei Güteklassen
merkst du das nicht. Bei vielen Gruppen schon:

<PythonPanel code={examples.fast} />

Beide liefern dieselben 168 Werte, aber die Lambda-Version ist um ein Vielfaches langsamer (die
genauen Zahlen hängen von deinem Rechner ab). Nimm eine eigene Funktion also nur, wenn keine
eingebaute die Aufgabe erledigt:

- `lambda s: s.max() - s.min()` ist `by_grade["kg"].max() - by_grade["kg"].min()`: zwei eingebaute
  Aggregationen, dann eine Subtraktion zweier Series.
- `apply(lambda g: g.nlargest(2, "kg"))` entspricht fast
  `harvests.sort_values("kg", ascending=False).groupby("grade").head(2)`: dieselben sechs Zeilen,
  aber in der Reihenfolge der Sortierung (die 41.0 kg von B zuerst), mit ihren eigenen Labels und mit der
  Spalte `grade`.
- `apply(lambda g: len(g))` ist `size()` (<DocLink api="api.typing.DataFrameGroupBy.size" />), und
  ein Ergebnis pro Zeile ist eine Aufgabe für `transform`.

<TryThis>

- Gib das Label der schwersten Ernte jeder Güteklasse zurück, `agg(lambda s: s.idxmax())`. Du
  bekommst 9, 5 und 10, mit dtype `int64`.
- Gib die ganze Series zurück, `agg(lambda s: s * 2)`, und lies den `ValueError`.
- Setz ein Lambda in eine Liste mit zwei Namen: `agg(["max", "min", lambda s: s.max() - s.min()])`.
  Die dritte Spalte heißt `<lambda_0>`.
- Übergib `apply` den Parameter `include_groups=True` und lies den `ValueError`.
- Prüf mit `.equals(...)`, ob `by_grade.apply(lambda g: len(g))` gleich `by_grade.size()` ist: Es
  ist `True` (7, 5 und 2 Ernten).
- Ändere das `apply` für die zwei schwersten auf `g.nlargest(1, "kg")`. Du bekommst die schwerste
  Ernte jeder Güteklasse, weiterhin mit einem Index aus zwei Ebenen.

</TryThis>

<SqlCompare pair={sql.spread}>

SQL schreibt den Abstand als Ausdruck aus zwei Aggregaten, `MAX(kg) - MIN(kg)`: Das ist die
vektorisierte pandas-Version, nicht das Lambda. `WHERE grade IS NOT NULL` lässt die Ernte ohne
Güteklasse weg, die pandas in keine Gruppe aufnimmt, und `AS kg` behält den Namen der Spalte, wie
pandas.

</SqlCompare>

<SqlCompare pair={sql.top}>

Die obersten Zeilen pro Gruppe sind in SQL eine Fensterfunktion: `ROW_NUMBER()` nummeriert die
Ernten jeder Güteklasse von der schwersten an, und die äußere Abfrage behält die Nummern 1 und 2. Auf
der pandas-Seite macht `reset_index(level=0)` die Güteklasse wieder zu einer Spalte, denn SQL hat
keinen Index.

</SqlCompare>

**Fazit:** `agg(func)` ruft deine Funktion einmal pro Gruppe mit den Werten der Gruppe auf und
braucht einen Wert zurück; `apply(func)` gibt ihr die ganze Gruppe als DataFrame und fügt zusammen,
was sie zurückgibt: einen Wert, eine Series, die zu Spalten wird, oder Zeilen, gestapelt unter dem
Gruppenschlüssel. Beide führen Python einmal pro Gruppe aus, nimm also eine eingebaute Aggregation
oder `transform`, wenn es eine gibt.
