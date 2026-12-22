<script>
	import PythonPanel from '#lib/python/PythonPanel.svelte';
	import DocLink from '#lib/ui/DocLink.svelte';
	import TryThis from '#lib/ui/TryThis.svelte';
	import examples from './examples.ts';
</script>

Das schlichte `pd.read_csv("readings.csv")` funktioniert, aber es rät: Es liest jede Spalte, lässt
Datumsangaben als Text und macht aus einer Spalte mit Lücke Gleitkommazahlen. <DocLink api="read_csv" />
hat Parameter für genau diese Fälle, damit du gleich die Tabelle bekommst, die du willst, statt sie
hinterher zu reparieren. Vier davon decken die meisten Dateien ab (siehe auch <DocLink guide="io" label="den Leitfaden zu IO tools" />):

- `usecols` nennt die Spalten, die gelesen werden. Die übrigen werden übersprungen.
- `parse_dates` nennt die Spalten, die zu echten Zeitstempeln werden.
- `dtype` ordnet einem Spaltennamen den Typ zu, den die Spalte haben soll, statt des geratenen.
- `na_values` nennt zusätzliche Zeichenketten, die "fehlt" bedeuten und zu `NaN` werden.

Das Beispiel nutzt die ersten drei am Sensorprotokoll. Hier gibt es nichts durchzuspielen, der Kern
steckt in den ausgegebenen Dtypes:

<PythonPanel code={examples.options} />

- `usecols`: Nur `reading_id`, `taken_at` und `co2_ppm` kommen an. Temperatur und Luftfeuchte fehlen,
  das spart bei einer großen Datei Speicher.
- `parse_dates`: `taken_at` ist jetzt `datetime64[us]` statt `str`. Die Werte sehen gleich aus, aber
  du kannst jetzt mit ihnen rechnen (Kapitel 9).
- `dtype`, erster Eintrag: `reading_id` ist `str`. Eine Kennung ist ein Etikett, keine Menge, also
  sollte man sie nicht versehentlich addieren können.
- `dtype`, zweiter Eintrag: `co2_ppm` ist `Int64` mit großem I. Das ist der Integer-Typ von pandas,
  der Lücken erlaubt: Er behält ganze Zahlen _und_ verträgt einen fehlenden Wert. Der fehlende Wert
  erscheint als `<NA>`, und die Werte stehen als `832` da statt als `832.0`. Die letzte Ausgabe
  wählt die Lücke mit <DocLink api="Series.isna" /> aus: Messung 17, Kepler um 06:40.

Der vierte Parameter, `na_values`, zählt, wenn eine Datei "fehlt" auf eigene Art schreibt. Die
`earth_manifest.csv` der Missionskontrolle hat `unknown` in der Spalte `Qty`. Das Wort kennt pandas
nicht, es bleibt also Text. Sag es ihm: `pd.read_csv("earth_manifest.csv", na_values=["unknown"])`.
Standardmäßig behandelt pandas schon das leere Feld, `NA`, `n/a` und ein paar weitere Schreibweisen
als fehlend. Deshalb wurde der Wert `n/a` in `Shipped` in derselben Datei ohne Hilfe zu `NaN`.

<TryThis>

- Entferne `usecols`. Wie viele Spalten hat die Tabelle jetzt? Welchen Dtype behält `reading_id`,
  wenn du auch den `dtype`-Eintrag dafür streichst?
- Entferne den `dtype`-Eintrag für `co2_ppm`. Die Lücke wird zu `NaN` und die Spalte wieder zu
  `float64`.
- Lies `earth_manifest.csv` mit `na_values=["unknown"]`. Welche Zeile hat jetzt `NaN` in `Qty`? Gib
  den Dtype der Spalte aus: Er ist weiterhin `str`, weil die anderen Werte Einheiten wie `25 kg`
  enthalten.

</TryThis>

**Fazit:** Sag `read_csv`, was du erwartest: `usecols` für die Spalten, `parse_dates` für
Zeitstempel, `dtype` für Kennungen und für ganze Zahlen mit Lücken (`"Int64"`) und `na_values` für
selbstgemachte "fehlt"-Wörter. Prüfe danach wie immer die `dtypes`.
