// The Python the module shows and runs. `multiindex.test.ts` runs it in .venv and pins the output
// the text describes.

export default {
	select: String.raw`import pandas as pd

harvests = pd.read_csv("harvests.csv")
plantings = pd.read_csv("plantings.csv")

kg = harvests.merge(plantings, on="planting_id").groupby(["module_id", "grade"])["kg"].sum()
print(kg)
print(kg.index.names)
print()

print(kg.loc["ARI"])
print()
print(kg.loc[("ARI", "A")])
print()
print(kg.xs("A", level="grade"))`,
	slice: String.raw`import pandas as pd

harvests = pd.read_csv("harvests.csv")
plantings = pd.read_csv("plantings.csv")

kg = harvests.merge(plantings, on="planting_id").groupby(["module_id", "grade"])["kg"].sum()

print(kg.loc[pd.IndexSlice[:, "A"]])
print()
print(kg.loc[pd.IndexSlice["ARI":"KEP", ["A", "C"]]])
print()
print(kg.reset_index())`
};
