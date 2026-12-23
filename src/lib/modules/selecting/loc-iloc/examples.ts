// The Python the module shows and runs. `loc-iloc.test.ts` runs it in .venv and pins the output
// the text describes.

export default {
	pick: String.raw`import pandas as pd

readings = pd.read_csv("readings.csv")
hot = readings[readings["temp_c"] > 22]
print(hot.loc[5:11])
print()
print(hot.iloc[5:11])
print()
print(readings.loc[3:6, ["module_id", "temp_c"]])`,
	more: String.raw`import pandas as pd

readings = pd.read_csv("readings.csv")
print(readings.loc[[5, 2, 9]])
print()
print(readings.loc[:, "taken_at":"humidity_pct"].head(3))
print()
by_module = readings.set_index("module_id")
print(by_module.loc["KEP"])`
};
