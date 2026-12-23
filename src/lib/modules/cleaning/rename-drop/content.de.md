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

Die Spalten von `earth_manifest.csv` sind unhandlich: `Shipment No` hat ein Leerzeichen und
Großbuchstaben, du kannst also nicht `manifest.Shipment No` schreiben und musst dir in jedem `["…"]`
die genaue Schreibweise merken. Üblich ist, sie in kurze Kleinbuchstaben-Namen umzubenennen und
Spalten zu entfernen, die du nicht brauchst.

Die Methode <DocLink api="DataFrame.rename" /> bekommt `columns=` und ein Dict von altem zu neuem Namen. Es
liefert einen neuen Frame und lässt das Original unberührt. <DocLink api="DataFrame.drop" /> mit
`columns=` tut dasselbe zum Entfernen. Geh ein Umbenennen mit anschließendem Entfernen Schritt für
Schritt durch:

<StepPlayer code={frames.tidy} start="rename" />

Im ersten Schritt sind die umbenannten Spalten markiert, im zweiten die entfernte Spalte `Notes`. Die
Zeilen ändern sich nicht. In pandas:

<PythonPanel code={examples.tidy} />

- `rename` ändert nur die Namen im Dict (die übrigen Spalten, `Shipped` und `Notes`, behalten ihre
  Namen). Ein Name, den es nicht gibt, wird **stillschweigend ignoriert**: `Colour` umzubenennen
  ändert nichts und löst keinen Fehler aus. Prüfe das Ergebnis, wenn ein Rename nichts zu tun
  scheint, meist ist es ein Tippfehler oder ein verirrtes Leerzeichen im alten Namen.
- Um alle Namen auf einmal zu bereinigen, arbeitest du direkt mit <DocLink api="DataFrame.columns" />:
  `manifest.columns.str.lower().str.replace(" ", "_")` macht jeden Namen klein und ersetzt
  Leerzeichen durch Unterstriche. Weise das Ergebnis wieder `manifest.columns` zu.
- `drop(columns=["notes"])` liefert einen Frame ohne `notes`, hier mit `head(3)` angezeigt (siehe
  <DocLink api="DataFrame.head" />). Das Original behält seine fünf Spalten: Wie `rename` gibt
  `drop` einen neuen Frame zurück und lässt deinen in Ruhe, bis du das Ergebnis zuweist.

<TryThis>

- Benenne eine einzelne Spalte um: `manifest.rename(columns={"qty": "quantity"})`, und gib die Spalten
  aus.
- Entferne eine Spalte, die es nicht gibt: `manifest.drop(columns=["colour"])`. Anders als `rename`
  löst das einen `KeyError` aus. Mit `errors="ignore"` wird er unterdrückt.
- Entferne zwei Spalten auf einmal, indem du beide auflistest:
  `manifest.drop(columns=["notes", "shipped"])`.
- Mit den bereinigten Namen kannst du `manifest.item` statt `manifest["item"]` schreiben. Warum
  ging das beim ursprünglichen `Shipment No` nie?
- Gib eine Funktion statt eines Dicts an: `pd.read_csv("earth_manifest.csv").rename(columns=str.lower)`
  macht jeden Namen klein, aber aus `Shipment No` wird `shipment no`: Das Leerzeichen bleibt.
- Mit <DocLink api="DataFrame.add_prefix" /> setzt du Text vor jeden Namen: `manifest.add_prefix("m_").columns`
  beginnt mit `m_shipment_no`. `add_suffix` hängt ihn hinten an.
- Mit <DocLink api="DataFrame.set_axis" /> ersetzt du alle Namen nach Position:
  `manifest.set_axis(["no", "item", "qty", "date", "note"], axis=1)`. Eine Liste der falschen Länge löst
  einen `ValueError` aus, anders als ein Tippfehler bei `rename`.

</TryThis>

<SqlCompare pair={sql.tidy}>

SQL benennt mit `AS` in der Spaltenliste um, und eine Spalte entfernen heißt, sie wegzulassen.
Wo pandas also nennt, was wegfällt, nennt SQL, was bleibt. Wie `rename` und `drop` lässt die Abfrage
die gespeicherte Tabelle, wie sie ist.

</SqlCompare>

**Fazit:** `rename(columns={alt: neu})` korrigiert Namen und überspringt unbekannte still,
`columns.str.lower().str.replace(" ", "_")` bereinigt alle auf einmal. `drop(columns=[...])` entfernt
Spalten und löst bei unbekannten Namen einen Fehler aus. Beide liefern einen neuen Frame.
