<script>
	import PythonPanel from '#lib/python/PythonPanel.svelte';
	import DocLink from '#lib/ui/DocLink.svelte';
	import TryThis from '#lib/ui/TryThis.svelte';
	import Lesson from './Lesson.svelte';
	import examples from './examples.ts';
</script>

CSV ist die schlichteste Datei für eine Tabelle, aber Daten kommen auch als JSON, von Loggern und
Webdiensten, und als Excel-Arbeitsmappen, von Menschen. pandas liest beides in denselben DataFrame.
Das Gewächshaus hat von beidem eine: den Export des Loggers in Kepler, `kep_logger.json`, und die
Liefertabelle der Missionskontrolle, `supply_sheet.xlsx`. Beide liegen neben den CSV-Dateien im
Arbeitsverzeichnis der Panels.

## JSON: flach und verschachtelt

Die Funktion <DocLink api="read_json" /> liest JSON, das schon die Form einer Tabelle hat: eine
Liste von Datensätzen, ein Objekt pro Zeile, oder ein Objekt aus Spalten, ein inneres Objekt pro
Spalte (das Standard-`orient` für ein Objekt). Der Logger in Kepler packt seine Datensätze aber in einen Kopf.
Geh Schritt für Schritt durch, was pandas daraus macht:

<Lesson which="json" />

<PythonPanel code={examples.readJson} />

`read_json` ergibt 6 Zeilen und 5 Spalten. Die Felder des Kopfs stehen in jeder Zeile, und jeder
Datensatz steckt als Ganzes, als dict, in der Spalte `readings`: nicht die Tabelle, die du willst.
`exported_at` ist schon ein Datum, weil `read_json` Spalten umwandelt, deren Namen nach Datum
aussehen, etwa Namen, die auf `_at` enden.

Die Funktion <DocLink api="json_normalize" /> baut die Tabelle stattdessen aus den Datensätzen.
`record_path="readings"` sagt, wo die Liste steht, und `meta=` kopiert Felder des Kopfs in jede
Zeile. Es arbeitet auf Python-Objekten, nicht auf einer Datei, deshalb liest `json.load` die Datei
zuerst:

<PythonPanel code={examples.normalize} />

- Innere Schlüssel werden zu Spalten, mit einem Punkt verbunden: `air.humidity_pct` und
  `air.co2_ppm`.
- Nur der Datensatz von 16:00 hat ein `event`, den Neustart nach dem Ausfall des Loggers, deshalb
  bekommen die anderen Zeilen `NaN`. Der Ausfall selbst hinterlässt gar keine Datensätze: Der Export
  springt von 12:00 auf 16:00.
- `json_normalize` wandelt keine Datumswerte um: `taken_at` kommt als Text heraus, und das Panel
  macht mit `pd.to_datetime` Datumswerte daraus, was Kapitel 9 erklärt.

## Excel: Blätter und Titelzeilen

Die Funktion <DocLink api="read_excel" /> liest ein Blatt einer Arbeitsmappe. pandas braucht dafür ein
zusätzliches Paket: `openpyxl` ist der Standard für `.xlsx`. Das Python in deinem Browser hat es
nicht, aber es hat `python-calamine`, einen schnellen Leser, deshalb übergeben die Panels
`engine="calamine"`. Auf deinem eigenen Rechner installierst du eins der beiden (`pip install
openpyxl`, dann kannst du `engine` weglassen). Ohne beide wirft `read_excel` einen `ImportError`.

Das Blatt "Shipments" beginnt mit zwei Titelzeilen und einer leeren Zeile:

<Lesson which="excel" />

<PythonPanel code={examples.excel} />

- Ohne `skiprows` nimmt pandas die erste Zeile als Kopfzeile: Die erste Spalte heißt dann
  „Selene Greenhouse – supplies from Earth“, und die echte Kopfzeile landet in den Daten. `header=3`
  bewirkt dasselbe wie `skiprows=3`.
- Die Zellen behalten ihre Typen: `eta` und `arrived` sind `datetime64` ganz ohne `parse_dates`,
  `perishable` ist `bool`, und die drei Lieferungen von Flug R-17, die noch nicht angekommen sind,
  bekommen `NaT`.
- `sheet_name` wählt das Blatt nach Name oder Position; der Standard `0` ist das erste Blatt.

## Mehrere Blätter

`sheet_name=None` liest jedes Blatt in ein dict, Blattname → DataFrame. Die anderen Optionen gelten
für jedes Blatt: Mit zusätzlich `skiprows=3` verlöre "Runs" seine Kopfzeile, und seine erste Spalte
hieße `R-16`. Lies "Shipments" deshalb für sich:

<PythonPanel code={examples.sheets} />

Die Spalte `run` verbindet die beiden Blätter, also stellt ein <DocLink api="DataFrame.merge" />
(Kapitel 7) Startdatum und Fracht ihres Flugs neben jede Lieferung.

<TryThis>

- Lies das Blatt "Runs" mit `sheet_name=1`. Ist es dasselbe wie `sheet_name="Runs"`?
- Ergänze `sep="_"` bei `json_normalize`: Die inneren Spalten heißen jetzt `air_humidity_pct` und
  `air_co2_ppm`.
- Lass `meta=` weg (oder ruf `pd.json_normalize(doc["readings"])` auf): Wie viele Spalten bleiben? (5)
- Lies nur die ersten drei Spalten der Lieferungen mit `usecols="A:C"`, so wie Excel Spalten
  benennt.

</TryThis>

**Fazit:** `read_json` liest JSON, das schon eine Tabelle ist; für Datensätze, die in einem Kopf
stecken, lädst du die Datei mit `json.load` und machst sie mit `json_normalize(record_path=…,
meta=…)` flach. `read_excel` liest ein Blatt (`sheet_name`, nach Name oder Position, `None` für
alle), überspringt Titelzeilen mit `skiprows` und behält Datumswerte und Wahrheitswerte so, wie sie
im Blatt stehen; es braucht ein installiertes `openpyxl` oder `python-calamine`.
