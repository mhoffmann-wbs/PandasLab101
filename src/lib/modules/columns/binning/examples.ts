// The Python the module shows and runs. `binning.test.ts` runs it in .venv and pins the output the
// text describes.

export default {
	bands: String.raw`import pandas as pd

readings = pd.read_csv("readings.csv")
band = pd.cut(readings["temp_c"], bins=[15, 20, 25, 35], labels=["cool", "ideal", "hot"])
print(band.iloc[12:20])
print()
print(band.value_counts(sort=False))
print(band.isna().sum())
print()
print(pd.cut(readings["temp_c"], bins=[15, 20, 25, 35]).head(3))`,
	qcut: String.raw`import pandas as pd

harvests = pd.read_csv("harvests.csv")
print(pd.cut(harvests["kg"], 3).value_counts(sort=False))
print()
print(pd.qcut(harvests["kg"], 3).value_counts(sort=False))`
};
