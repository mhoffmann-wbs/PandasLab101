// The Python the module shows and runs. `dropna-fillna.test.ts` runs it in .venv and pins the
// output the text describes.

export default {
	fix: String.raw`import pandas as pd

readings = pd.read_csv("readings.csv")
harvests = pd.read_csv("harvests.csv")
print(readings.shape, readings.dropna().shape, readings.dropna(subset=["temp_c"]).shape)
print()
filled = readings["temp_c"].ffill()
print(pd.DataFrame({"raw": readings["temp_c"], "ffill": filled}).loc[25:27])
print()
print(round(readings["temp_c"].fillna(readings["temp_c"].mean()).loc[26], 1))
print(readings.fillna({"temp_c": 20.0, "humidity_pct": 60.0}).isna().sum())
print()
print(harvests["grade"].fillna(0).dtype)
print(harvests["grade"].fillna("n/a").dtype)`
};
