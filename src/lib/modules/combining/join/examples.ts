// The Python the module shows and runs. `join.test.ts` runs it in .venv and pins
// the output the text describes.

export default {
	lookup: String.raw`import pandas as pd

plantings = pd.read_csv("plantings.csv")
modules = pd.read_csv("modules.csv")

by_id = modules.set_index("module_id")
print(by_id)
print()
result = plantings.join(by_id, on="module_id")
print(result)`,
	many: String.raw`import pandas as pd

modules = pd.read_csv("modules.csv")
plantings = pd.read_csv("plantings.csv")
harvests = pd.read_csv("harvests.csv")

kg = harvests.merge(plantings, on="planting_id").groupby("module_id").agg(kg=("kg", "sum"))
count = plantings.groupby("module_id").agg(plantings=("planting_id", "count"))

summary = modules.set_index("module_id")[["name", "zone"]].join([kg, count])
print(summary)
print(summary.shape)`
};
