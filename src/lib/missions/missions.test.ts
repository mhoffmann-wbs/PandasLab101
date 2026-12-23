// Every mission is playable: each goal's solution reaches that goal in .venv, the start code and a
// plain look at any table don't reach all goals, and the texts exist in both languages.
import { beforeAll, describe, expect, it } from 'vitest';
import { langs } from '#lib/i18n/langs.ts';
import { chapters } from '#lib/modules/chapters.ts';
import { selene } from '#lib/data/index.ts';
import { CAPTURE_LIMIT } from '#lib/python/capture.ts';
import {
	hasVenvPython,
	runCells,
	runSnippet,
	type CellJob,
	type CellOutcome
} from '#lib/python/testing.ts';
import { feedback, reachedGoals, referenceCode, type Expected } from './check.ts';
import { CAPSTONE, missions } from './index.ts';

describe('mission definitions', () => {
	it('have unique ids, known chapters and unique goal ids', () => {
		expect(new Set(missions.map((m) => m.id)).size).toBe(missions.length);
		for (const m of missions) {
			expect(m.chapter === CAPSTONE || chapters.some((c) => c.id === m.chapter), m.id).toBe(true);
			expect(m.id.startsWith(`${m.chapter}-`), m.id).toBe(true);
			expect(m.goals.length, m.id).toBeGreaterThan(0);
			expect(new Set(m.goals.map((g) => g.id)).size, m.id).toBe(m.goals.length);
			expect(m.hints.length, m.id).toBeGreaterThan(0);
			expect(m.start.startsWith(m.setup), `${m.id}: start begins with setup`).toBe(true);
		}
	});

	it('have every text in every language', () => {
		for (const m of missions) {
			const texts = [m.title, m.story, m.success, ...m.hints, ...m.goals.map((g) => g.label)];
			for (const text of texts) for (const l of langs) expect(text[l]?.trim(), m.id).toBeTruthy();
		}
	});
});

describe.skipIf(!hasVenvPython())('missions in .venv', () => {
	// One Python process for everything: per mission the references (each in a fresh namespace),
	// then each solution as you would type it, the start code and every plain table.
	const plain = selene.map((t) => t.name);
	type Plan = { refs: number[]; solutions: number[]; start: number; tables: number[] };
	const plans = new Map<string, Plan>();
	let out: CellOutcome[] = [];

	beforeAll(() => {
		const jobs: CellJob[] = [];
		const add = (job: CellJob) => jobs.push(job) - 1;
		for (const m of missions) {
			const scope = `play:${m.id}`;
			plans.set(m.id, {
				refs: m.goals.map((g) =>
					add({ code: referenceCode(m, g), scope: `ref:${m.id}:${g.id}`, fresh: true })
				),
				solutions: m.goals.map((g) =>
					add({ code: referenceCode(m, g), scope, fresh: true, display: true })
				),
				start: add({ code: m.start, scope, fresh: true, display: true }),
				tables: plain.map((t) =>
					add({ code: `${m.setup}\n${t} = pd.read_csv("${t}.csv")\n${t}`, scope, fresh: true })
				)
			});
		}
		out = runCells(jobs);
	}, 120_000);

	const ok = (i: number) => {
		const o = out[i];
		if (!o.ok) throw new Error(o.error);
		return o;
	};

	it.each(missions.map((m) => ({ id: m.id, m })))('$id', ({ m }) => {
		const plan = plans.get(m.id)!;
		const expected: Expected = {};
		m.goals.forEach((g, k) => {
			const ref = ok(plan.refs[k]);
			expect(ref.value, `${g.id}: the solution ends with an expression`).not.toBeNull();
			const v = ref.value!;
			if (v.kind !== 'scalar' && v.kind !== 'other') {
				expect(v.rows, `${g.id}: not empty`).toBeGreaterThan(0);
				expect(v.rows, `${g.id}: fits the capture`).toBeLessThan(CAPTURE_LIMIT);
			}
			expected[g.id] = v;
		});
		// Each solution reaches its goal (and possibly others).
		m.goals.forEach((g, k) => {
			expect(reachedGoals(m.goals, ok(plan.solutions[k]), expected), g.id).toContain(g.id);
		});
		// Goals are distinct: no single reference reaches two goals.
		m.goals.forEach((g, k) => {
			const run = { ...ok(plan.refs[k]), vars: {} };
			expect(reachedGoals(m.goals, run, expected), g.id).toEqual([g.id]);
		});
		// The start code and a plain table leave goals open, and they get feedback.
		for (const i of [plan.start, ...plan.tables]) {
			const run = ok(i);
			const reached = reachedGoals(m.goals, run, expected);
			expect(reached.length, run.expr ?? '').toBeLessThan(m.goals.length);
			const open = m.goals.filter((g) => !reached.includes(g.id));
			expect(feedback(open, run, expected).kind).not.toBe('noResult');
		}
	});
});

