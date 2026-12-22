import { describe, expect, it } from 'vitest';
import { selene } from './selene.ts';
import { toCsv } from './csv.ts';
import { createTable } from './render.ts';
import { hasVenvPython, runSnippet } from '#lib/python/testing.ts';

describe('Selene dataset', () => {
	it('has rows that fit the columns, unique primary keys and valid foreign keys', () => {
		const byName = new Map(selene.map((t) => [t.name, t]));
		for (const t of selene) {
			for (const row of t.rows) expect(row, t.name).toHaveLength(t.columns.length);
			const pk = t.primaryKey.map((k) => t.columns.findIndex((c) => c.name === k));
			const keys = t.rows.map((r) => JSON.stringify(pk.map((i) => r[i])));
			expect(new Set(keys).size, `${t.name} primary key`).toBe(keys.length);
			t.columns.forEach((c, i) => {
				if (!c.references) return;
				const [refName, refCol] = c.references.split('.');
				const ref = byName.get(refName)!;
				const j = ref.columns.findIndex((rc) => rc.name === refCol);
				const known = new Set(ref.rows.map((r) => r[j]));
				for (const row of t.rows)
					if (row[i] !== null) expect(known, `${t.name}.${c.name}`).toContain(row[i]);
			});
		}
	});

	it('renders CSV with empty fields for NULL and quotes where needed', () => {
		const csv = toCsv({
			name: 't',
			description: { en: '', de: '' },
			primaryKey: ['a'],
			columns: [
				{ name: 'a', type: 'int' },
				{ name: 'b', type: 'text' }
			],
			rows: [
				[1, 'x, "y"'],
				[2, null]
			]
		});
		expect(csv).toBe('a,b\n1,"x, ""y"""\n2,\n');
	});

	it('renders SQL types per dialect', () => {
		const readings = selene.find((t) => t.name === 'readings')!;
		expect(createTable(readings, 'postgres')).toContain('taken_at TIMESTAMP NOT NULL');
		expect(createTable(readings, 'mysql')).toContain('taken_at DATETIME NOT NULL');
		expect(createTable(readings, 'sqlite')).toContain('temp_c REAL');
	});
});

describe.skipIf(!hasVenvPython())('Selene dataset in pandas (.venv)', () => {
	it('reads every CSV with the expected shape', () => {
		const code = [
			'import pandas as pd',
			...selene.map((t) => `print("${t.name}", pd.read_csv("${t.name}.csv").shape)`)
		].join('\n');
		const out = runSnippet(code);
		for (const t of selene)
			expect(out).toContain(`${t.name} (${t.rows.length}, ${t.columns.length})`);
	});
});
