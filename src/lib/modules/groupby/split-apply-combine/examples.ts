// The Python the module shows and runs. `split-apply-combine.test.ts` runs it in .venv and pins
// the output the text describes.

export default {
	mean: String.raw`import pandas as pd

readings = pd.read_csv("readings.csv")
by_module = readings.groupby("module_id")
print(by_module)
print()
print(by_module["temp_c"].mean())`,
	describe: String.raw`import pandas as pd

readings = pd.read_csv("readings.csv")
overview = readings.groupby("module_id")["temp_c"].describe()
print(overview.round(2))`
};
