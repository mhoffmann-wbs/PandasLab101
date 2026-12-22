// The Python the module shows and runs. `combining-masks.test.ts` runs it in .venv and pins the
// output the text describes.

export default {
	combine: String.raw`import pandas as pd

readings = pd.read_csv("readings.csv")
warm = readings["temp_c"] > 22
dry = readings["humidity_pct"] < 70
print(readings[warm & dry])
print()
print(len(readings[warm | dry]), len(readings[~warm]))`
};
