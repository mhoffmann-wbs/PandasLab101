// The Python the module shows and runs. `size-count.test.ts` runs it in .venv and pins
// the output the text describes.

export default {
	sensors: String.raw`import pandas as pd

readings = pd.read_csv("readings.csv")
by_module = readings.groupby("module_id")
print(by_module.size())
print()
print(by_module.count())`,
	missing: String.raw`import pandas as pd

readings = pd.read_csv("readings.csv")
by_module = readings.groupby("module_id")
share = 1 - by_module.count().div(by_module.size(), axis=0)
print(share[["temp_c", "humidity_pct", "co2_ppm"]].round(3))`
};
