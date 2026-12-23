<script>
	import PythonPanel from '#lib/python/PythonPanel.svelte';
	import DocLink from '#lib/ui/DocLink.svelte';
	import TryThis from '#lib/ui/TryThis.svelte';
	import examples from './examples.ts';
</script>

Ein <DocLink api="MultiIndex" /> hat mehrere Labels pro Zeile, und `loc` liest sie von außen nach innen.
Hier ist das Erntegewicht pro Modul und Güteklasse: `harvests` mit `plantings` verbunden, um das Modul zu
bekommen, dann `groupby(["module_id", "grade"])["kg"].sum()`. Das Ergebnis ist eine Series mit 10 Zeilen und
zwei Indexebenen, `module_id` (außen) und `grade` (innen). Das vorige Modul hat die innere Ebene in die
Spalten verschoben; hier lässt du sie im Index und wählst daraus aus.

<PythonPanel code={examples.select} />

Drei Auswahlen, und was jede zurückgibt:

- **Ein Label, äußere Ebene.** `kg.loc["ARI"]` gibt die drei Aristarchus-Zeilen zurück. Die Ebene, nach
  der du ausgewählt hast, ist weg, und die innere Ebene `grade` ist jetzt der Index: A 18.1, B 14.8, C 4.9.
- **Ein Tupel, ein Label pro Ebene.** `kg.loc[("ARI", "A")]` benennt eine Zeile vollständig und gibt eine
  einzelne Zahl zurück, 18.1. `kg.loc["ARI", "A"]` (ohne die Klammern) ist dieselbe Auswahl.
- **Die innere Ebene: `xs`.** <DocLink api="Series.xs" /> (Querschnitt, für Frames
  auch <DocLink api="DataFrame.xs" />) wählt nach einer Ebene, die du benennst, hier
  `kg.xs("A", level="grade")`. Es gibt die A-Ernte jedes Moduls zurück, das eine hat, mit `module_id` als
  Index: ARI 18.1, COP 1.2, KEP 18.0, PLA 8.2. TYC hat kein A geliefert und fehlt im Ergebnis.

Die innere Ebene mit einfachem `.loc` zu wählen, funktioniert nicht. `kg.loc["A"]` sucht `"A"` in der
**äußeren** Ebene, ein Modul dieses Namens gibt es nicht, also kommt `KeyError: 'A'`. Dasselbe gilt für ein
Tupel mit einem Label, das es nicht gibt: `kg.loc[("ARI", "D")]` löst `KeyError: ('ARI', 'D')` aus.

## Schneiden mit IndexSlice

`xs` nimmt einen Wert. Für mehrere auf einmal, oder bei einem Frame, bei dem du auch Spalten wählen willst,
schreibst du ein Tupel mit einem Eintrag pro Ebene und `slice(None)` für "alles" auf einer Ebene. Der
Helfer <DocLink api="IndexSlice" /> (`pd.IndexSlice`) schreibt das mit der gewohnten Slice-Syntax:

<PythonPanel code={examples.slice} />

`kg.loc[pd.IndexSlice[:, "A"]]` ist dasselbe wie `kg.loc[(slice(None), "A")]`: jedes Modul, Güteklasse A. Bei
einer Series liefert es, was `xs` geliefert hat, mit denselben vier Zeilen. Die zweite Auswahl nimmt die
Module von `"ARI"` bis `"KEP"` (ein Label-Bereich, Ende eingeschlossen) und die Güteklassen `A` und `C`:
fünf Zeilen. Bei einem DataFrame schreibst du `df.loc[(slice(None), "A"), :]`, mit dem `:` für die Spalten.

Um den MultiIndex ganz zu verlassen, rufst du <DocLink api="Series.reset_index" /> auf
(<DocLink api="DataFrame.reset_index" /> bei Frames), wie du es im Groupby-Kapitel getan hast: Beide Ebenen
werden zu normalen Spalten, `module_id`, `grade` und `kg`, und der Index ist ein einfaches 0 bis 9. Danach
wählst du wieder mit Masken aus.

<TryThis>

- `kg.xs("ARI", level="module_id")` ist dasselbe wie `kg.loc["ARI"]`: `xs` funktioniert auch auf der
  äußeren Ebene.
- `kg.xs("A", level="grade", drop_level=False)` behält beide Ebenen im Ergebnis, du siehst also weiter,
  zu welchem Modul jede Zeile gehört.
- `kg.loc["ARI":"COP"]` schneidet die äußere Ebene und gibt 5 Zeilen zurück (ganz Aristarchus und
  Copernicus). Label-Slices brauchen einen sortierten Index; `groupby` sortiert seine Schlüssel, daher ist
  `kg.index.is_monotonic_increasing` `True`.
- `kg.loc[[("ARI", "A")]]` mit einer Liste von Tupeln gibt eine Series mit einer Zeile zurück und behält
  den Index, während `kg.loc[("ARI", "A")]` eine nackte Zahl liefert.
- Dasselbe bei einem DataFrame: `kg.to_frame()` und dann `.loc[(slice(None), "A"), :]` gibt die vier
  A-Zeilen mit beiden Indexebenen.

</TryThis>

**Fazit:** `loc` mit einem Label wählt auf der **äußeren** Ebene und lässt sie weg; ein Tupel benennt eine
vollständige Zeile. Für die innere Ebene nimmst du `xs(value, level=...)`, für mehrere Werte und Bereiche
`pd.IndexSlice`. Ein einfaches `loc["A"]` mit einem Label der inneren Ebene löst `KeyError` aus.
`reset_index()` macht die Ebenen wieder zu Spalten.
