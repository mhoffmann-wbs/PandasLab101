// The Python the module shows and runs. `columns.test.ts` runs it in .venv and pins the output
// the text describes.

export default {
	pick: String.raw`import pandas as pd

readings = pd.read_csv("readings.csv")
one = readings["temp_c"]
two = readings[["module_id", "temp_c"]]
print(type(one).__name__, one.shape)
print(type(two).__name__, two.shape)
print()
print(one.head(3))
print()
print(two.head(3))`
};
