// The Python the module shows and runs. `transform.test.ts` runs it in .venv and pins
// the output the text describes.

export default {
	deviation: String.raw`import pandas as pd

readings = pd.read_csv("readings.csv")
module_mean = readings.groupby("module_id")["temp_c"].transform("mean")
print(len(module_mean), len(readings))
print(module_mean.head(3))
print()

readings["dev"] = readings["temp_c"] - module_mean
top = readings.sort_values("dev", ascending=False)
print(top[["module_id", "taken_at", "temp_c", "dev"]].head(3))`
};
