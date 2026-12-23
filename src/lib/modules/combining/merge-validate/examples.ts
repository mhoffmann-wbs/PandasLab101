// The Python the module shows and runs. `merge-validate.test.ts` runs it in .venv and pins
// the output the text describes.

export default {
	check: String.raw`import pandas as pd

plantings = pd.read_csv("plantings.csv")
harvests = pd.read_csv("harvests.csv")
readings = pd.read_csv("readings.csv")

# 1. The explosion: every planting meets all 6 readings of its module
wide = plantings.merge(readings[["module_id", "temp_c"]], on="module_id")
print(len(plantings), "->", len(wide))

# 2. validate= states the relationship you expect
try:
    plantings.merge(harvests, on="planting_id", validate="one_to_one")
except pd.errors.MergeError as e:
    print(type(e).__name__)
    print(e)
print(len(plantings.merge(harvests, on="planting_id", validate="one_to_many")))
print(len(harvests.merge(plantings, on="planting_id", validate="many_to_one")))

# 3. The fix: one row per module first, then merge many-to-one
per_module = readings.groupby("module_id")["temp_c"].mean().reset_index()
fixed = plantings.merge(per_module, on="module_id", validate="many_to_one")
print(len(fixed))`
};
