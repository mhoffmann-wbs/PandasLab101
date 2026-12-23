<script>
	import PythonPanel from '#lib/python/PythonPanel.svelte';
	import DocLink from '#lib/ui/DocLink.svelte';
	import TryThis from '#lib/ui/TryThis.svelte';
	import examples from './examples.ts';
</script>

Im wöchentlichen Sensorprotokoll enthält `module_id` fünf Namen, die sich 837-mal wiederholen. Eine
`str`-Spalte speichert jeden dieser Texte einzeln. Der Dtype `category` speichert jeden
verschiedenen Wert nur einmal, in einer Liste von _Kategorien_, und hält pro Zeile nur einen
kleinen Integer-_Code_, der auf diese Liste zeigt. Er passt für jede Spalte mit wenigen
verschiedenen Werten: Module, Güteklassen, Statuswörter. Er spart Speicher und kann eine Reihenfolge
tragen, die du selbst festlegst (siehe
den <DocLink guide="categorical" label="Leitfaden zu Categorical data" />).

Umgewandelt wird mit <DocLink api="Series.astype" />. Der Accessor <DocLink api="Series.cat" />
zeigt dann die beiden Teile: `.cat.categories` ist die Liste der verschiedenen Werte, `.cat.codes`
der Integer pro Zeile. <DocLink api="Series.memory_usage" /> mit `deep=True` zählt den Text selbst,
vorher und nachher:

<PythonPanel code={examples.memory} />

- `module_id` beginnt als `str` mit 5 verschiedenen Werten und braucht einige zehn Kilobyte (die
  genaue Zahl hängt vom Python-Build ab). Als `category` braucht die Spalte etwa 1 KB, mehr als
  zwanzigmal weniger: fünf Namen plus ein Byte pro Zeile.
- `.cat.categories` listet die fünf Namen, sortiert. `.cat.codes` ist `int8`, ein Byte pro Zeile,
  und die ersten drei Zeilen haben die Codes 4, 1 und 2: die Positionen von `TYC`, `COP` und `KEP`
  in dieser Liste. pandas wählt den kleinsten Integer-Typ, der für die Zahl der Kategorien reicht.
- Alles andere funktioniert weiter: `value_counts()`, `==`, `groupby` und `merge` sehen die Labels,
  nicht die Codes.

## Eine Reihenfolge, die du festlegst

Normaler Text sortiert alphabetisch, was bei einer Güteklasse selten gemeint ist. Eine _geordnete_
Kategorie hat die Reihenfolge, die du ihr gibst, über <DocLink api="CategoricalDtype" />. Hier steht
die schlechteste Güteklasse zuerst, also ist `C` kleiner als `B` und `B` kleiner als `A`:

<PythonPanel code={examples.ordered} />

- `sort_values("grade")` (<DocLink api="DataFrame.sort_values" />) folgt jetzt `C, B, A`, und die
  noch nicht bewertete Ernte 14 steht zuletzt, wie bei `NaN` immer.
- `harvests["grade"] >= "B"` funktioniert, weil die Kategorien geordnet sind: 12 Ernten haben `B`
  oder besser. Eine Ernte ohne Güteklasse ergibt dort `False`, sie ist weder besser noch schlechter.
- Die fehlende Güteklasse bleibt in einer Categorical-Spalte `NaN`. Sie hat keinen eigenen Code, in
  `.cat.codes` steht für sie `-1`.

## Die Falle: Kategorien überleben ihre Zeilen

Filtern entfernt Zeilen, nicht Kategorien. Nachdem `only_a` die `A`-Ernten behalten hat,
listet <DocLink api="Series.value_counts" /> weiter `C` und `B` mit der Anzahl 0, denn sie sind noch
Kategorien der Spalte. Willst du nur die vorkommenden Werte, rufe
`.cat.remove_unused_categories()` auf.

`groupby` ist eine verwandte Falle. Ältere pandas-Versionen führten die ungenutzten Kategorien als
leere Gruppen auf, wenn du nicht `observed=True` schriebst. In pandas 3
nutzt <DocLink api="DataFrame.groupby" /> standardmäßig `observed=True`: Die letzte Ausgabe zeigt nur
die Gruppe `A`. Gib `observed=False` an, wenn du jede Kategorie willst, mit `0.0` für die leeren.

<TryThis>

- Wandle `harvests["grade"]` mit `.astype("category")` statt mit dem geordneten Typ um. Was macht
  `>= "B"` jetzt? Es löst einen `TypeError` aus: Eine ungeordnete Kategorie lässt sich nur auf
  Gleichheit vergleichen.
- Führe `readings["module_id"].astype("category").cat.codes.nunique()` aus. Das Ergebnis ist 5, ein
  Code pro Kategorie.
- Gruppiere im zweiten Panel `only_a` mit `observed=False`. `C` und `B` erscheinen mit `0.0`.

</TryThis>

**Fazit:** Eine Spalte mit wenigen verschiedenen Werten wird mit `.astype("category")` zur
`category`: Die Labels werden einmal gespeichert, die Zeilen halten `int8`-Codes. Mit einem
`CategoricalDtype` und `ordered=True` folgen Sortierung und Vergleiche deiner Reihenfolge. Denk
daran, dass Filtern die Kategorien behält: Ungenutzte tauchen in `value_counts()` auf, bis du sie
entfernst.
