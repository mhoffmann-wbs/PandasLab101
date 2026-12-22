// The Python the module shows and runs. `read-csv.test.ts` runs it in .venv and pins the output the
// text describes.

export default {
	first: String.raw`import pandas as pd

readings = pd.read_csv("readings.csv")
print(readings.head())
print()
print(readings.dtypes)
print()
print(readings.shape)`
};
