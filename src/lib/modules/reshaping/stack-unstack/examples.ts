// The Python the module shows and runs. `stack-unstack.test.ts` runs it in .venv and pins the output
// the text describes.

export default {
	roundtrip: String.raw`import pandas as pd

harvests = pd.read_csv("harvests.csv")

per_grade = harvests.groupby(["planting_id", "grade"])["kg"].sum()
table = per_grade.unstack()
print(table)
print(table.columns)
print()

back = table.stack()
print(len(back))
print(back.dropna())`,
	flat: String.raw`import pandas as pd

harvests = pd.read_csv("harvests.csv")

table = harvests.groupby(["planting_id", "grade"])["kg"].sum().unstack(fill_value=0)
report = table.reset_index()
print(report)
print(list(report.columns), report.columns.name)
print()

flat = report.rename_axis(columns=None)
print(flat)
print(list(flat.columns), flat.columns.name)`
};
