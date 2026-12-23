<script>
	import PythonPanel from '#lib/python/PythonPanel.svelte';
	import DocLink from '#lib/ui/DocLink.svelte';
	import TryThis from '#lib/ui/TryThis.svelte';
	import examples from './examples.ts';
</script>

Ein Ergebnis, das nur in deinem Notebook lebt, ist nicht fertig. Jemand will die Erntesummen als Datei,
eine Webseite will sie als JSON, ein späteres Skript will sie genau so zurück, wie sie waren. Jedes
Format hat seine eigenen Eigenheiten, und die meisten Überraschungen drehen sich um zwei Dinge: was
mit dem **Index** passiert und was mit den **Dtypes**. Einen Überblick gibt der <DocLink guide="io" label="Leitfaden zu IO tools" />.

Das Beispiel fasst die Ernten pro Pflanzung zusammen: Gesamtkilogramm, Datum der letzten Ernte und
deren Güteklasse, wobei `grade` eine `category` ist:

<PythonPanel code={examples.csv} />

Die Methode <DocLink api="DataFrame.to_csv" /> schreibt, was `print` zeigt, eine Zeile pro Zeile der Tabelle, und
`open(...).read()` gibt die Datei wieder aus, sodass du den genauen Text siehst.

- Standardmäßig wird der **Index als erste Spalte** geschrieben. Nach dem `groupby` ist der Index
  `planting_id`, also sind es Daten, und sie gehören in die Datei. Er steht dort unter seinem
  Namen, das ist in Ordnung.
- Nimm zuerst <DocLink api="DataFrame.reset_index" />, wenn du `planting_id` als gewöhnliche Spalte
  willst, und dann `index=False`, damit die Datei keine zweite Kopie enthält. Ohne `index=False`
  wird auch ein einfacher Zeilennummern-Index geschrieben, mit **leerer Kopfzeile**: Die erste Zeile
  beginnt mit einem Komma (`,planting_id,kg,...`) und die erste Datenzeile mit `0`.
- `index=False` allein, auf `totals`, würde die Ids wegwerfen und nur die Werte übrig lassen. Prüfe,
  was im Index steht, bevor du ihn verwirfst.

Liest du so eine Datei wieder ein, zeigt sich die zweite Eigenheit. Eine CSV ist reiner Text und hat
deshalb keine Dtypes:

<PythonPanel code={examples.roundtrip} />

Das erste `read_csv` liefert `last_harvest` und `grade` als `str` zurück: `datetime64` und
`category` sind weg. Ein Index, der ohne `index=False` geschrieben wurde, käme außerdem als Spalte
namens `Unnamed: 0` zurück. Das zweite Einlesen stellt die Typen mit `parse_dates` und `dtype` von
Hand wieder her (siehe <DocLink api="read_csv" />), aber du musst sie kennen. Das ist der Preis für
ein Format, das jeder öffnen kann.

Für Web-Werkzeuge schreibt <DocLink api="DataFrame.to_json" /> JSON. `orient="records"` ergibt eine
Liste von Objekten, eines pro Zeile, was die meisten JavaScript-Programme erwarten:

<PythonPanel code={examples.json} />

- `date_format="iso"` schreibt Zeitstempel als Text wie `2041-03-11T00:00:00.000`. Lässt du es weg,
  warnt pandas, dass der Standard veraltet ist, und schreibt Millisekunden seit 1970, eine lange
  Zahl wie `2246572800000`.
- `orient="records"` lässt den Index weg, setze ihn also vorher zurück, wenn er Daten enthält. Andere
  `orient`-Werte behalten ihn: Der Standard `"columns"` verschachtelt die Werte unter Spaltenname und
  Index-Label, `"split"`, `"index"` und `"table"` ordnen sie anders an.
- Das Gegenstück <DocLink api="read_json" /> liest es zurück. JSON kennt nur Zahlen und Text, also kommt
  `last_harvest` als `str` zurück und `grade` ebenfalls als `str`, derselbe Verlust wie bei CSV
  (`read_json` kann Datumsspalten umwandeln, aber nur bei Spaltennamen, die es erkennt, und
  `last_harvest` gehört nicht dazu).

**Parquet** ist das Format, das die Dtypes behält: Die Typen stehen neben den Werten in der Datei,
und die Datei ist kompakt. Es braucht das Paket `pyarrow`, das im Browser-Panel fehlt, deshalb ist
dies Code für deinen eigenen Rechner (`pip install pyarrow`):

```python
import pandas as pd

harvests = pd.read_csv("harvests.csv", parse_dates=["harvested"])
harvests["grade"] = harvests["grade"].astype("category")
totals = harvests.groupby("planting_id").agg(
    kg=("kg", "sum"), last_harvest=("harvested", "max"), grade=("grade", "last")
).round({"kg": 1})
totals.to_parquet("totals.parquet")

back = pd.read_parquet("totals.parquet")
print(back.dtypes)
print(back.index.name)
```

Die Funktionen <DocLink api="DataFrame.to_parquet" /> und <DocLink api="read_parquet" /> liefern `kg` als
`float64`, `last_harvest` als Datum und `grade` als `category`, und der Index `planting_id` kommt
als Index zurück. Die Datei ist binär, du kannst sie nicht in einem Texteditor lesen. Das ist der
Kompromiss: CSV, um eine Tabelle an einen Menschen oder eine Tabellenkalkulation zu geben, JSON für ein
Web-Werkzeug, Parquet für den nächsten pandas-Schritt.

<TryThis>

- Schreibe im ersten Panel `flat` ohne `index=False` und gib die ersten zwei Zeilen aus. Woher kommt
  das Komma am Anfang?
- Schreibe `totals` (nicht `flat`) mit `index=False`. Welche Spalte fehlt, und warum kannst du nicht
  mehr erkennen, zu welcher Pflanzung eine Zeile gehört?
- Lies `flat.csv` mit `pd.read_csv("flat.csv", index_col="planting_id")` und vergleiche mit dem
  ursprünglichen `totals`: Welche Dtypes sind anders?
- Ändere das JSON-Panel auf `orient="split"` und sieh dir den Text an.

</TryThis>

**Fazit:** `to_csv` schreibt den Index mit, entscheide also: `reset_index()`, wenn er Daten enthält,
dann `index=False`. CSV und JSON vergessen `datetime64` und `category`; stelle sie mit `parse_dates`
und `dtype` wieder her. `to_json(orient="records", date_format="iso")` ist die übliche Form für
Web-Werkzeuge. Parquet behält die Dtypes und ist das Format, um einen Frame an den nächsten
pandas-Schritt zu übergeben.
