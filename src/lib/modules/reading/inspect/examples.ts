// The Python the module shows and runs. `inspect.test.ts` runs it in .venv and pins the output the
// text describes.

export default {
	look: String.raw`import pandas as pd

readings = pd.read_csv("readings.csv")
print(readings.tail(3))
print()
readings.info()
print()
print(readings.describe())`,
	skew: String.raw`import pandas as pd

harvests = pd.read_csv("harvests.csv")
harvests.info()
print()
print(harvests.describe())`
};
