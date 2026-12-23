// The Python the module shows and runs. `category.test.ts` runs it in .venv and pins the output the
// text describes.

export default {
	memory: String.raw`import pandas as pd

readings = pd.read_csv("readings_week.csv")
modules = readings["module_id"]
print(modules.dtype, modules.nunique())
print(modules.memory_usage(deep=True))

cat = modules.astype("category")
print(cat.dtype)
print(cat.cat.categories)
print(cat.cat.codes.dtype)
print(cat.cat.codes.head(3))
print(cat.memory_usage(deep=True))`,

	ordered: String.raw`import pandas as pd

harvests = pd.read_csv("harvests.csv")
grade_type = pd.CategoricalDtype(["C", "B", "A"], ordered=True)
harvests = harvests.assign(grade=harvests["grade"].astype(grade_type))

print(harvests.sort_values("grade")[["harvest_id", "grade"]].head(4))
print()
print((harvests["grade"] >= "B").sum())
print(harvests.loc[harvests["grade"].isna(), ["harvest_id", "grade"]])
print()
only_a = harvests[harvests["grade"] == "A"]
print(only_a["grade"].value_counts())
print()
print(only_a.groupby("grade")["kg"].sum())`
};
