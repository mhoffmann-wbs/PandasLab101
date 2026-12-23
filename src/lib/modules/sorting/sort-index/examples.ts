// The Python the module shows and runs. `sort-index.test.ts` runs it in .venv and pins the
// output the text describes.

export default {
	fresh: String.raw`import pandas as pd

harvests = pd.read_csv("harvests.csv")
crew = pd.read_csv("crew.csv")

top3 = harvests.nlargest(3, "kg")
print(top3.reset_index(drop=True))
print()
print(top3.reset_index())
print()
print(top3.sort_index())
print()
print(crew["role"].value_counts().sort_index())`,
	columns: String.raw`import pandas as pd

harvests = pd.read_csv("harvests.csv")
print(harvests.columns.tolist())
print(harvests.sort_index(axis=1).columns.tolist())
print(harvests.sort_index(axis=1, ascending=False).columns.tolist())
print()
print(harvests.sort_index(axis=1).head(2))`
};
