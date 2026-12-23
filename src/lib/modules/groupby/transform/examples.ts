// The Python the module shows and runs. `transform.test.ts` runs it in .venv and pins
// the output the text describes.

export default {
	deviation: String.raw`import pandas as pd

readings = pd.read_csv("readings.csv")
module_mean = readings.groupby("module_id")["temp_c"].transform("mean")
print(len(module_mean), len(readings))
print(module_mean.head(3))
print()

readings["dev"] = readings["temp_c"] - module_mean
top = readings.sort_values("dev", ascending=False)
print(top[["module_id", "taken_at", "temp_c", "dev"]].head(3))`,
	share: String.raw`import pandas as pd

harvests = pd.read_csv("harvests.csv")
total = harvests.groupby("planting_id")["kg"].transform("sum")
harvests["share"] = harvests["kg"] / total
print(harvests.sort_values(["planting_id", "harvest_id"])[["harvest_id", "planting_id", "kg", "share"]].round(3))
print()
print(harvests.groupby("planting_id")["share"].sum().round(6).tolist())`
};
