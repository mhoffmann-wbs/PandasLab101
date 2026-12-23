// The Python the module shows and runs. `merge-how.test.ts` runs it in .venv and pins the output
// the text describes.

export default {
	report: String.raw`import pandas as pd

plantings = pd.read_csv("plantings.csv")
harvests = pd.read_csv("harvests.csv")

report = plantings.merge(harvests, on="planting_id", how="left", indicator=True)
print(report.shape)
missing = report[report["_merge"] == "left_only"]
print(missing[["planting_id", "module_id", "harvest_id", "kg", "_merge"]])
print()
print(report.dtypes)`,
	rota: String.raw`import pandas as pd

crew = pd.read_csv("crew.csv")
rota = pd.read_csv("rota.csv")

week = crew.merge(rota, on="crew_id", how="left")
print(week.shape)
print(week[["name", "shift", "mon", "tue", "wed"]])
print()
print(week.fillna("off")[["name", "shift", "mon", "tue", "wed", "thu", "fri", "sat", "sun"]])`
};
