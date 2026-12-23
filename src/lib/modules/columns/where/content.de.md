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

Um 06:50 misst ARI 31.8 °C, und zwei Minuten später steht im Logbuch: "ARI heater spiked to 31.8
C; reset". Der Wert ist falsch: Die Heizung
hat gesponnen, so warm war das Modul nie. Du willst die Zeile nicht löschen, nur diese eine
Temperatur ausblenden.

Das erledigt <DocLink api="Series.mask" />. `readings["temp_c"].mask(readings["temp_c"] > 30)` nimmt
eine Bedingung, also eine boolesche Maske wie im Kapitel über das Filtern, und ersetzt die Werte,
**wo sie `True` ist**. Alles andere bleibt. Der Ersatz ist `NaN`, solange du keinen anderen Wert
angibst.

<StepPlayer code={frames.mask} start="compute" />

Anders als bei `df[maske]` wird nichts herausgefiltert: Das Ergebnis hat alle 30 Zeilen und denselben
Index. Nur Werte haben sich geändert.

Das Gegenteil ist <DocLink api="Series.where" />: Es behält die Werte, wo die Bedingung `True` ist,
und ersetzt die übrigen. `temp.where(temp <= 30)` liefert also dasselbe wie `temp.mask(temp > 30)`.
Nimm, was sich besser liest: `mask` sagt, was du entfernst, `where` sagt, was du behältst.

Willst du für beide Fälle einen Wert wählen, nimm `np.where(bedingung, a, b)` aus NumPy: Wo die
Bedingung `True` ist, kommt `a`, sonst `b`. Zurück kommt ein einfaches NumPy-Array, keine Series. In
eine Tabelle bringst du es mit `assign`, das das Array Zeile für Zeile übernimmt.

<PythonPanel code={examples.where} />

Die erste Tabelle zeigt die Zeilen 22 und 23 vorher und nachher: 26.8 bleibt, 31.8 wird zu `NaN`. `where` mit der umgekehrten Bedingung ist identisch (`True`), und die bereinigte
Series hat 2 fehlende Werte: den Ausreißer und den Sensorausfall von Plato von vorhin.

Der zweite Block beschriftet jede Messung mit `np.where`. Der Typ ist `ndarray`. Zeile 23 ist `warm`.
Zeile 26 ist `ok`, obwohl ihre Temperatur fehlt: `NaN > 25` ist `False`, also landet sie im
"sonst"-Zweig. Wenn fehlende Werte wichtig sind, behandle sie vor dem Beschriften.

## Kappen statt leeren

Es gibt eine zweite Möglichkeit, mit einem Wert über 30 umzugehen: ihn zu **kappen**. `where` und
`mask` nehmen ein zweites Argument, den Wert, der statt `NaN` eingesetzt wird.
`temp.mask(temp > 30, 30)` lässt jede Messung bis 30 in Ruhe und schreibt 30 in jede Messung darüber.

<PythonPanel code={examples.cap} />

Der ARI-Ausreißer wird zu `30.0` statt zu `NaN` und zählt damit in jeder Rechnung weiter mit. Das
Maximum der gekappten Spalte ist 30.0, das der geleerten 26.8. Auch die Mittelwerte unterscheiden sich
(der Mittelwert überspringt `NaN`): 23.03 für die Rohspalte, 22.97 für die gekappte und 22.72 für die
geleerte.

Kappen passt zu einem Sensor, der wirklich bei 30 sättigt. Bei einem Heizungsausreißer erfindet es eine
Messung, die es nie gab, und Leeren ist die ehrlichere Wahl.

Die letzte Zeile zeigt eine Falle. `temp.where(temp <= 30, 30)` sieht wie dieselbe Kappung aus, aber
`NaN <= 30` ist `False`, also bekommt auch Platos Aussetzer in Zeile 26 eine 30.0, und die Lücke ist
weg. Bei `mask` ist `NaN > 30` dagegen `False`, und die Lücke bleibt. Wenn eine Bedingung auf `NaN`
trifft, frag dich, in welchem Zweig der Wert landet.

<TryThis>

- Ändere den Ersatz: `temp.mask(temp > 30, 25.0)` schreibt 25.0 statt `NaN`.
- Führe `temp.where(temp > 30)` allein aus. Was bleibt übrig, und welchen dtype hat das Ergebnis?
- Beschrifte drei Fälle mit einem verschachtelten Aufruf: `np.where(temp > 30, "glitch", np.where(temp > 25, "warm", "ok"))`.

</TryThis>

<SqlCompare pair={sql.clean}>

`mask` ist ein `CASE`-Ausdruck: Gilt die Bedingung, setze `NULL` ein, sonst behalte den Wert. Der
ARI-Ausreißer von 31.8 °C wird zu `NULL`. Platos Aussetzer bleibt `NULL`, denn `NULL > 30` ist nicht
wahr, und der `ELSE`-Zweig behält ihn.

</SqlCompare>

<SqlCompare pair={sql.label}>

`np.where` mit zwei Beschriftungen ist `CASE WHEN … THEN … ELSE … END`. 8 Messungen liegen über
25 °C und bekommen `warm`. Schau dir Platos Aussetzer an, Label 26: Beide Seiten nennen ihn `ok`. In
pandas ist `NaN > 25` `False`, also nimmt `np.where` den zweiten Wert; in SQL ist `NULL > 25` nicht
wahr, also nimmt `CASE` den `ELSE`-Zweig. Eine fehlende Messung wird stillschweigend zu `ok`. Ist das
falsch, gib ihr zuerst einen eigenen Zweig: `WHEN temp_c IS NULL THEN …`, oder in pandas `np.select`
mit einer Bedingung `readings["temp_c"].isna()`.

</SqlCompare>

**Fazit:** `mask(bed)` ersetzt die Werte, wo `bed` `True` ist, `where(bed)` behält sie. Beide liefern
alle Zeilen, mit `NaN` als Standardersatz; ein zweites Argument schreibt stattdessen einen Wert ein,
und das kappt. Für je einen Wert pro Fall nimmst du `np.where`, das ein
Array zurückgibt.
