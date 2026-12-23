import { describe, expect, it } from 'vitest';
import { hasVenvPython, runSnippet } from '#lib/python/testing.ts';
import examples from './examples.ts';

// Pins the claims content.{en,de}.md makes about the output of the Python panel and the TryThis tasks.
describe.skipIf(!hasVenvPython())('combining/merge-how', () => {
	const out = runSnippet(examples.report);
	const load =
		'import pandas as pd\n' +
		['plantings', 'harvests', 'crew', 'rota', 'crops']
			.map((t) => `${t} = pd.read_csv("${t}.csv")`)
			.join('\n') +
		'\n';
	const run = (code: string) => runSnippet(load + code).trim();

	it('inner gives 15 rows, left 17 (10 columns with _merge)', () => {
		expect(run('print(len(plantings.merge(harvests, on="planting_id")))')).toBe('15');
		expect(out).toMatch(/^\(17, 10\)$/m);
	});

	it('plantings 9 and 10 are the left_only rows, with NaN in the harvest columns', () => {
		expect(out).toMatch(/15\s+9\s+COP\s+NaN\s+NaN\s+left_only/);
		expect(out).toMatch(/16\s+10\s+KEP\s+NaN\s+NaN\s+left_only/);
		expect(
			run(
				'l = plantings.merge(harvests, on="planting_id", how="left")\n' +
					'print(l[l["harvest_id"].isna()]["planting_id"].tolist())\n' +
					'print(l.tail(2)[["harvest_id", "harvested", "kg", "grade"]].isna().all().all())'
			)
		).toBe('[9, 10]\nTrue');
	});

	it('harvest_id turns int64 into float64 after the left merge; grade stays str; _merge is category', () => {
		expect(out).toMatch(/^harvest_id\s+float64$/m);
		expect(out).toMatch(/^grade\s+str$/m);
		expect(out).toMatch(/^_merge\s+category$/m);
		expect(run('print(harvests["harvest_id"].dtype)')).toBe('int64');
		expect(run('print(plantings.merge(harvests, on="planting_id")["harvest_id"].dtype)')).toBe(
			'int64'
		);
	});

	it('_merge: both 15, left_only 2, right_only 0 (the category is declared anyway)', () => {
		expect(
			run(
				'l = plantings.merge(harvests, on="planting_id", how="left", indicator=True)\n' +
					'print(l["_merge"].value_counts().to_dict())\n' +
					'print(list(l["_merge"].cat.categories))'
			)
		).toBe("{'both': 15, 'left_only': 2, 'right_only': 0}\n['left_only', 'right_only', 'both']");
	});

	it('left keeps the left order: planting_id 1, 1, 2, 2, 3, 3, 3, ... 9, 10', () => {
		expect(
			run('print(plantings.merge(harvests, on="planting_id", how="left")["planting_id"].tolist())')
		).toBe('[1, 1, 2, 2, 3, 3, 3, 4, 4, 5, 6, 7, 7, 8, 8, 9, 10]');
		expect(run('print(plantings["planting_id"].is_monotonic_increasing)')).toBe('True');
	});

	it('right keeps all right rows: every harvest has a planting, so 15 rows', () => {
		expect(run('print(harvests["planting_id"].isin(plantings["planting_id"]).all())')).toBe('True');
		expect(run('print(len(plantings.merge(harvests, on="planting_id", how="right")))')).toBe('15');
	});

	it('outer keeps all rows of both and sorts by key', () => {
		expect(
			run(
				'print(plantings.merge(harvests, on="planting_id", how="outer")["planting_id"].is_monotonic_increasing)'
			)
		).toBe('True');
		expect(run('print(len(plantings.merge(harvests, on="planting_id", how="outer")))')).toBe('17');
	});

	it('TryThis: crew outer rota: 6 rows, only crew_id 1 is left_only', () => {
		expect(
			run(
				'o = crew.merge(rota, on="crew_id", how="outer", indicator=True)\n' +
					'print(len(o), len(crew), len(rota))\n' +
					'print(o[o["_merge"] != "both"]["crew_id"].tolist(), o[o["_merge"] != "both"]["_merge"].tolist())\n' +
					'print(crew.loc[crew["crew_id"] == 1, "role"].iloc[0])'
			)
		).toBe("6 6 5\n[1] ['left_only']\ncommander");
	});

	it('TryThis: crops left plantings: 11 rows, spinach (crop 4) has NaN planting_id; planting_id float64', () => {
		expect(
			run(
				'x = crops.merge(plantings, on="crop_id", how="left")\n' +
					'print(len(x), x.loc[x["planting_id"].isna(), "crop_id"].tolist())\n' +
					'print(crops.loc[crops["crop_id"] == 4, "species"].iloc[0])\n' +
					'print(x["planting_id"].dtype)'
			)
		).toBe('11 [4]\nspinach\nfloat64');
	});

	it('rota section: left merge keeps all 6 crew; the commander is all NaN; fillna("off") fills days off and the missing row alike', () => {
		const r = runSnippet(examples.rota);
		expect(r).toMatch(/^\(6, 13\)$/m);
		expect(r).toMatch(/0\s+Ayla Demir\s+NaN\s+NaN\s+NaN\s+NaN/);
		expect(r).toMatch(/0\s+Ayla Demir\s+off\s+off\s+off\s+off\s+off\s+off\s+off\s+off/);
		expect(r).toMatch(/3\s+Wanjiru Kamau\s+early\s+off\s+COP\s+COP\s+ARI\s+TYC\s+off\s+ARI/);
		expect(run('print(len(rota))')).toBe('5');
		expect(
			run(
				'w = crew.merge(rota, on="crew_id", how="left", indicator=True)\n' +
					'print(w.loc[w["mon"].isna(), ["name", "_merge"]].values.tolist())'
			)
		).toBe("[['Ayla Demir', 'left_only'], ['Wanjiru Kamau', 'both']]");
		expect(
			run(
				'w = crew.merge(rota, on="crew_id", how="left")\n' +
					'f = w.fillna({"mon": "off"})\n' +
					'print(f["mon"].tolist().count("off"), f["shift"].isna().sum())\n' +
					'print(w.fillna("off")["shift"].tolist()[0])'
			)
		).toBe('2 1\noff');
	});

	it('TryThis: rota right-merge crew has the rows of the crew left-merge, other column order', () => {
		expect(
			run(
				'l = crew.merge(rota, on="crew_id", how="left")\n' +
					'r = rota.merge(crew, on="crew_id", how="right")\n' +
					'print(r[l.columns].equals(l), list(r.columns)[:2], list(l.columns)[:2])'
			)
		).toBe("True ['crew_id', 'shift'] ['crew_id', 'name']");
	});
});
