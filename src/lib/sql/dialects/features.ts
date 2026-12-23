import type { Localized } from '#lib/i18n/langs.ts';
import type { Dialect } from '../types.ts';

/**
 * Where the three dialects differ, for the SQL shown next to pandas code (the pandas ↔ SQL toggle).
 * Trimmed from SQLLab101 to the notes a pandas comparison needs; every claim is checked on both
 * engines in `engines/engines.test.ts`, so add a check when you add a note. Each entry shows the same idea in every dialect plus a short note.
 * Versions in the app: PostgreSQL 19 (PGlite 0.6), SQLite 3.54 (sql.js 1.17). MySQL notes assume 8.0.31+.
 */
export interface DialectFeature {
	title: Localized;
	syntax: Record<Dialect, string>;
	note: Localized;
}

export const features = {
	concat: {
		title: { en: 'Joining strings', de: 'Texte verbinden' },
		syntax: {
			postgres: "name || ' (' || zone || ')'",
			sqlite: "name || ' (' || zone || ')'",
			mysql: "CONCAT(name, ' (', zone, ')')"
		},
		note: {
			en: 'In MySQL, || means OR by default, so use CONCAT(). CONCAT() also works in PostgreSQL and SQLite.',
			de: 'In MySQL bedeutet || standardmäßig OR, nimm dort CONCAT(). CONCAT() funktioniert auch in PostgreSQL und SQLite.'
		}
	},
	integerDivision: {
		title: { en: 'Dividing whole numbers', de: 'Ganze Zahlen teilen' },
		syntax: {
			postgres: '7 / 2  -- 3',
			sqlite: '7 / 2  -- 3',
			mysql: '7 / 2  -- 3.5000'
		},
		note: {
			en: 'PostgreSQL and SQLite cut off the decimals when both numbers are integers. MySQL returns a decimal; use DIV for whole-number division there.',
			de: 'PostgreSQL und SQLite schneiden die Nachkommastellen ab, wenn beide Zahlen ganzzahlig sind. MySQL liefert eine Dezimalzahl; ganzzahlig teilst du dort mit DIV.'
		}
	},
	booleans: {
		title: { en: 'True and false', de: 'Wahr und falsch' },
		syntax: {
			postgres: 'is_ok BOOLEAN  -- true / false',
			sqlite: 'is_ok BOOLEAN  -- stored as 1 / 0',
			mysql: 'is_ok BOOLEAN  -- TINYINT(1): 1 / 0'
		},
		note: {
			en: 'Only PostgreSQL has a real boolean type. SQLite and MySQL accept TRUE and FALSE but store them as 1 and 0.',
			de: 'Nur PostgreSQL hat einen echten Wahrheitswert-Typ. SQLite und MySQL akzeptieren TRUE und FALSE, speichern aber 1 und 0.'
		}
	},
	extractYear: {
		title: { en: 'Year of a date', de: 'Jahr eines Datums' },
		syntax: {
			postgres: 'EXTRACT(YEAR FROM opened)',
			sqlite: "CAST(strftime('%Y', opened) AS INTEGER)",
			mysql: 'YEAR(opened)'
		},
		note: {
			en: 'SQLite has no EXTRACT. strftime() returns text, so cast it if you want to calculate with it. MySQL also understands EXTRACT.',
			de: 'SQLite kennt kein EXTRACT. strftime() liefert Text, also wandle ihn um, wenn du damit rechnen willst. MySQL versteht auch EXTRACT.'
		}
	},
	roundFloat: {
		title: { en: 'Rounding exact and binary numbers', de: 'Exakte und binäre Zahlen runden' },
		syntax: {
			postgres: 'ROUND(22.50 * 1.19, 2)  -- 26.78',
			sqlite: 'ROUND(22.50 * 1.19, 2)  -- 26.77',
			mysql: 'ROUND(22.50 * 1.19, 2)  -- 26.78'
		},
		note: {
			en: 'PostgreSQL and MySQL calculate with exact decimals: 26.775 rounds up. SQLite uses binary floating point numbers, where the result is 26.77499999…, so it rounds down.',
			de: 'PostgreSQL und MySQL rechnen mit exakten Dezimalzahlen: 26,775 wird aufgerundet. SQLite nutzt binäre Gleitkommazahlen, bei denen 26,77499999… herauskommt, also wird abgerundet.'
		}
	},
	bareColumns: {
		title: { en: 'Columns that are not grouped', de: 'Spalten, die nicht gruppiert sind' },
		syntax: {
			postgres: 'SELECT zone, name … GROUP BY zone  -- error',
			sqlite: 'SELECT zone, name … GROUP BY zone  -- one name per group',
			mysql: 'SELECT zone, name … GROUP BY zone  -- error'
		},
		note: {
			en: 'A group has many names, so which one should SQL show? PostgreSQL and MySQL refuse. SQLite takes the name from one row of the group, without saying which. Grouping by a primary key makes the other columns of that table allowed in PostgreSQL and MySQL.',
			de: 'Eine Gruppe hat viele Namen, welchen soll SQL zeigen? PostgreSQL und MySQL lehnen ab. SQLite nimmt den Namen aus irgendeiner Zeile der Gruppe, ohne zu sagen, aus welcher. Gruppierst du nach einem Primärschlüssel, sind in PostgreSQL und MySQL auch die anderen Spalten dieser Tabelle erlaubt.'
		}
	},
	stringAgg: {
		title: { en: 'Combining texts of a group', de: 'Texte einer Gruppe zusammenfassen' },
		syntax: {
			postgres: "STRING_AGG(name, ', ')",
			sqlite: "GROUP_CONCAT(name, ', ')",
			mysql: "GROUP_CONCAT(name SEPARATOR ', ')"
		},
		note: {
			en: 'Newer SQLite versions also accept STRING_AGG. MySQL writes the separator with the keyword SEPARATOR.',
			de: 'Neuere SQLite-Versionen akzeptieren auch STRING_AGG. MySQL schreibt das Trennzeichen mit dem Schlüsselwort SEPARATOR.'
		}
	},
	nullOrder: {
		title: { en: 'Where NULLs go when sorting', de: 'Wohin NULL-Werte beim Sortieren kommen' },
		syntax: {
			postgres: 'ORDER BY co2_ppm DESC  -- NULL first',
			sqlite: 'ORDER BY co2_ppm DESC  -- NULL last',
			mysql: 'ORDER BY co2_ppm DESC  -- NULL last'
		},
		note: {
			en: 'PostgreSQL sorts NULL as if it were larger than every value; SQLite and MySQL as if it were smaller. In PostgreSQL and SQLite you can decide yourself with NULLS FIRST or NULLS LAST.',
			de: 'PostgreSQL sortiert NULL, als wäre es größer als jeder Wert, SQLite und MySQL, als wäre es kleiner. In PostgreSQL und SQLite legst du es mit NULLS FIRST oder NULLS LAST selbst fest.'
		}
	},
	concatNull: {
		title: { en: 'CONCAT and NULL', de: 'CONCAT und NULL' },
		syntax: {
			postgres: "CONCAT('Paris', NULL)  -- 'Paris'",
			sqlite: "CONCAT('Paris', NULL)  -- 'Paris'",
			mysql: "CONCAT('Paris', NULL)  -- NULL"
		},
		note: {
			en: 'With ||, one NULL makes the whole text NULL in PostgreSQL and SQLite. CONCAT() skips NULLs there. In MySQL, CONCAT() returns NULL as soon as one part is NULL.',
			de: 'Mit || macht ein einziges NULL in PostgreSQL und SQLite den ganzen Text zu NULL. CONCAT() überspringt NULL dort. In MySQL liefert CONCAT() NULL, sobald ein Teil NULL ist.'
		}
	},
	fullJoin: {
		title: { en: 'FULL OUTER JOIN', de: 'FULL OUTER JOIN' },
		syntax: {
			postgres: 'a FULL OUTER JOIN b ON …',
			sqlite: 'a FULL OUTER JOIN b ON …',
			mysql: 'a LEFT JOIN b ON … UNION a RIGHT JOIN b ON …'
		},
		note: {
			en: 'MySQL has no FULL OUTER JOIN. You combine a LEFT and a RIGHT JOIN with UNION instead. SQLite supports it since version 3.39.',
			de: 'MySQL kennt kein FULL OUTER JOIN. Stattdessen verbindest du einen LEFT und einen RIGHT JOIN mit UNION. SQLite kann es seit Version 3.39.'
		}
	},
	like: {
		title: { en: 'LIKE and upper case', de: 'LIKE und Großschreibung' },
		syntax: {
			postgres: "variety ILIKE '%tom%'",
			sqlite: "variety LIKE '%tom%'",
			mysql: "variety LIKE '%tom%'"
		},
		note: {
			en: 'LIKE ignores upper and lower case in SQLite (for the letters A to Z only) and in MySQL (with the default collation). In PostgreSQL LIKE matches case exactly; ILIKE ignores it.',
			de: 'LIKE ignoriert Groß- und Kleinschreibung in SQLite (nur für die Buchstaben A bis Z) und in MySQL (mit der Standard-Kollation). In PostgreSQL achtet LIKE genau auf die Schreibung; ILIKE ignoriert sie.'
		}
	}
} satisfies Record<string, DialectFeature>;

export type FeatureId = keyof typeof features;
