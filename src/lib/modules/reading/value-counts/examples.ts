// The Python the module shows and runs. `value-counts.test.ts` runs it in .venv and pins the output
// the text describes.

export default {
	grades: String.raw`import pandas as pd

harvests = pd.read_csv("harvests.csv")
print(harvests["grade"].value_counts())
print()
print(harvests["grade"].value_counts(dropna=False))`
};
