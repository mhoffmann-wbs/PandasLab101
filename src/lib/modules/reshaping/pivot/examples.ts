// The Python the module shows and runs. `pivot.test.ts` runs it in .venv and pins the output
// the text describes.

// `duplicates` raises a ValueError (the step player shows it); frames.ts cannot hold it because the
// crosscheck there expects pandas not to raise. crosscheck.test.ts covers it in corpus.ts.
export default {
	duplicates: String.raw`harvests.dropna().pivot(index="planting_id", columns="grade", values="kg")`,
	wide: String.raw`import pandas as pd

readings = pd.read_csv("readings.csv")

wide = readings.pivot(index="taken_at", columns="module_id", values="temp_c")
print(wide)
print(wide.columns.name)
print(list(wide.reset_index().columns))`,
	grid: String.raw`import pandas as pd

week = pd.read_csv("readings_week.csv")
kep = week[week["module_id"] == "KEP"].copy()
kep["day"] = kep["taken_at"].str[:10]
kep["hour"] = kep["taken_at"].str[11:13]

grid = kep.pivot(index="day", columns="hour", values="temp_c")
print(len(kep), grid.shape, grid.isna().sum().sum())
print(grid.loc["2041-03-11", "11":"16"])`
};
