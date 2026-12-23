// The Python the module shows and runs. `value-counts.test.ts` runs it in .venv and pins the output
// the text describes.

export default {
	grades: String.raw`import pandas as pd

harvests = pd.read_csv("harvests.csv")
print(harvests["grade"].value_counts())
print()
print(harvests["grade"].value_counts(dropna=False))`,
	arrived: String.raw`import pandas as pd

shipments = pd.read_csv("shipments.csv")
print(len(shipments))
print(shipments["arrived"].value_counts().sum())
print()
print(shipments["arrived"].value_counts(dropna=False))
print()
print(shipments["arrived"].value_counts(dropna=False, normalize=True))`
};
