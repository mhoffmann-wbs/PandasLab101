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

In der Packliste stehen zwei Hefe-Zeilen für Lieferung S-0008: gleiche Menge, gleiches Datum, gleiche
Notiz. Jemand hat die Zeile doppelt getippt. Du willst sie nur einmal haben, sonst zählt die Summe die
Hefe doppelt.

pandas hat zwei Werkzeuge. <DocLink api="DataFrame.duplicated" /> liefert eine boolesche Maske, `True`
für jede Zeile, die eine frühere wiederholt. <DocLink api="DataFrame.drop_duplicates" /> entfernt
diese Zeilen. Probiere es an der Datei, wie sie getippt wurde:

<StepPlayer code={frames.typed} start="dedupe" />

Es passiert nichts. Die beiden Zeilen sind so, wie sie getippt wurden, keine Duplikate: In der einen
steht `yeast`, in der anderen `Yeast`, und pandas vergleicht Text exakt. (Auch um `Potassium nitrate`
stehen überflüssige Leerzeichen.) Du musst den Text zuerst bereinigen. <DocLink api="DataFrame.assign" />
ersetzt die Spalte `Item` durch eine bereinigte Kopie, gebaut mit <DocLink api="Series.str.strip" /> und <DocLink api="Series.str.lower" />:

<StepPlayer code={frames.clean} start="dedupe" />

Jetzt stimmen die Zeilen in jeder Spalte überein, und die zweite fliegt raus. In pandas:

<PythonPanel code={examples.dupes} />

- `manifest.duplicated().sum()` ist bei den Rohdaten 0. Nach dem Bereinigen ist `duplicated()` nur
  für Zeile 3 `True`, die zweite Hefe-Zeile. Das erste Vorkommen wird nie markiert.
- `drop_duplicates()` liefert die 6 übrigen Zeilen mit den ursprünglichen Labels (0, 1, 2, 4, 5, 6).
- Standardmäßig müssen alle Spalten übereinstimmen. Mit `subset` nennst du die Spalten, die ein
  Duplikat ausmachen. `harvests.drop_duplicates(subset="planting_id")` behält eine Ernte pro
  Pflanzung: Aus 15 Zeilen werden 8, und behalten wird jeweils die erste Ernte einer Pflanzung (1, 2,
  3, 5, 6, 7, 8, 12).
- `keep` bestimmt, welche Zeile übrig bleibt: `"first"` (Standard), `"last"` oder `False`, um jede
  Zeile mit Zwilling zu entfernen.

<TryThis>

- Nimm im Ernte-Beispiel `keep="last"`. Welche Ernte-IDs bleiben jetzt?
- Mit `keep=False` lässt `harvests.drop_duplicates(subset="planting_id", keep=False)` nur die
  Pflanzungen mit genau einer Ernte übrig. Wie viele Zeilen, und welche IDs?
- Zähle, wie viele Lieferungsnummern sich wiederholen: `clean.duplicated(subset="Shipment No").sum()`.
- Schau dir die Zeilen an, statt sie zu löschen: `clean[clean.duplicated(keep=False)]` zeigt beide
  Hefe-Zeilen.

</TryThis>

## Die größte behalten

`keep="first"` behält die erste Zeile in der aktuellen Reihenfolge der Tabelle, nicht die beste. Sagen wir,
du willst von jeder Pflanzung nur die größte Ernte. Bevor du etwas löschst, sieh dir an, was wegfiele:
Mit `duplicated("planting_id", keep=False)` teilen 13 der 15 Ernten ihre Pflanzung mit einer anderen.
Sortiere dann so, dass die gewünschte Zeile in jeder Gruppe **zuletzt** kommt, und behalte die letzte. Der
zweite Sortierschlüssel `harvest_id` sorgt dafür, dass die Reihenfolge auf jedem Rechner gleich ist, wenn
zwei Ernten gleich schwer sind.

<PythonPanel code={examples.biggest} />

Das Ergebnis hat eine Zeile pro Pflanzung, insgesamt 8. Pflanzung 7 zeigt den Unterschied: Ihre größte
Ernte ist 9 (1.4 kg), während `drop_duplicates(subset="planting_id")` von oben Ernte 2 (1.2 kg)
behalten hat, die erste in der Tabelle.

<SqlCompare pair={sql.planting}>

`drop_duplicates` auf den gewählten Spalten ist `SELECT DISTINCT`: Die 15 Ernten stammen aus 8
Pflanzungen. Der Unterschied: `drop_duplicates` behält ganze Zeilen und ihren Index (mit `keep`
wählst du, welche der Dubletten), `DISTINCT` behält nur die Spalten, die du auswählst.

</SqlCompare>

**Fazit:** `duplicated()` markiert Wiederholungen, `drop_duplicates()` entfernt sie. Text muss exakt
übereinstimmen, bereinige also zuerst Groß-/Kleinschreibung und Leerzeichen. `subset` wählt die
zählenden Spalten, `keep` welche Zeile einer Gruppe überlebt.
