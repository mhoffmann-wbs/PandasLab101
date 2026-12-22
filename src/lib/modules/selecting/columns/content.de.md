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

Die Tabelle readings hat sechs Spalten, aber wer die Heizungen prüft, braucht nur zwei: welches
Modul und wie warm. Eckige Klammern an einer Tabelle wählen Spalten über ihren Namen aus, und was du
zurückbekommst, hängt davon ab, was zwischen den Klammern steht.

Ein einzelner Name liefert eine Spalte als **Series**: `readings["temp_c"]`. Eine **Liste** von
Namen liefert einen kleineren **DataFrame**: `readings[["module_id", "temp_c"]]`. Darum siehst du
doppelte Klammern: Das äußere Paar ist die Auswahl, das innere die Liste.

Geh beide Fälle durch. Der erste Player wählt eine Spalte, der zweite eine Liste.

<StepPlayer code={frames.one} start="columns" />

<StepPlayer code={frames.two} start="columns" />

Die neue Tabelle enthält nur die Spalten, die du genannt hast, in der Reihenfolge deiner Liste.
Mit `readings[["temp_c", "module_id"]]` tauschen die Spalten die Plätze. Der Index bleibt
unverändert: weiter die Labels 0 bis 29.

Jetzt in echtem pandas:

<PythonPanel code={examples.pick} />

Die ersten beiden Zeilen unterscheiden die Ergebnisse: `Series (30,)` hat eine Dimension mit der
Länge 30, `DataFrame (30, 2)` hat 30 Zeilen und 2 Spalten (<DocLink api="DataFrame.shape" />). Eine
Series wird mit Name und dtype am Ende ausgegeben, ein DataFrame als Tabelle. Auch eine Liste mit
nur einem Namen, `readings[["temp_c"]]`, liefert einen DataFrame mit einer einzigen Spalte.

**Zugriff als Attribut.** Du siehst vielleicht auch `readings.temp_c`. Das liefert dieselbe Spalte
und ist kürzer. Klammern sind die sicherere Gewohnheit:

- Ein Name muss wie eine Python-Variable aussehen. Eine Spalte `"temp c"` lässt sich nur als
  `readings["temp c"]` schreiben.
- Ein Spaltenname kann mit einer Methode kollidieren. Die Tabelle `rota` hat eine Spalte `shift`,
  ein DataFrame aber auch eine Methode `shift`. `rota.shift` liefert die Methode, `rota["shift"]` die
  Spalte.
- In Klammern darf ein beliebiger Ausdruck stehen, etwa eine Variable, die den Namen enthält:
  `readings[name]`.

Ein Name, den es nicht gibt, löst einen `KeyError` aus, beim Attributzugriff einen
`AttributeError`. Beides schlägt laut fehl. Ein weiterer Stolperstein: `readings["module_id", "temp_c"]`
ohne die innere Liste ist ebenfalls ein `KeyError`, weil pandas das Komma als einen einzigen
Schlüssel aus zwei Teilen liest.

<TryThis>

- Vertausche die Reihenfolge: `readings[["temp_c", "module_id"]]`. Welche Spalte steht jetzt vorn?
- Wähle drei Spalten und häng <DocLink api="DataFrame.head" /> an, um nur ein paar Zeilen zu sehen:
  `readings[["module_id", "taken_at", "co2_ppm"]].head()`.
- Probiere `readings["temperature"]`. Welchen Fehler bekommst du, und was nennt er?
- Lade `rota = pd.read_csv("rota.csv")` und gib `rota.shift` aus, dann `rota["shift"]`.

</TryThis>

<SqlCompare pair={sql.pick}>

Die Liste in den doppelten Klammern ist die Spaltenliste nach `SELECT`, in derselben Reihenfolge.
`SELECT *` ist die ganze Tabelle, wie `readings` allein. Der Unterschied: pandas behält den Index
neben den gewählten Spalten, SQL liefert nur, was du nennst.

</SqlCompare>

**Fazit:** `df["spalte"]` liefert eine Series, `df[["a", "b"]]` einen DataFrame mit den Spalten in
der Reihenfolge deiner Liste. Nimm Klammern statt `df.spalte`: Sie funktionieren für jeden Namen und
kollidieren nie mit einer Methode.
