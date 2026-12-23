import { describe, expect, it } from 'vitest';
import { hasVenvPython, runSnippet } from '#lib/python/testing.ts';
import examples from './examples.ts';

// Pins the claims content.{en,de}.md makes about the charts (the data behind them, not pixels)
// and the number of figures each snippet produces.
const HEAD = 'import matplotlib\nmatplotlib.use("Agg")\nimport matplotlib.pyplot as plt\n';
const figures = (code: string) =>
	runSnippet(`${HEAD}${code}\nprint("FIGS", len(plt.get_fignums()))`);
const lastLine = (s: string) => s.trim().split('\n').pop();

describe.skipIf(!hasVenvPython())('output/plot', () => {
	const line = figures(examples.line);
	const bar = figures(examples.bar);
	const hist = figures(examples.hist);

	it('each snippet draws exactly one figure', () => {
		expect(lastLine(line)).toBe('FIGS 1');
		expect(lastLine(bar)).toBe('FIGS 1');
		expect(lastLine(hist)).toBe('FIGS 1');
	});

	it('line: 168 hours x 5 modules; ARI warmest (26.2), KEP coolest (19.5)', () => {
		expect(line).toContain('(168, 5)');
		expect(line).toMatch(/ARI\s+26\.2/);
		expect(line).toMatch(/KEP\s+19\.5/);
		const means = runSnippet(
			`${examples.line}\nprint(temps.mean().idxmax(), temps.mean().idxmin())`
		);
		expect(lastLine(means)).toBe('ARI KEP');
	});

	it('line: five lines; ARI spike 33.1 at 2041-03-12 03:00 is its maximum and the week maximum', () => {
		const r = runSnippet(
			`${HEAD}${examples.line}\nax = plt.gca()\nprint(len(ax.lines), ax.get_ylabel(), "|", ax.get_title())\nprint(temps["ARI"].idxmax(), temps["ARI"].max(), temps.max().max())\nprint((temps["ARI"] > 30).sum())`
		)
			.trim()
			.split('\n');
		expect(r.at(-3)).toBe('5 temp_c (°C) | Hourly temperature, 2041-03-08 to 2041-03-14');
		expect(r.at(-2)).toBe('2041-03-12 03:00:00 33.1 33.1');
		expect(r.at(-1)).toBe('1');
	});

	it('line: KEP has 3 NaN (the gap), PLA 2, the others none; the plotted KEP line contains the NaN', () => {
		const r = runSnippet(
			`${HEAD}${examples.line}\nprint(temps.isna().sum().to_dict())\nax = plt.gca()\nimport numpy as np\nlab = {l.get_label(): l for l in ax.lines}\nprint(int(np.isnan(lab["KEP"].get_ydata(orig=False).astype(float)).sum()))`
		)
			.trim()
			.split('\n');
		expect(r.at(-2)).toBe("{'ARI': 0, 'COP': 0, 'KEP': 3, 'PLA': 2, 'TYC': 0}");
		expect(r.at(-1)).toBe('3');
		const gap = runSnippet(
			`${examples.line}\nprint(temps["KEP"][temps["KEP"].isna()].index.tolist())`
		);
		expect(gap).toContain('2041-03-11 13:00:00');
		expect(gap).toContain('2041-03-11 15:00:00');
	});

	it('bar: kg per module sorted TYC 41.0 ... PLA 16.3, total 146.6; 5 bars', () => {
		const rows = bar
			.split('\n')
			.slice(0, 6)
			.map((l) => l.trim().split(/\s+/).join(' '));
		expect(rows).toEqual(['module_id', 'TYC 41.0', 'ARI 37.8', 'KEP 26.4', 'COP 25.1', 'PLA 16.3']);
		const r = runSnippet(
			`${HEAD}${examples.bar}\nprint(round(kg_per_module.sum(), 1), len(plt.gca().patches), harvests.shape)`
		);
		expect(lastLine(r)).toBe('146.6 5 (15, 5)');
	});

	it('hist: 835 temperatures, min 18.7, max 33.1; 15 bars; the spike is a lone bar on the right', () => {
		expect(hist).toMatch(/count\s+835\.0/);
		expect(hist).toMatch(/min\s+18\.7/);
		expect(hist).toMatch(/max\s+33\.1/);
		const r = runSnippet(
			`${HEAD}${examples.hist}\ncounts = [int(p.get_height()) for p in plt.gca().patches]\nprint(len(counts), counts[-1], counts[-2], counts[-3])\nt = readings_week["temp_c"].dropna()\nprint(round(t.between(19, 26).mean(), 2), (t > 26).sum() , (t > 27).sum())`
		)
			.trim()
			.split('\n');
		const [shape, share] = r.slice(-2);
		expect(shape).toBe('15 1 0 0');
		expect(Number(share.split(' ')[0])).toBeGreaterThan(0.8);
		const c = runSnippet(
			`${HEAD}${examples.hist}\nc = [int(p.get_height()) for p in plt.gca().patches]\nprint(c[3], c[4], c[5], c[-6:-1])`
		);
		expect(lastLine(c)).toBe('112 11 54 [0, 0, 0, 0, 0]');
	});

	it('TryThis: temps["KEP"].plot() keeps the 3 NaN', () => {
		const r = figures(
			`${examples.line}\nplt.close("all")\nax = temps["KEP"].plot()\nprint(len(ax.lines), int(temps["KEP"].isna().sum()))`
		)
			.trim()
			.split('\n');
		expect(r.at(-2)).toBe('1 3');
	});

	it('TryThis: barh and kind="bar" draw one figure with 5 bars; bins=30 gives 30 bars; figsize', () => {
		const r = runSnippet(
			`${HEAD}${examples.bar}\nplt.close("all")\nax = kg_per_module.plot.barh()\nn1 = len(ax.patches)\nplt.close("all")\nax = kg_per_module.plot(kind="bar")\nprint(n1, len(ax.patches), len(plt.get_fignums()))`
		);
		expect(lastLine(r)).toBe('5 5 1');
		const h = runSnippet(
			`${HEAD}${examples.hist}\nplt.close("all")\nax = readings_week["temp_c"].plot.hist(bins=30)\nprint(len(ax.patches))`
		);
		expect(lastLine(h)).toBe('30');
		const f = runSnippet(
			`${HEAD}${examples.line}\nplt.close("all")\nax = temps.plot(figsize=(8, 3))\nprint(tuple(float(x) for x in ax.figure.get_size_inches()))`
		);
		expect(lastLine(f)).toBe('(8.0, 3.0)');
	});
});
