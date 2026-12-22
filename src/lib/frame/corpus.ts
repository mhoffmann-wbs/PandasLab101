// Expressions the teaching engine must evaluate exactly like pandas (see crosscheck.test.ts): same
// values, dtypes, index, column names and row order. Each table name stands for
// `pd.read_csv("<name>.csv")`. An entry with `error` must raise that exception in pandas and a
// runtime TeachError with the same `pyType` in the engine.

export type CorpusEntry = string | { code: string; error: string };

export const corpus: CorpusEntry[] = [
	// tables, columns
	'readings',
	'modules',
	'shipments',
	'readings["temp_c"]',
	'readings.temp_c',
	'readings[["module_id", "temp_c"]]',
	'crops[["variety", "species"]]',
	{ code: 'readings["nope"]', error: 'KeyError' },
	{ code: 'readings[["temp_c", "nope"]]', error: 'KeyError' },
	{ code: 'readings.nope', error: 'AttributeError' },
	{ code: 'nope', error: 'NameError' },

	// arithmetic, NaN propagation, dtypes
	'readings["temp_c"] * 1.8 + 32',
	'readings["temp_c"] * 9 / 5 + 32',
	'readings["co2_ppm"] / 1000',
	'readings["reading_id"] * 2',
	'readings["reading_id"] / 2',
	'readings["reading_id"] // 4',
	'readings["reading_id"] % 4',
	'-readings["temp_c"]',
	'readings["temp_c"] - readings["temp_c"].mean()',
	'readings["humidity_pct"] - readings["temp_c"]',
	'crops["temp_max_c"] - crops["temp_min_c"]',
	'modules["area_m2"] ** 2',
	'readings["reading_id"] ** 2',
	'crops["species"] + " / " + crops["variety"]',
	{ code: 'readings["module_id"] + 1', error: 'TypeError' },

	// comparisons and masks
	'readings["temp_c"] > 22',
	'readings["temp_c"] >= 22.2',
	'readings["temp_c"] != readings["temp_c"]',
	'readings["co2_ppm"] == 832',
	'readings["module_id"] == "ARI"',
	'readings["module_id"] != "ARI"',
	'readings["module_id"] < "KEP"',
	'(readings["temp_c"] > 22) & (readings["humidity_pct"] < 70)',
	'(readings["temp_c"] > 25) | (readings["co2_ppm"] < 750)',
	'~(readings["temp_c"] > 22)',
	'(readings["temp_c"] > 22) ^ (readings["humidity_pct"] > 65)',
	'readings["reading_id"] & 3',
	{ code: 'readings["module_id"] > 3', error: 'TypeError' },
	{ code: 'readings["temp_c"] > 22 & readings["humidity_pct"] < 70', error: 'TypeError' },
	{ code: 'readings["temp_c"] > 22 and readings["humidity_pct"] < 70', error: 'ValueError' },
	{ code: 'not readings["temp_c"] > 22', error: 'ValueError' },
	{ code: '0 < readings["temp_c"] < 22', error: 'ValueError' },
	{ code: '~readings["temp_c"]', error: 'TypeError' },
	'readings["temp_c"].isna()',
	'readings["co2_ppm"].notna()',
	'readings["temp_c"].between(20, 22)',
	'readings["temp_c"].between(20, 22, inclusive="neither")',
	'readings["module_id"].isin(["ARI", "PLA"])',
	'harvests["grade"].isin(["A"])',
	{ code: 'readings["module_id"].isin("ARI")', error: 'TypeError' },

	// filtering
	'readings[readings["temp_c"] > 22]',
	'readings[readings["module_id"] == "KEP"]',
	'readings[(readings["temp_c"] > 22) & (readings["humidity_pct"] < 70)]',
	'readings[readings["co2_ppm"].isna()]',
	'readings[~readings["temp_c"].isna()]',
	'readings[readings["temp_c"] > readings["temp_c"].mean()]',
	'readings["temp_c"][readings["temp_c"] > 25]',
	'readings[readings["temp_c"] > 22]["module_id"]',
	'readings[readings["temp_c"] > 100]',
	'harvests[harvests["grade"] == "A"]',
	'shipments[shipments["perishable"]]',
	'shipments[~shipments["perishable"]]',
	{ code: 'readings[readings["temp_c"].head(3) > 1]', error: 'IndexingError' },

	// loc / iloc
	'readings.loc[3]',
	'modules.loc[2]',
	'crops.loc[1, ["temp_min_c", "temp_max_c"]]',
	'readings.loc[3:6]',
	'readings.loc[3:6, "temp_c"]',
	'readings.loc[3:6, ["module_id", "temp_c"]]',
	'readings.loc[:, "taken_at":"humidity_pct"]',
	'readings.loc[[5, 2, 9]]',
	'readings.loc[3, "temp_c"]',
	'readings.loc[readings["temp_c"] > 25, "module_id"]',
	'readings.loc[readings["temp_c"] > 25, ["module_id", "temp_c"]]',
	'readings[readings["temp_c"] > 22].loc[5:12]',
	'readings.iloc[3]',
	'readings.iloc[-1]',
	'readings.iloc[3:6]',
	'readings.iloc[:3, :2]',
	'readings.iloc[[0, -1]]',
	'readings.iloc[::10]',
	'readings.iloc[3, 3]',
	'readings.iloc[-3:]',
	'readings[readings["temp_c"] > 22].iloc[0:3]',
	'readings["temp_c"].iloc[0:4]',
	'readings["temp_c"].loc[2:4]',
	{ code: 'readings.loc[99]', error: 'KeyError' },
	{ code: 'readings.iloc[99]', error: 'IndexError' },
	'readings.iloc[readings["temp_c"] > 22]',
	'readings["temp_c"][readings["temp_c"] > 22].sort_values().loc[23:20]',
	{
		code: 'readings["temp_c"][readings["temp_c"] > 22].sort_values().loc[5:12]',
		error: 'KeyError'
	},
	'readings[readings["temp_c"] > 22].loc[0:3]',
	{ code: 'readings[readings["temp_c"] > 22].loc[0]', error: 'KeyError' },

	// head / tail
	'readings.head()',
	'readings.head(3)',
	'readings.tail(2)',
	'readings.head(-27)',
	'readings.head(100)',
	'readings["temp_c"].head(3)',
	'readings[readings["temp_c"] > 22].head(3)',

	// sorting (ties are compared as a set, see crosscheck.test.ts)
	'readings.sort_values("temp_c")',
	'readings.sort_values("temp_c", ascending=False)',
	'readings.sort_values("temp_c", na_position="first")',
	'readings.sort_values("co2_ppm", ascending=False).head(5)',
	'readings.sort_values(["module_id", "temp_c"])',
	'readings.sort_values(["module_id", "temp_c"], ascending=[True, False])',
	'readings.sort_values("module_id", kind="stable")',
	'crops.sort_values("days_to_harvest")',
	'readings["temp_c"].sort_values()',
	'readings["temp_c"].sort_values(ascending=False).head(3)',
	'readings[readings["temp_c"] > 22].sort_values("humidity_pct")',
	{ code: 'readings.sort_values("nope")', error: 'KeyError' },

	// assign
	'readings.assign(temp_f=readings["temp_c"] * 1.8 + 32)',
	'readings.assign(temp_f=lambda d: d["temp_c"] * 1.8 + 32)',
	'readings.assign(hot=readings["temp_c"] > 25, site="Selene")',
	'readings.assign(temp_c=readings["temp_c"] + 1)',
	'readings.assign(a=1, b=lambda d: d["a"] + d["reading_id"])',
	'readings[readings["module_id"] == "ARI"].assign(delta=lambda d: d["temp_c"] - d["temp_c"].mean())',
	'crops.assign(span=crops["temp_max_c"] - crops["temp_min_c"]).sort_values("span", kind="stable")',

	// reductions
	'readings["temp_c"].mean()',
	'readings["temp_c"].sum()',
	'readings["temp_c"].min()',
	'readings["temp_c"].max()',
	'readings["temp_c"].median()',
	'readings["temp_c"].count()',
	'readings["co2_ppm"].sum()',
	'readings["reading_id"].sum()',
	'readings["reading_id"].mean()',
	'readings["reading_id"].max()',
	'readings["module_id"].min()',
	'readings_week["temp_c"].mean()',
	'readings_week["humidity_pct"].sum()',
	'(readings["temp_c"] > 22).sum()',
	'readings[readings["module_id"] == "ARI"]["temp_c"].mean()',
	{ code: 'readings["module_id"].mean()', error: 'TypeError' },

	// chains over several lines
	`(readings
    [readings["temp_c"] > 22]
    .sort_values("temp_c", ascending=False)
    .head(3))`
];
