import { describe, expect, it } from 'vitest';
import { hasVenvPython, runSnippet } from '#lib/python/testing.ts';
import examples from './examples.ts';

// Pins the claims content.{en,de}.md makes about the output of the Python panels and the TryThis tasks.
describe.skipIf(!hasVenvPython())('columns/binning', () => {
	const out = runSnippet(examples.bands).trimEnd();
	const blocks = out.split('\n\n');
	const run = (extra: string) =>
		runSnippet(`${examples.bands}\nprint("---")\n${extra}`).split('---\n')[1].trim();

	it('Kepler switches between cool and ideal, then two hot Aristarchus readings; ordered category', () => {
		expect(blocks[0]).toMatch(
			/^12\s+cool\n13\s+cool\n14\s+ideal\n15\s+cool\n16\s+ideal\n17\s+cool\n18\s+hot\n19\s+hot\nName: temp_c, dtype: category\nCategories \(3, str\): \['cool' < 'ideal' < 'hot'\]$/
		);
		expect(
			run(
				'print(readings.loc[12:17, "module_id"].unique().tolist(), readings.loc[18:19, "module_id"].unique().tolist())'
			)
		).toBe("['KEP'] ['ARI']");
		expect(run('print(readings.loc[14, "temp_c"], band[14])')).toBe('20.1 ideal');
	});

	it('value_counts(sort=False) lists cool 4, ideal 17, hot 8 (29), and 1 NaN', () => {
		expect(blocks[1]).toMatch(
			/^temp_c\ncool\s+4\nideal\s+17\nhot\s+8\nName: count, dtype: int64\n1$/
		);
		expect(
			run(
				'print(readings.loc[band.isna(), "module_id"].tolist(), readings.loc[band.isna(), "taken_at"].tolist())'
			)
		).toBe("['PLA'] ['2041-03-14 06:20:00']");
	});

	it('without labels the first readings are in (20, 25]', () => {
		expect(blocks[2]).toMatch(
			/^0\s+\(20, 25\]\n1\s+\(20, 25\]\n2\s+\(20, 25\]\nName: temp_c, dtype: category\nCategories \(3, interval\[int64, right\]\): \[\(15, 20\] < \(20, 25\] < \(25, 35\]\]$/
		);
	});

	it('the right edge is included: exactly 20.0 is cool; outside every bin is NaN', () => {
		expect(
			run(
				'print(pd.cut(pd.Series([20.0, 14.0, 36.0]), bins=[15, 20, 25, 35], labels=["cool", "ideal", "hot"]).tolist())'
			)
		).toBe("['cool', nan, nan]");
	});

	it('TryThis: Kepler (25.0 m²) is in (0, 25], with right=False in [25, 40)', () => {
		expect(
			run(
				'modules = pd.read_csv("modules.csv")\nk = modules["module_id"] == "KEP"\nprint(modules.loc[k, "area_m2"].item(), pd.cut(modules["area_m2"], bins=[0, 25, 40, 50])[k].item(), pd.cut(modules["area_m2"], bins=[0, 25, 40, 50], right=False)[k].item())\nprint(list(map(str, pd.cut(modules["area_m2"], bins=[0, 25, 40, 50], right=False).cat.categories)))'
			)
		).toBe("25.0 (0, 25] [25, 40)\n['[0, 25)', '[25, 40)', '[40, 50)']");
	});

	it('TryThis: bins=[20, 25, 30] gives 6 NaN: 4 cool, the 31.8 glitch, the missing temperature', () => {
		expect(
			run(
				'b = pd.cut(readings["temp_c"], bins=[20, 25, 30])\nprint(b.isna().sum(), sorted(readings.loc[b.isna(), "temp_c"].fillna(-1).tolist()))'
			)
		).toBe('6 [-1.0, 19.5, 19.7, 19.7, 19.9, 31.8]');
	});

	it('TryThis: labels=False gives bin numbers 0, 1, 2 as float64', () => {
		expect(
			run(
				'n = pd.cut(readings["temp_c"], bins=[15, 20, 25, 35], labels=False)\nprint(n.dtype, sorted(n.dropna().unique().tolist()))'
			)
		).toBe('float64 [0.0, 1.0, 2.0]');
	});

	const q = runSnippet(examples.qcut).trimEnd().split('\n\n');

	it('cut(kg, 3): 12 / 2 / 1, bins more than 13 kg wide, first edge just below 1.2', () => {
		expect(q[0]).toMatch(
			/^kg\n\(1\.16, 14\.467\]\s+12\n\(14\.467, 27\.733\]\s+2\n\(27\.733, 41\.0\]\s+1\nName: count, dtype: int64$/
		);
		expect(
			runSnippet(
				'import pandas as pd\nh = pd.read_csv("harvests.csv")\nprint(len(h), h["kg"].min(), h["kg"].max(), (h["kg"].max() - h["kg"].min()) / 3 > 13)'
			).trim()
		).toBe('15 1.2 41.0 True');
	});

	it('qcut(kg, 3): 5 / 5 / 5 with edges at 5.3 and 8.8', () => {
		expect(q[1]).toMatch(
			/^kg\n\(1\.199, 5\.3\]\s+5\n\(5\.3, 8\.8\]\s+5\n\(8\.8, 41\.0\]\s+5\nName: count, dtype: int64$/
		);
	});

	it('TryThis: qcut with labels small / medium / large', () => {
		expect(
			runSnippet(
				'import pandas as pd\nh = pd.read_csv("harvests.csv")\nprint(pd.qcut(h["kg"], 3, labels=["small", "medium", "large"]).value_counts(sort=False).to_dict())'
			).trim()
		).toBe("{'small': 5, 'medium': 5, 'large': 5}");
	});
});
