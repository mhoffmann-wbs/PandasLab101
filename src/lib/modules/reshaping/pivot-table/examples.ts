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
print(pd.crosstab(harvests["planting_id"], harvests["grade"]))`
};
