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
print(readings.loc[3:6, ["module_id", "temp_c"]])`
};
