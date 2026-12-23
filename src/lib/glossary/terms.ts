// The glossary (route `[lang=lang]/glossary/`), copied from StatLab101 and filled with pandas terms.
// Every term names the modules that explain it and, where there is one, the pandas docs page.
import type { DocRef } from '#lib/docs/pandas.ts';
import type { Localized } from '#lib/i18n/langs.ts';
import { getModule } from '#lib/modules/registry.ts';

export interface GlossaryTerm {
	/** Stable kebab-case id; used as the anchor (`/glossary/#boolean-mask`). */
	id: string;
	term: Localized;
	definition: Localized;
	/** Modules that explain the term, as 'chapter/slug' (1–3). */
	modules: string[];
	/** The pandas documentation of the term (built by `docs/pandas.ts`). */
	docs?: DocRef[];
	/** Ids of related terms. */
	see?: string[];
}

export const terms: GlossaryTerm[] = [
	// Data structures
	{
		id: 'series',
		term: { en: 'Series', de: 'Series' },
		definition: {
			en: 'One column of values with one dtype, plus an index that labels every value. Selecting one column of a DataFrame gives a Series.',
			de: 'Eine Spalte von Werten mit einem dtype, dazu ein Index, der jeden Wert beschriftet. Wählst du eine Spalte eines DataFrames, bekommst du eine Series.'
		},
		modules: ['frames/series'],
		docs: [{ api: 'Series' }],
		see: ['dataframe', 'index', 'dtype']
	},
	{
		id: 'dataframe',
		term: { en: 'DataFrame', de: 'DataFrame' },
		definition: {
			en: 'A table: named columns that share one index. Each column is a Series with its own dtype.',
			de: 'Eine Tabelle: benannte Spalten, die sich einen Index teilen. Jede Spalte ist eine Series mit eigenem dtype.'
		},
		modules: ['frames/dataframe', 'frames/creating'],
		docs: [{ api: 'DataFrame' }],
		see: ['series', 'index', 'dtype']
	},
	{
		id: 'index',
		term: { en: 'Index', de: 'Index' },
		definition: {
			en: 'The row labels of a Series or DataFrame. By default the numbers 0, 1, 2, …; set_index makes a column the index. Operations between two objects match rows by these labels.',
			de: 'Die Zeilenbeschriftungen einer Series oder eines DataFrames. Standardmäßig die Zahlen 0, 1, 2, …; set_index macht eine Spalte zum Index. Rechnungen zwischen zwei Objekten ordnen Zeilen über diese Labels zu.'
		},
		modules: ['frames/series', 'sorting/sort-index', 'combining/join'],
		docs: [{ api: 'Index' }, { guide: 'indexing' }],
		see: ['alignment', 'label-position', 'multiindex']
	},
	{
		id: 'multiindex',
		term: { en: 'MultiIndex', de: 'MultiIndex' },
		definition: {
			en: 'An index with several levels: every label is a tuple, such as (module, day). groupby on several keys and pivot_table produce one; reset_index turns the levels back into columns.',
			de: 'Ein Index mit mehreren Ebenen: Jedes Label ist ein Tupel, etwa (Modul, Tag). groupby mit mehreren Schlüsseln und pivot_table erzeugen einen; reset_index macht die Ebenen wieder zu Spalten.'
		},
		modules: ['groupby/multiple-keys', 'reshaping/stack-unstack'],
		docs: [{ api: 'MultiIndex' }],
		see: ['index', 'stack-unstack']
	},
	{
		id: 'dtype',
		term: { en: 'dtype', de: 'dtype' },
		definition: {
			en: 'The data type of a column, the same for all its values: int64, float64, bool, str, datetime64, category and others. read_csv guesses one per column; astype changes it.',
			de: 'Der Datentyp einer Spalte, für alle ihre Werte gleich: int64, float64, bool, str, datetime64, category und andere. read_csv rät einen pro Spalte; astype ändert ihn.'
		},
		modules: ['frames/dataframe', 'reading/read-csv', 'reading/read-csv-options'],
		docs: [{ api: 'DataFrame.dtypes' }, { api: 'DataFrame.astype' }],
		see: ['str-dtype', 'category', 'nullable-dtype']
	},
	{
		id: 'str-dtype',
		term: { en: 'str dtype', de: 'dtype str' },
		definition: {
			en: "pandas 3's default dtype for text columns. Missing text is NaN, and the .str methods work on it. Older pandas stored text as object.",
			de: 'Der Standard-dtype für Textspalten in pandas 3. Fehlender Text ist NaN, und die .str-Methoden arbeiten darauf. Ältere pandas-Versionen speicherten Text als object.'
		},
		modules: ['reading/read-csv', 'columns/str-methods'],
		docs: [{ guide: 'text' }],
		see: ['dtype', 'nan']
	},
	{
		id: 'category',
		term: { en: 'category dtype', de: 'dtype category' },
		definition: {
			en: 'A dtype for columns with few distinct values: each value is stored once, and every row keeps only a small integer code. It saves memory, and an ordered category sorts in its own order (pd.cut returns one).',
			de: 'Ein dtype für Spalten mit wenigen verschiedenen Werten: Jeder Wert wird einmal gespeichert, und jede Zeile hält nur einen kleinen Integer-Code. Das spart Speicher, und eine geordnete Kategorie sortiert in ihrer eigenen Reihenfolge (pd.cut liefert eine).'
		},
		modules: ['performance/category', 'columns/binning'],
		docs: [{ guide: 'categorical' }],
		see: ['dtype', 'memory-usage', 'binning']
	},
	{
		id: 'nullable-dtype',
		term: { en: 'Nullable dtype (Int64)', de: 'Nullable dtype (Int64)' },
		definition: {
			en: 'Dtypes with a capital letter, such as "Int64" and "boolean", that can hold a missing value without turning into float. Their missing value is pd.NA, printed as <NA>.',
			de: 'dtypes mit großem Anfangsbuchstaben wie "Int64" und "boolean", die einen fehlenden Wert halten können, ohne zu float zu werden. Ihr fehlender Wert ist pd.NA, gedruckt als <NA>.'
		},
		modules: ['cleaning/missing', 'reading/read-csv-options'],
		docs: [{ api: 'NA' }, { guide: 'missing_data' }],
		see: ['nan', 'dtype']
	},

	// Missing data and cleaning
	{
		id: 'nan',
		term: { en: 'NaN', de: 'NaN' },
		definition: {
			en: '"Not a Number", a float value that pandas uses for a missing value in float and text columns. An int column with a gap becomes float64. NaN == NaN is False (only != is True), and sums skip it.',
			de: '„Not a Number“, ein float-Wert, den pandas für einen fehlenden Wert in float- und Textspalten nimmt. Eine int-Spalte mit einer Lücke wird float64. NaN == NaN ist False (nur != ist True), und Summen überspringen ihn.'
		},
		modules: ['cleaning/missing', 'reading/read-csv'],
		docs: [{ api: 'isna' }, { guide: 'missing_data' }],
		see: ['nat', 'nullable-dtype', 'fillna']
	},
	{
		id: 'nat',
		term: { en: 'NaT', de: 'NaT' },
		definition: {
			en: '"Not a Time", the missing value of datetime and timedelta columns. to_datetime with errors="coerce" gives NaT for text it cannot read.',
			de: '„Not a Time“, der fehlende Wert von datetime- und timedelta-Spalten. to_datetime mit errors="coerce" gibt NaT für Text, den es nicht lesen kann.'
		},
		modules: ['cleaning/coerce', 'time-series/to-datetime'],
		docs: [{ api: 'to_datetime' }],
		see: ['nan', 'coerce', 'datetime64']
	},
	{
		id: 'fillna',
		term: { en: 'Filling and dropping gaps', de: 'Lücken füllen und entfernen' },
		definition: {
			en: 'dropna removes rows (or columns) with missing values; fillna replaces them with a value; ffill and bfill copy the previous or next value into the gap.',
			de: 'dropna entfernt Zeilen (oder Spalten) mit fehlenden Werten; fillna ersetzt sie durch einen Wert; ffill und bfill kopieren den vorigen oder nächsten Wert in die Lücke.'
		},
		modules: ['cleaning/dropna-fillna'],
		docs: [{ api: 'DataFrame.dropna' }, { api: 'DataFrame.fillna' }, { api: 'DataFrame.ffill' }],
		see: ['nan']
	},
	{
		id: 'coerce',
		term: { en: 'errors="coerce"', de: 'errors="coerce"' },
		definition: {
			en: 'An option of to_numeric and to_datetime: a value that cannot be converted becomes NaN or NaT instead of raising an error. Count the new gaps afterwards to see what was lost.',
			de: 'Eine Option von to_numeric und to_datetime: Ein Wert, der sich nicht umwandeln lässt, wird NaN oder NaT, statt einen Fehler auszulösen. Zähl danach die neuen Lücken, um zu sehen, was verloren ging.'
		},
		modules: ['cleaning/coerce'],
		docs: [{ api: 'to_numeric' }, { api: 'to_datetime' }],
		see: ['nan', 'nat']
	},
	{
		id: 'duplicates',
		term: { en: 'Duplicate rows', de: 'Doppelte Zeilen' },
		definition: {
			en: 'Rows that repeat another row, in all columns or in the columns given as subset. duplicated marks them, drop_duplicates removes them; keep says which copy stays.',
			de: 'Zeilen, die eine andere wiederholen, in allen Spalten oder in den als subset angegebenen. duplicated markiert sie, drop_duplicates entfernt sie; keep sagt, welche Kopie bleibt.'
		},
		modules: ['cleaning/duplicates'],
		docs: [{ api: 'DataFrame.duplicated' }, { api: 'DataFrame.drop_duplicates' }],
		see: ['many-to-many']
	},

	// Reading and inspecting
	{
		id: 'csv',
		term: { en: 'CSV file', de: 'CSV-Datei' },
		definition: {
			en: 'Plain text with one row per line and commas between the values. It stores no types, so read_csv guesses a dtype for every column; parse_dates, dtype and na_values correct the guesses.',
			de: 'Reiner Text mit einem Datensatz pro Zeile und Kommas zwischen den Werten. Er speichert keine Typen, deshalb rät read_csv für jede Spalte einen dtype; parse_dates, dtype und na_values korrigieren das.'
		},
		modules: ['reading/read-csv', 'reading/read-csv-options', 'output/to-csv-json'],
		docs: [{ api: 'read_csv' }, { api: 'DataFrame.to_csv' }, { guide: 'io' }],
		see: ['dtype', 'parquet']
	},
	{
		id: 'parquet',
		term: { en: 'Parquet', de: 'Parquet' },
		definition: {
			en: 'A binary, column-oriented file format. Unlike CSV it keeps the dtypes, and it is usually smaller and faster to read.',
			de: 'Ein binäres, spaltenorientiertes Dateiformat. Anders als CSV behält es die dtypes, und es ist meist kleiner und schneller zu lesen.'
		},
		modules: ['output/to-csv-json'],
		docs: [{ api: 'DataFrame.to_parquet' }, { api: 'read_parquet' }],
		see: ['csv']
	},
	{
		id: 'json-normalize',
		term: { en: 'JSON and json_normalize', de: 'JSON und json_normalize' },
		definition: {
			en: 'JSON stores objects and lists, often nested. read_json reads JSON that is already a table; json_normalize turns a list of nested records into rows, with inner keys as columns joined by a dot (air.co2_ppm) and NaN where a record lacks a key.',
			de: 'JSON speichert Objekte und Listen, oft verschachtelt. read_json liest JSON, das schon eine Tabelle ist; json_normalize macht aus einer Liste verschachtelter Datensätze Zeilen, mit inneren Schlüsseln als Spalten, durch einen Punkt verbunden (air.co2_ppm), und NaN, wo einem Datensatz ein Schlüssel fehlt.'
		},
		modules: ['reading/json-excel', 'output/to-csv-json'],
		docs: [{ api: 'read_json' }, { api: 'json_normalize' }],
		see: ['csv', 'excel']
	},
	{
		id: 'excel',
		term: { en: 'Excel workbook', de: 'Excel-Arbeitsmappe' },
		definition: {
			en: 'A file with one or more sheets whose cells keep their types (numbers, dates, booleans). read_excel reads one sheet (sheet_name, None for all as a dict) and needs an extra package such as openpyxl or python-calamine.',
			de: 'Eine Datei mit einem oder mehreren Blättern, deren Zellen ihre Typen behalten (Zahlen, Datumswerte, Wahrheitswerte). read_excel liest ein Blatt (sheet_name, None für alle als dict) und braucht ein zusätzliches Paket wie openpyxl oder python-calamine.'
		},
		modules: ['reading/json-excel'],
		docs: [{ api: 'read_excel' }],
		see: ['csv', 'json-normalize']
	},
	{
		id: 'summary-statistics',
		term: { en: 'Summary statistics', de: 'Kennzahlen' },
		definition: {
			en: 'describe gives count, mean, std, min, the quartiles and max for every numeric column at once; info lists the columns with their dtype and non-missing count.',
			de: 'describe gibt count, mean, std, min, die Quartile und max für jede numerische Spalte auf einmal; info listet die Spalten mit dtype und Zahl der vorhandenen Werte.'
		},
		modules: ['reading/inspect'],
		docs: [{ api: 'DataFrame.describe' }, { api: 'DataFrame.info' }],
		see: ['quantile', 'value-counts']
	},
	{
		id: 'value-counts',
		term: { en: 'Frequency table', de: 'Häufigkeitstabelle' },
		definition: {
			en: 'How often each distinct value occurs. value_counts returns it as a Series, most frequent first; normalize=True gives shares instead of counts.',
			de: 'Wie oft jeder verschiedene Wert vorkommt. value_counts gibt das als Series zurück, den häufigsten zuerst; normalize=True gibt Anteile statt Anzahlen.'
		},
		modules: ['reading/value-counts'],
		docs: [{ api: 'Series.value_counts' }],
		see: ['crosstab', 'size-count']
	},

	// Selecting
	{
		id: 'boolean-mask',
		term: { en: 'Boolean mask', de: 'Boolesche Maske' },
		definition: {
			en: 'A Series of True/False with the same index as the table, usually from a comparison. df[mask] keeps the rows where it is True. Combine masks with &, | and ~, each condition in brackets.',
			de: 'Eine Series aus True/False mit demselben Index wie die Tabelle, meist aus einem Vergleich. df[mask] behält die Zeilen, wo sie True ist. Masken verbindest du mit &, | und ~, jede Bedingung in Klammern.'
		},
		modules: ['selecting/boolean-masks', 'selecting/combining-masks'],
		docs: [{ guide: 'indexing' }],
		see: ['query', 'label-position']
	},
	{
		id: 'label-position',
		term: { en: 'loc and iloc', de: 'loc und iloc' },
		definition: {
			en: 'loc selects by label (index values and column names), iloc by position (0, 1, 2, …). A loc slice includes its end, an iloc slice excludes it, like a Python slice.',
			de: 'loc wählt über Labels (Index-Labels und Spaltennamen), iloc über Positionen (0, 1, 2, …). Ein loc-Slice schließt sein Ende ein, ein iloc-Slice nicht, wie ein Python-Slice.'
		},
		modules: ['selecting/loc-iloc'],
		docs: [{ api: 'DataFrame.loc' }, { api: 'DataFrame.iloc' }],
		see: ['index', 'boolean-mask']
	},
	{
		id: 'query',
		term: { en: 'query', de: 'query' },
		definition: {
			en: 'Filters rows with a condition written as text, in which column names stand for themselves: df.query("temp_c > 25 and module_id == \'ARI\'").',
			de: 'Filtert Zeilen mit einer Bedingung als Text, in dem Spaltennamen für sich selbst stehen: df.query("temp_c > 25 and module_id == \'ARI\'").'
		},
		modules: ['selecting/query'],
		docs: [{ api: 'DataFrame.query' }],
		see: ['boolean-mask']
	},

	// Computing
	{
		id: 'vectorised',
		term: { en: 'Vectorised operation', de: 'Vektorisierte Operation' },
		definition: {
			en: 'One operation on a whole column, such as df["temp_c"] * 1.8 + 32, which pandas runs in compiled code. It gives the same result as a Python loop or apply and is much faster.',
			de: 'Eine Operation auf einer ganzen Spalte, etwa df["temp_c"] * 1.8 + 32, die pandas in kompiliertem Code ausführt. Sie gibt dasselbe Ergebnis wie eine Python-Schleife oder apply und ist viel schneller.'
		},
		modules: ['columns/arithmetic', 'performance/vectorise', 'columns/map-apply'],
		docs: [{ guide: 'enhancingperf' }],
		see: ['alignment', 'axis']
	},
	{
		id: 'alignment',
		term: { en: 'Index alignment', de: 'Ausrichtung am Index' },
		definition: {
			en: 'When two Series meet in an operation, pandas pairs their values by index label, not by position. A label that only one side has gives NaN.',
			de: 'Treffen zwei Series in einer Rechnung aufeinander, paart pandas ihre Werte über die Index-Labels, nicht über die Position. Ein Label, das nur eine Seite hat, gibt NaN.'
		},
		modules: ['columns/arithmetic', 'combining/join'],
		docs: [{ guide: 'dsintro' }],
		see: ['index', 'vectorised']
	},
	{
		id: 'axis',
		term: { en: 'axis', de: 'axis' },
		definition: {
			en: 'Which direction an operation runs: axis=0 (the default) works down the rows, one result per column; axis=1 works across the columns, one result per row.',
			de: 'In welche Richtung eine Operation läuft: axis=0 (der Standard) arbeitet die Zeilen hinunter, ein Ergebnis pro Spalte; axis=1 arbeitet über die Spalten, ein Ergebnis pro Zeile.'
		},
		modules: ['cleaning/missing', 'columns/map-apply', 'combining/concat'],
		docs: [{ guide: 'basics' }],
		see: ['vectorised']
	},
	{
		id: 'method-chaining',
		term: { en: 'Method chaining', de: 'Methodenverkettung' },
		definition: {
			en: 'Writing several steps as one expression, each method called on the result of the one before: df.dropna().assign(…).sort_values(…). It works because these methods return a new object instead of changing the old one.',
			de: 'Mehrere Schritte als ein Ausdruck, jede Methode auf dem Ergebnis der vorigen: df.dropna().assign(…).sort_values(…). Das geht, weil diese Methoden ein neues Objekt zurückgeben, statt das alte zu ändern.'
		},
		modules: ['columns/assign'],
		docs: [{ api: 'DataFrame.assign' }],
		see: ['copy-on-write']
	},
	{
		id: 'binning',
		term: { en: 'Binning', de: 'Binning' },
		definition: {
			en: 'Sorting numbers into ranges (bins), such as cool, ideal and hot. pd.cut uses edges you choose, each bin including its right edge; pd.qcut picks the edges so that every bin holds the same number of values.',
			de: 'Zahlen in Bereiche (Bins) einteilen, etwa kühl, ideal und heiß. pd.cut nimmt Grenzen, die du wählst, und jeder Bin schließt seine rechte Grenze ein; pd.qcut wählt die Grenzen so, dass jeder Bin gleich viele Werte hat.'
		},
		modules: ['columns/binning'],
		docs: [{ api: 'cut' }, { api: 'qcut' }],
		see: ['quantile', 'category']
	},
	{
		id: 'quantile',
		term: { en: 'Quantile', de: 'Quantil' },
		definition: {
			en: 'The value below which a given share of the data lies. The median is the 0.5 quantile; describe shows the quartiles 25 %, 50 % and 75 %.',
			de: 'Der Wert, unter dem ein bestimmter Anteil der Daten liegt. Der Median ist das 0.5-Quantil; describe zeigt die Quartile 25 %, 50 % und 75 %.'
		},
		modules: ['reading/inspect', 'columns/binning'],
		docs: [{ api: 'qcut' }],
		see: ['summary-statistics', 'binning']
	},

	// Sorting
	{
		id: 'stable-sort',
		term: { en: 'Stable sort', de: 'Stabile Sortierung' },
		definition: {
			en: 'A sort that keeps rows with equal keys in their original order. sort_values\' default algorithm doesn\'t promise that; kind="stable" does, and so does sorting by a second key that breaks the tie.',
			de: 'Eine Sortierung, die Zeilen mit gleichem Schlüssel in ihrer ursprünglichen Reihenfolge lässt. Der Standard-Algorithmus von sort_values verspricht das nicht; kind="stable" schon, ebenso ein zweiter Schlüssel, der den Gleichstand auflöst.'
		},
		modules: ['sorting/sort-values'],
		docs: [{ api: 'DataFrame.sort_values' }],
		see: ['rank']
	},
	{
		id: 'rank',
		term: { en: 'Rank', de: 'Rang' },
		definition: {
			en: 'The place of each value in the sorted order. rank leaves the rows where they are; method= decides what tied values get: their average place, the lowest, the highest, or dense places without gaps.',
			de: 'Der Platz jedes Werts in der sortierten Reihenfolge. rank lässt die Zeilen, wo sie sind; method= entscheidet, was gleiche Werte bekommen: den mittleren Platz, den niedrigsten, den höchsten oder dichte Plätze ohne Lücken.'
		},
		modules: ['sorting/rank', 'sorting/nlargest'],
		docs: [{ api: 'Series.rank' }],
		see: ['stable-sort']
	},

	// Grouping
	{
		id: 'split-apply-combine',
		term: { en: 'Split-apply-combine', de: 'Split-apply-combine' },
		definition: {
			en: 'What groupby does: split the rows into groups by a key, apply a function to each group (sum, mean, …), and combine the results into one table with one row per group.',
			de: 'Was groupby macht: die Zeilen nach einem Schlüssel in Gruppen aufteilen, auf jede Gruppe eine Funktion anwenden (sum, mean, …) und die Ergebnisse zu einer Tabelle mit einer Zeile pro Gruppe zusammenfügen.'
		},
		modules: ['groupby/split-apply-combine', 'groupby/agg'],
		docs: [{ api: 'DataFrame.groupby' }, { guide: 'groupby' }],
		see: ['named-aggregation', 'transform', 'group-filter']
	},
	{
		id: 'named-aggregation',
		term: { en: 'Named aggregation', de: 'Benannte Aggregation' },
		definition: {
			en: 'agg with keyword arguments: each one names an output column and says which column and function make it, as in agg(total=("kg", "sum"), harvests=("kg", "count")).',
			de: 'agg mit Schlüsselwortargumenten: Jedes benennt eine Ergebnisspalte und sagt, aus welcher Spalte und Funktion sie entsteht, wie in agg(total=("kg", "sum"), harvests=("kg", "count")).'
		},
		modules: ['groupby/agg'],
		docs: [{ api: 'api.typing.DataFrameGroupBy.agg' }],
		see: ['split-apply-combine']
	},
	{
		id: 'size-count',
		term: { en: 'size vs count', de: 'size und count' },
		definition: {
			en: 'Two ways to count a group: size counts its rows, missing values included; count counts the values that are not missing, per column.',
			de: 'Zwei Arten, eine Gruppe zu zählen: size zählt ihre Zeilen, fehlende Werte eingeschlossen; count zählt die Werte, die nicht fehlen, pro Spalte.'
		},
		modules: ['groupby/size-count'],
		docs: [
			{ api: 'api.typing.DataFrameGroupBy.size' },
			{ api: 'api.typing.DataFrameGroupBy.count' }
		],
		see: ['split-apply-combine', 'nan']
	},
	{
		id: 'transform',
		term: { en: 'transform', de: 'transform' },
		definition: {
			en: "A group operation that returns one value per row instead of one per group: each row gets its group's result, for example the module average next to every reading.",
			de: 'Eine Gruppenoperation, die einen Wert pro Zeile statt pro Gruppe liefert: Jede Zeile bekommt das Ergebnis ihrer Gruppe, zum Beispiel den Modul-Durchschnitt neben jeder Messung.'
		},
		modules: ['groupby/transform'],
		docs: [{ api: 'api.typing.DataFrameGroupBy.transform' }],
		see: ['split-apply-combine', 'group-filter']
	},
	{
		id: 'group-filter',
		term: { en: 'Group filter', de: 'Gruppenfilter' },
		definition: {
			en: 'groupby(…).filter(func) keeps or drops whole groups: func gets each group as a DataFrame and returns True to keep all of its rows.',
			de: 'groupby(…).filter(func) behält oder verwirft ganze Gruppen: func bekommt jede Gruppe als DataFrame und gibt True zurück, um alle ihre Zeilen zu behalten.'
		},
		modules: ['groupby/filter'],
		docs: [{ api: 'api.typing.DataFrameGroupBy.filter' }],
		see: ['split-apply-combine', 'transform']
	},
	{
		id: 'group-apply',
		term: { en: 'groupby apply', de: 'groupby apply' },
		definition: {
			en: 'groupby(…).apply(func) calls func once per group with the group as a DataFrame (without the key columns) and combines what it returns: one value per group gives a Series, returned rows are stacked with the group key in front of their labels. It runs Python per group, so built-in aggregations are faster.',
			de: 'groupby(…).apply(func) ruft func einmal pro Gruppe mit der Gruppe als DataFrame (ohne die Schlüsselspalten) auf und fügt zusammen, was zurückkommt: Ein Wert pro Gruppe ergibt eine Series, zurückgegebene Zeilen werden gestapelt, mit dem Gruppenschlüssel vor ihren Labels. Es führt Python pro Gruppe aus, eingebaute Aggregationen sind deshalb schneller.'
		},
		modules: ['groupby/apply'],
		docs: [{ api: 'api.typing.DataFrameGroupBy.apply' }],
		see: ['split-apply-combine', 'group-filter', 'vectorised']
	},

	// Combining
	{
		id: 'merge',
		term: { en: 'Merge (join on keys)', de: 'Merge (Join über Schlüssel)' },
		definition: {
			en: 'Combines two tables by matching the values of key columns, like a SQL JOIN. Every pair of matching rows becomes one row of the result.',
			de: 'Verbindet zwei Tabellen, indem es die Werte von Schlüsselspalten abgleicht, wie ein SQL-JOIN. Jedes Paar passender Zeilen wird eine Zeile des Ergebnisses.'
		},
		modules: ['combining/merge', 'combining/merge-how'],
		docs: [{ api: 'merge' }, { guide: 'merging' }],
		see: ['join-type', 'many-to-many', 'index-join']
	},
	{
		id: 'join-type',
		term: { en: 'how= (inner, left, right, outer)', de: 'how= (inner, left, right, outer)' },
		definition: {
			en: 'Which rows a merge keeps: inner only rows with a partner, left every row of the left table, right every row of the right one, outer all rows. Missing partners are padded with NaN; indicator=True shows where each row came from.',
			de: 'Welche Zeilen ein Merge behält: inner nur Zeilen mit Partner, left jede Zeile der linken Tabelle, right jede der rechten, outer alle. Fehlende Partner werden mit NaN aufgefüllt; indicator=True zeigt, woher jede Zeile kam.'
		},
		modules: ['combining/merge-how'],
		docs: [{ api: 'DataFrame.merge' }],
		see: ['merge', 'nan']
	},
	{
		id: 'many-to-many',
		term: { en: 'Duplicated rows in a merge', de: 'Vervielfachte Zeilen beim Merge' },
		definition: {
			en: 'If a key occurs several times on both sides, a merge pairs every copy with every copy, and sums over the result count values several times. validate="one_to_many" and similar raise a MergeError when the keys are not as unique as you expect.',
			de: 'Kommt ein Schlüssel auf beiden Seiten mehrfach vor, paart ein Merge jede Kopie mit jeder, und Summen über das Ergebnis zählen Werte mehrfach. validate="one_to_many" und Ähnliche lösen einen MergeError aus, wenn die Schlüssel nicht so eindeutig sind wie erwartet.'
		},
		modules: ['combining/merge-validate'],
		docs: [{ api: 'errors.MergeError' }],
		see: ['merge', 'duplicates']
	},
	{
		id: 'index-join',
		term: { en: 'join', de: 'join' },
		definition: {
			en: 'DataFrame.join is a merge that matches on the index of the other table, by default as a left join. Useful when one table already has the key as its index.',
			de: 'DataFrame.join ist ein Merge, der über den Index der anderen Tabelle abgleicht, standardmäßig als Left Join. Praktisch, wenn eine Tabelle den Schlüssel schon als Index hat.'
		},
		modules: ['combining/join'],
		docs: [{ api: 'DataFrame.join' }],
		see: ['merge', 'index']
	},
	{
		id: 'concat',
		term: { en: 'concat', de: 'concat' },
		definition: {
			en: 'Stacks tables on top of each other (or side by side with axis=1) without matching keys. Columns are lined up by name; ignore_index=True renumbers the rows.',
			de: 'Stapelt Tabellen übereinander (oder mit axis=1 nebeneinander), ohne Schlüssel abzugleichen. Spalten werden über ihren Namen ausgerichtet; ignore_index=True nummeriert die Zeilen neu.'
		},
		modules: ['combining/concat'],
		docs: [{ api: 'concat' }],
		see: ['merge', 'axis']
	},

	// Reshaping
	{
		id: 'wide-long',
		term: { en: 'Wide and long format', de: 'Breites und langes Format' },
		definition: {
			en: 'Wide: one row per thing, one column per measurement or day. Long: one row per thing and measurement, with a column that names the measurement. melt makes long from wide, pivot wide from long.',
			de: 'Breit: eine Zeile pro Objekt, eine Spalte pro Messgröße oder Tag. Lang: eine Zeile pro Objekt und Messgröße, mit einer Spalte, die die Messgröße nennt. melt macht aus breit lang, pivot aus lang breit.'
		},
		modules: ['reshaping/melt', 'reshaping/pivot'],
		docs: [{ guide: 'reshaping' }],
		see: ['melt-pivot', 'stack-unstack']
	},
	{
		id: 'melt-pivot',
		term: { en: 'melt, pivot and pivot_table', de: 'melt, pivot und pivot_table' },
		definition: {
			en: 'melt turns columns into rows; pivot turns the values of one column into columns and fails if a cell would get two values; pivot_table aggregates such duplicates (by default with the mean).',
			de: 'melt macht aus Spalten Zeilen; pivot macht aus den Werten einer Spalte Spalten und scheitert, wenn eine Zelle zwei Werte bekäme; pivot_table aggregiert solche Duplikate (standardmäßig mit dem Mittelwert).'
		},
		modules: ['reshaping/melt', 'reshaping/pivot', 'reshaping/pivot-table'],
		docs: [{ api: 'melt' }, { api: 'DataFrame.pivot' }, { api: 'pivot_table' }],
		see: ['wide-long', 'crosstab']
	},
	{
		id: 'stack-unstack',
		term: { en: 'stack and unstack', de: 'stack und unstack' },
		definition: {
			en: 'unstack moves the innermost index level into the columns; stack moves the columns back into the index. They reshape along a MultiIndex.',
			de: 'unstack verschiebt die innerste Indexebene in die Spalten; stack schiebt die Spalten zurück in den Index. Sie formen entlang eines MultiIndex um.'
		},
		modules: ['reshaping/stack-unstack'],
		docs: [{ api: 'DataFrame.stack' }, { api: 'DataFrame.unstack' }],
		see: ['multiindex', 'wide-long']
	},
	{
		id: 'crosstab',
		term: { en: 'Crosstab', de: 'Kreuztabelle' },
		definition: {
			en: 'A frequency table of two columns: one row per value of the first, one column per value of the second, each cell the number of rows with that pair.',
			de: 'Eine Häufigkeitstabelle zweier Spalten: eine Zeile pro Wert der ersten, eine Spalte pro Wert der zweiten, in jeder Zelle die Zahl der Zeilen mit diesem Paar.'
		},
		modules: ['reshaping/pivot-table'],
		docs: [{ api: 'crosstab' }],
		see: ['value-counts', 'melt-pivot']
	},

	// Time series
	{
		id: 'datetime64',
		term: { en: 'datetime64 and Timestamp', de: 'datetime64 und Timestamp' },
		definition: {
			en: 'The dtype of a column of points in time; one value of it is a Timestamp. to_datetime turns text into it, and the .dt accessor gives its parts (year, hour, day_name, …).',
			de: 'Der dtype einer Spalte von Zeitpunkten; ein einzelner Wert ist ein Timestamp. to_datetime macht ihn aus Text, und der .dt-Accessor liefert seine Teile (year, hour, day_name, …).'
		},
		modules: ['time-series/to-datetime', 'reading/read-csv-options'],
		docs: [{ api: 'to_datetime' }, { api: 'Timestamp' }, { api: 'Series.dt' }],
		see: ['timedelta', 'datetime-index', 'nat']
	},
	{
		id: 'timedelta',
		term: { en: 'Timedelta', de: 'Timedelta' },
		definition: {
			en: 'A duration, such as 10 minutes or 3 days. Subtracting two datetimes gives one, and adding one to a datetime moves it.',
			de: 'Eine Zeitdauer, etwa 10 Minuten oder 3 Tage. Die Differenz zweier Zeitpunkte ist eine, und addierst du eine zu einem Zeitpunkt, verschiebt sie ihn.'
		},
		modules: ['time-series/to-datetime', 'time-series/shift-diff'],
		docs: [{ api: 'Timedelta' }],
		see: ['datetime64']
	},
	{
		id: 'datetime-index',
		term: { en: 'DatetimeIndex', de: 'DatetimeIndex' },
		definition: {
			en: 'An index of points in time. With it, loc selects by date text: "2041-03-14" picks the whole day, and a slice between two dates picks a period.',
			de: 'Ein Index aus Zeitpunkten. Damit wählt loc über Datumstext aus: "2041-03-14" nimmt den ganzen Tag, und ein Slice zwischen zwei Daten einen Zeitraum.'
		},
		modules: ['time-series/datetime-index'],
		docs: [{ api: 'DatetimeIndex' }, { guide: 'timeseries' }],
		see: ['datetime64', 'resample']
	},
	{
		id: 'resample',
		term: { en: 'Resample', de: 'Resample' },
		definition: {
			en: 'Grouping by time bins of a fixed length, such as hours or days: a groupby over time. Bins without rows appear too, with NaN (or 0 for sums and counts).',
			de: 'Gruppieren nach Zeitintervallen fester Länge, etwa Stunden oder Tagen: ein groupby über die Zeit. Intervalle ohne Zeilen erscheinen auch, mit NaN (oder 0 bei Summen und Anzahlen).'
		},
		modules: ['time-series/resample'],
		docs: [{ api: 'DataFrame.resample' }],
		see: ['split-apply-combine', 'rolling-window']
	},
	{
		id: 'rolling-window',
		term: { en: 'Rolling window', de: 'Rollendes Fenster' },
		definition: {
			en: 'A window of the last n rows (or of a time span such as "3h") that moves down the table: rolling(3).mean() gives each row the mean of itself and the two before it. Rows with too few values in their window get NaN.',
			de: 'Ein Fenster aus den letzten n Zeilen (oder einer Zeitspanne wie "3h"), das die Tabelle hinunterwandert: rolling(3).mean() gibt jeder Zeile den Mittelwert aus ihr und den zwei davor. Zeilen mit zu wenigen Werten im Fenster bekommen NaN.'
		},
		modules: ['time-series/rolling'],
		docs: [{ api: 'Series.rolling' }, { guide: 'window' }],
		see: ['resample', 'shift', 'ewm']
	},
	{
		id: 'ewm',
		term: {
			en: 'Exponentially weighted mean (ewm)',
			de: 'Exponentiell gewichteter Mittelwert (ewm)'
		},
		definition: {
			en: 'A mean over every row so far in which the newest row weighs most and each older row less by the factor 1 − alpha: ewm(span=3).mean() halves the weight per row. Unlike a rolling window it has no edge, so the first row already gets a value and an outlier fades out instead of dropping out.',
			de: 'Ein Mittelwert über alle bisherigen Zeilen, in dem die jüngste Zeile am meisten wiegt und jede ältere um den Faktor 1 − alpha weniger: ewm(span=3).mean() halbiert das Gewicht pro Zeile. Anders als ein rollendes Fenster hat er keine Kante, deshalb bekommt schon die erste Zeile einen Wert, und ein Ausreißer klingt ab, statt herauszufallen.'
		},
		modules: ['time-series/ewm', 'time-series/rolling'],
		docs: [{ api: 'Series.ewm' }, { api: 'api.typing.ExponentialMovingWindow.mean' }],
		see: ['rolling-window']
	},
	{
		id: 'shift',
		term: { en: 'shift and diff', de: 'shift und diff' },
		definition: {
			en: 'shift moves the values down by n rows (a lag), so each row sees an earlier value; diff is the value minus the shifted one, the change since the previous row.',
			de: 'shift verschiebt die Werte um n Zeilen nach unten (ein Lag), sodass jede Zeile einen früheren Wert sieht; diff ist der Wert minus den verschobenen, die Änderung seit der vorigen Zeile.'
		},
		modules: ['time-series/shift-diff'],
		docs: [{ api: 'Series.shift' }, { api: 'Series.diff' }],
		see: ['rolling-window']
	},
	{
		id: 'time-zone',
		term: { en: 'Time zone (naive, aware)', de: 'Zeitzone (naiv, aware)' },
		definition: {
			en: 'A naive datetime has no time zone; an aware one does. tz_localize attaches a zone to naive times, tz_convert shows aware times in another zone.',
			de: 'Ein naiver Zeitpunkt hat keine Zeitzone, ein „aware“ Zeitpunkt schon. tz_localize hängt naiven Zeiten eine Zone an, tz_convert zeigt Zeiten mit Zone in einer anderen Zone.'
		},
		modules: ['time-series/time-zones'],
		docs: [{ api: 'Series.dt.tz_localize' }, { api: 'Series.dt.tz_convert' }],
		see: ['datetime64']
	},

	// Copies and performance
	{
		id: 'copy-on-write',
		term: { en: 'Copy-on-Write', de: 'Copy-on-Write' },
		definition: {
			en: 'The rule in pandas 3: every result of selecting or computing behaves as a copy, so changing it never changes the table it came from. Data is only really copied when one of them is changed.',
			de: 'Die Regel in pandas 3: Jedes Ergebnis einer Auswahl oder Rechnung verhält sich wie eine Kopie, sie zu ändern ändert also nie die Tabelle, aus der sie stammt. Wirklich kopiert werden die Daten erst, wenn eine von beiden geändert wird.'
		},
		modules: ['performance/copy-on-write'],
		docs: [{ guide: 'copy_on_write' }],
		see: ['chained-assignment', 'method-chaining']
	},
	{
		id: 'chained-assignment',
		term: { en: 'Chained assignment', de: 'Verkettete Zuweisung' },
		definition: {
			en: 'Assigning through two indexing steps, as in df["temp_c"][mask] = 0. Under Copy-on-Write it never changes df; write df.loc[mask, "temp_c"] = 0. This replaces the SettingWithCopyWarning of older pandas.',
			de: 'Eine Zuweisung über zwei Indexschritte, wie df["temp_c"][mask] = 0. Unter Copy-on-Write ändert sie df nie; schreib df.loc[mask, "temp_c"] = 0. Das ersetzt die SettingWithCopyWarning älterer pandas-Versionen.'
		},
		modules: ['performance/copy-on-write'],
		docs: [{ guide: 'copy_on_write' }],
		see: ['copy-on-write', 'label-position']
	},
	{
		id: 'memory-usage',
		term: { en: 'Memory usage', de: 'Speicherverbrauch' },
		definition: {
			en: 'How many bytes a table takes. memory_usage(deep=True) also counts the text itself; numbers take a fixed 8 bytes per value in int64 and float64.',
			de: 'Wie viele Bytes eine Tabelle belegt. memory_usage(deep=True) zählt auch den Text selbst; Zahlen belegen in int64 und float64 feste 8 Bytes pro Wert.'
		},
		modules: ['performance/memory', 'performance/category'],
		docs: [{ api: 'DataFrame.memory_usage' }],
		see: ['category', 'dtype']
	},

	// Output
	{
		id: 'plot',
		term: { en: 'plot', de: 'plot' },
		definition: {
			en: 'DataFrame.plot and Series.plot draw charts with matplotlib: a line per column by default, or kind="bar", "hist", "scatter" and others. The index becomes the x axis.',
			de: 'DataFrame.plot und Series.plot zeichnen Diagramme mit matplotlib: standardmäßig eine Linie pro Spalte, oder kind="bar", "hist", "scatter" und andere. Der Index wird zur x-Achse.'
		},
		modules: ['output/plot'],
		docs: [{ api: 'DataFrame.plot' }, { guide: 'visualization' }],
		see: ['index']
	}
];

// Fail the build early on broken references, like registry.ts does for `related`.
const ids = new Set<string>();
for (const t of terms) {
	if (ids.has(t.id)) throw new Error(`Glossary: duplicate term id "${t.id}"`);
	ids.add(t.id);
}
for (const t of terms) {
	if (t.modules.length < 1 || t.modules.length > 3) {
		throw new Error(`Glossary term "${t.id}" must list 1–3 modules`);
	}
	for (const m of t.modules) {
		const [chapter, slug] = m.split('/');
		if (!getModule(chapter, slug)) {
			throw new Error(`Glossary term "${t.id}" lists unknown module "${m}"`);
		}
	}
	for (const s of t.see ?? []) {
		if (!ids.has(s)) throw new Error(`Glossary term "${t.id}" lists unknown see-also term "${s}"`);
		if (s === t.id) throw new Error(`Glossary term "${t.id}" lists itself as see-also`);
	}
}

export function getTerm(id: string): GlossaryTerm | undefined {
	return terms.find((t) => t.id === id);
}