describe.skipIf(!hasVenvPython())('mission claims', () => {
	// What a mission's goals, hints and success text promise, checked on a wrong and a right attempt.
	const play = (id: string, attempts: string[]) => {
		const m = missions.find((x) => x.id === id)!;
		const out = runCells([
			...m.goals.map((g) => ({ code: referenceCode(m, g), scope: `ref:${g.id}`, fresh: true })),
			...attempts.map((code) => ({ code: `${m.setup}\n${code}`, scope: 'try', fresh: true }))
		]);
		const runs = out.map((o) => {
			if (!o.ok) throw new Error(o.error);
			return o;
		});
		const expected: Expected = {};
		m.goals.forEach((g, k) => (expected[g.id] = runs[k].value!));
		return runs.slice(m.goals.length).map((o) => reachedGoals(m.goals, o, expected));
	};

	it('selecting-warm-audit: the labels count; reset_index or a position slice misses the goal', () => {
		const [right, reset, iloc] = play('selecting-warm-audit', [
			'warm.loc[18:23]',
			'warm.loc[18:23].reset_index(drop=True)',
			'warm.iloc[18:23]'
		]);
		expect(right).toEqual(['labels']);
		expect(reset).toEqual([]);
		expect(iloc).toEqual([]);
	});

	it('columns-morning-log: " C" also matches KEP CO2; r"\\d C" finds the three temperatures', () => {
		const out = runSnippet(String.raw`import pandas as pd
c = pd.read_csv("crew_log.csv")
print(c.index[c["entry"].str.contains(" C")].tolist())
print(c.index[c["entry"].str.contains(r"\d C")].tolist())
print(c["author"].str.split(" ").str[0].tolist())`);
		expect(out.trim().split('\n')).toEqual([
			'[0, 2, 3, 4]',
			'[0, 3, 4]',
			"['Kenji', 'Priya', 'Jonas', 'Wanjiru', 'Ayla', 'Priya']"
		]);
	});
});

describe.skipIf(!hasVenvPython())('capstone claims', () => {
	// The numbers the capstone's stories, hints and success texts state, and its traps.
	const setupOf = (id: string) => missions.find((m) => m.id === id)!.setup;
	const lines = (id: string, code: string) =>
		runSnippet(`${setupOf(id)}\n${code}`)
			.trim()
			.split('\n');

	it('step 1: no harvest lost in the merges; days range from 30 (basil) to 100 (potato)', () => {
		const next = setupOf('capstone-yield');
		expect(
			runSnippet(`${next}
print(len(full))
print(full.loc[full["days"].idxmax(), "species"], full["days"].max())
print(full.loc[full["days"].idxmin(), "species"], full["days"].min())`)
				.trim()
				.split('\n')
		).toEqual(['15', 'potato 100', 'basil 30']);
	});

	it('step 2: TYC has most kg, ARI best per m²; 0.95 overall, 0.34 with full["area_m2"], 0.97 as a mean', () => {
		expect(
			lines(
				'capstone-yield',
				`kg = full.groupby("name")["kg"].sum()
print(kg.idxmax(), kg.max())
print(round(full["kg"].sum() / modules["area_m2"].sum(), 2))
print(round(full["kg"].sum() / full["area_m2"].sum(), 2))
${'yield_table = full.groupby(["module_id", "name"]).agg(kg=("kg", "sum"), area_m2=("area_m2", "first")).reset_index()'}
yield_table["kg_per_m2"] = (yield_table["kg"] / yield_table["area_m2"]).round(2)
print(round(yield_table["kg_per_m2"].mean(), 2))
print(yield_table.sort_values("kg_per_m2")["name"].tolist(), yield_table["kg_per_m2"].max(), yield_table["kg_per_m2"].min())`
			)
		).toEqual([
			'Tycho 41.0',
			'0.95',
			'0.34',
			'0.97',
			"['Copernicus', 'Plato', 'Tycho', 'Kepler', 'Aristarchus'] 1.24 0.66"
		]);
	});

	it('step 3: five on time, planting 2 one day late, 4 one day early; late != 0 keeps the strawberries', () => {
		expect(
			lines(
				'capstone-on-schedule',
				`first = full.groupby("planting_id").agg(days=("days", "min"), days_to_harvest=("days_to_harvest", "first"), species=("species", "first"))
late = first["days"] - first["days_to_harvest"]
print((late == 0).sum())
print(late[late.abs() > 0].to_dict())
print(late[late != 0].index.tolist(), first.loc[8, "species"])`
			)
		).toEqual(['5', '{2: 1.0, 4: -1.0}', '[2, 4, 8] strawberry']);
	});

	it('step 4: hours per module; the three plantings below 0.9; without dropna PLA drops', () => {
		expect(
			lines(
				'capstone-climate',
				`print(readings.groupby("module_id")["temp_c"].count().to_dict())
def share(r):
    m = r.merge(plantings, on="module_id").merge(crops, on="crop_id")
    m["in_range"] = m["temp_c"].between(m["temp_min_c"], m["temp_max_c"])
    return m.groupby("planting_id")["in_range"].mean().round(3)
s = share(readings.dropna(subset=["temp_c"]))
print(s[s < 0.9].to_dict(), s[8])
raw = share(readings)
print(raw[4], raw[8])
print(round(readings.loc[readings["module_id"] == "ARI", "temp_c"].mean()), crops.loc[crops["crop_id"] == 8, "temp_max_c"].item())`
			)
		).toEqual([
			"{'ARI': 168, 'COP': 168, 'KEP': 165, 'PLA': 166, 'TYC': 168}",
			'{2: 0.333, 4: 0.602, 5: 0.5} 1.0',
			'0.595 0.988',
			'26 26.0'
		]);
	});

	it('step 5: 146.6 kg, 79.7 in the week to 10 March, a partial last week to 17 March; ARI worst', () => {
		expect(
			lines(
				'capstone-report',
				`w = harvests.resample("W", on="harvested")["kg"].sum()
print(round(w.sum(), 1), w.idxmax().date(), w.max(), w.index[-1].date(), w.iloc[-1], harvests["harvested"].max().date())
worst = climate.groupby("module_id")["share"].min().round(3)
print(worst.idxmin(), worst.min())
print(climate.loc[climate["planting_id"] == 1, "share"].round(3).item())`
			)
		).toEqual(['146.6 2041-03-10 79.7 2041-03-17 56.1 2041-03-14', 'ARI 0.333', '0.994']);
	});
});
