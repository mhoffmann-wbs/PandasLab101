// The Python the module shows and runs. `multiple-keys.test.ts` runs it in .venv and pins
// the output the text describes.

export default {
	grades: String.raw`import pandas as pd

harvests = pd.read_csv("harvests.csv")
per_grade = harvests.groupby(["planting_id", "grade"])["kg"].sum()
print(per_grade)
print()
print(per_grade.index.names)
print()
print(per_grade.reset_index())`,
	wide: String.raw`import pandas as pd

harvests = pd.read_csv("harvests.csv")
per_grade = harvests.groupby(["planting_id", "grade"])["kg"].sum()
table = per_grade.unstack()
print(table)
print()
print(table.shape)`
};
