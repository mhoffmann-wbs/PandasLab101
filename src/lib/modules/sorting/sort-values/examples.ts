// The Python the module shows and runs. `sort-values.test.ts` runs it in .venv and pins the
// output the text describes.

export default {
	byGrade: String.raw`import pandas as pd

harvests = pd.read_csv("harvests.csv")
ranked = harvests.sort_values(["grade", "kg"], ascending=[True, False])
print(ranked[["harvest_id", "grade", "kg"]])`
};
