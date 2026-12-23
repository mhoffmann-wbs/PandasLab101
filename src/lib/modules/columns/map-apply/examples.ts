// The Python the module shows and runs. `map-apply.test.ts` runs it in .venv and pins the
// output the text describes.

export default {
	grades: String.raw`import pandas as pd

harvests = pd.read_csv("harvests.csv")
points = harvests["grade"].map({"A": 3, "B": 2, "C": 1})
print(points.tail(4))
print(points.dtype)
print()

doubled = harvests["kg"].apply(lambda kg: kg * 2)
print(doubled.equals(harvests["kg"] * 2))
print()

def label(kg):
    return "big" if kg > 10 else "small"

print(harvests["kg"].apply(label).value_counts())`,
	lookup: String.raw`import pandas as pd

readings = pd.read_csv("readings.csv")
modules = pd.read_csv("modules.csv")
area = modules.set_index("module_id")["area_m2"]
print(area)
print()
with_area = readings.assign(area_m2=readings["module_id"].map(area))
print(with_area[["module_id", "area_m2"]].drop_duplicates())
print(with_area["area_m2"].isna().sum())
print(with_area["area_m2"].equals(readings["module_id"].map(area.to_dict())))`
};
