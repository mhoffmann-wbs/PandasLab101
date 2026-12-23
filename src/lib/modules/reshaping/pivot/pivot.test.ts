import { describe, expect, it } from 'vitest';
import { hasVenvPython, runSnippet } from '#lib/python/testing.ts';
import examples from './examples.ts';

// Pins the claims content.{en,de}.md makes about the output of the Python panel and the TryThis tasks.
describe.skipIf(!hasVenvPython())('reshaping/pivot', () => {
	const out = runSnippet(examples.wide);
	const load =
		'import pandas as pd\n' +
		['readings', 'harvests', 'rota'].map((t) => `${t} = pd.read_csv("${t}.csv")`).join('\n') +
		'\n' +
		'wide = readings.pivot(index="taken_at", columns="module_id", values="temp_c")\n';
	const run = (code: string) => runSnippet(load + code).trim();

	it('long has 30 rows, 5 modules, 6 times; wide is 6 x 5', () => {
		expect(
			run(
				'print(len(readings), readings["module_id"].nunique(), readings["taken_at"].nunique())\n' +
					'print(wide.shape, wide.size)'
			)
		).toBe('30 5 6\n(6, 5) 30');
	});

	it('columns are sorted, the log starts with TYC; rows ascend; columns carry the name module_id', () => {
		expect(
			run(
				'print(readings["module_id"].iloc[0])\n' +
					'print(list(wide.columns), wide.columns.name, wide.index.name)\n' +
					'print(wide.index.is_monotonic_increasing, "taken_at" in wide.columns)'
			)
		).toBe("TYC\n['ARI', 'COP', 'KEP', 'PLA', 'TYC'] module_id taken_at\nTrue False");
		expect(out).toMatch(/^module_id\s+ARI\s+COP\s+KEP\s+PLA\s+TYC$/m);
		expect(out).toMatch(/^taken_at\s*$/m);
	});

	it('panel: Plato at 06:20 is NaN, name printed, reset_index brings taken_at back', () => {
		expect(out).toMatch(/^2041-03-14 06:20:00\s+26\.7\s+24\.3\s+20\.1\s+NaN\s+21\.7$/m);
		expect(out).toMatch(/^module_id$/m);
		expect(out).toMatch(/^\['taken_at', 'ARI', 'COP', 'KEP', 'PLA', 'TYC'\]$/m);
		expect(
			run(
				'print(wide.isna().sum().sum())\n' +
					'print(readings.loc[readings["temp_c"].isna(), ["module_id", "taken_at"]].values.tolist())\n' +
					'print(wide.reset_index().columns.name)'
			)
		).toBe("1\n[['PLA', '2041-03-14 06:20:00']]\nmodule_id");
	});

	it('duplicates: planting 3 has two grade-A harvests; pivot raises the ValueError', () => {
		expect(
			run(
				'd = harvests.dropna()\n' +
					'print(d.groupby(["planting_id", "grade"]).size().loc[lambda s: s > 1].to_dict())\n' +
					'try:\n    d.pivot(index="planting_id", columns="grade", values="kg")\n' +
					'except ValueError as e:\n    print(e)'
			)
		).toBe("{(3, 'A'): 2}\nIndex contains duplicate entries, cannot reshape");
		expect(run('print(sorted(harvests.loc[harvests["planting_id"] == 3, "kg"].tolist()))')).toMatch(
			/8\.4/
		);
	});

	it('round trip: crew x day, day columns come back alphabetical', () => {
		expect(
			run(
				'r = rota.melt(id_vars=["crew_id", "shift"], var_name="day", value_name="module_id").dropna().pivot(index="crew_id", columns="day", values="module_id")\n' +
					'print(list(r.columns))\nprint(list(rota.columns[2:]))\n' +
					'print(r[["mon", "tue", "wed", "thu", "fri", "sat", "sun"]].shape)'
			)
		).toBe(
			"['fri', 'mon', 'sat', 'sun', 'thu', 'tue', 'wed']\n['mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun']\n(5, 7)"
		);
	});

	it('TryThis: swapped roles give 5 x 6', () => {
		expect(
			run('print(readings.pivot(index="module_id", columns="taken_at", values="temp_c").shape)')
		).toBe('(5, 6)');
	});

	it('TryThis: without values= the columns get two levels, the old column name on top', () => {
		expect(
			run(
				'p = readings.pivot(index="taken_at", columns="module_id")\n' +
					'print(p.columns.nlevels, p.columns.names, p.columns.get_level_values(0).unique().tolist())\n' +
					'print(p.columns.get_level_values(1).unique().tolist())'
			)
		).toBe(
			"2 [None, 'module_id'] ['reading_id', 'temp_c', 'humidity_pct', 'co2_ppm']\n['ARI', 'COP', 'KEP', 'PLA', 'TYC']"
		);
	});

	it('TryThis: dropping the NaN reading first gives an identical result', () => {
		expect(
			run(
				'w2 = readings.dropna(subset=["temp_c"]).pivot(index="taken_at", columns="module_id", values="temp_c")\n' +
					'print(w2.equals(wide), w2.isna().sum().sum(), w2.loc["2041-03-14 06:20:00", "PLA"])'
			)
		).toBe('True 1 nan');
	});

	it('grid section: Kepler 165 rows -> 7x24 grid, 3 NaN at 11 March 13-15 h', () => {
		const o = runSnippet(examples.grid);
		expect(o).toContain('165 (7, 24) 3\n');
		expect(o).toMatch(/12\s+20\.0\n13\s+NaN\n14\s+NaN\n15\s+NaN\n16\s+19\.6/);
	});

	it('TryThis: ARI grid peaks at 33.1 on 12 March in hour 03; a values list gives two column levels', () => {
		const g =
			'import pandas as pd\nweek = pd.read_csv("readings_week.csv")\n' +
			'ari = week[week["module_id"] == "ARI"].copy()\n' +
			'ari["day"] = ari["taken_at"].str[:10]\nari["hour"] = ari["taken_at"].str[11:13]\n';
		expect(
			runSnippet(
				g +
					'grid = ari.pivot(index="day", columns="hour", values="temp_c")\n' +
					'print(grid.max(axis=1).idxmax(), grid.max(axis=1).max(), grid.loc["2041-03-12"].idxmax())\n' +
					'w = ari.pivot(index="day", columns="hour", values=["temp_c", "humidity_pct"])\n' +
					'print(w.shape, w.columns.nlevels, w.columns[0], w.columns.names)'
			).trim()
		).toBe("2041-03-12 33.1 03\n(7, 48) 2 ('temp_c', '00') [None, 'hour']");
	});
});
