// The Python the module shows and runs. `merge.test.ts` runs it in .venv and pins the output the
// text describes.

export default {
	per_module: String.raw`import pandas as pd

harvests = pd.read_csv("harvests.csv")
plantings = pd.read_csv("plantings.csv")

merged = harvests.merge(plantings, on="planting_id")
print(list(merged.columns))
print(merged[["harvest_id", "planting_id", "kg", "module_id", "plants"]].head(3))
print(merged.shape)
print()
print(merged.groupby("module_id")["kg"].sum())`
};
