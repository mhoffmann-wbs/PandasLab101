// The Python the module shows and runs. `sort-values.test.ts` runs it in .venv and pins the
// output the text describes.

export default {
	byGrade: String.raw`import pandas as pd

harvests = pd.read_csv("harvests.csv")
ranked = harvests.sort_values(["grade", "kg"], ascending=[True, False])
print(ranked[["harvest_id", "grade", "kg"]])`,
	bySurname: String.raw`import pandas as pd

crew = pd.read_csv("crew.csv")
by_surname = crew.sort_values("name", key=lambda s: s.str.split().str[-1])
print(by_surname[["crew_id", "name"]])`
};
