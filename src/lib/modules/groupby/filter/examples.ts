// The Python the module shows and runs. `filter.test.ts` runs it in .venv and pins
// the output the text describes.

export default {
	big: String.raw`import pandas as pd

harvests = pd.read_csv("harvests.csv")
print(harvests.groupby("planting_id")["kg"].sum())
print()
big = harvests.groupby("planting_id").filter(lambda g: g["kg"].sum() > 15)
print(big)`
};
