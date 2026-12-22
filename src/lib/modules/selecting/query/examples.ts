// The Python the module shows and runs. `query.test.ts` runs it in .venv and pins the output the
// text describes.

export default {
	query: String.raw`import pandas as pd

readings = pd.read_csv("readings.csv")
hot_dry = readings.query("temp_c > 25 and humidity_pct < 70")
print(hot_dry)
print()
print(len(readings.query("not temp_c > 22")), len(readings.query("temp_c <= 22")))`
};
