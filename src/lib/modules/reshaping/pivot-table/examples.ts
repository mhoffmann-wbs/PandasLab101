// The Python the module shows and runs. `pivot-table.test.ts` runs it in .venv and pins the output
// the text describes.

export default {
	kg: String.raw`import pandas as pd

harvests = pd.read_csv("harvests.csv")

kg = harvests.pivot_table(index="planting_id", columns="grade", values="kg", aggfunc="sum")
print(kg)
print(kg.dtypes)
print()
filled = harvests.pivot_table(
    index="planting_id", columns="grade", values="kg", aggfunc="sum", fill_value=0
)
print(filled)
print()
print(pd.crosstab(harvests["planting_id"], harvests["grade"]))`,
	stats: String.raw`import pandas as pd

harvests = pd.read_csv("harvests.csv")
plantings = pd.read_csv("plantings.csv")

merged = harvests.merge(plantings, on="planting_id")
stats = merged.pivot_table(index="module_id", values="kg", aggfunc=["sum", "count", "max"])
print(stats)
print(list(stats.columns))
print(stats["count"])
print(stats[("sum", "kg")].sum().round(1))
print(stats[("count", "kg")].sum())`
};
