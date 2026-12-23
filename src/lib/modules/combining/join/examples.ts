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
print(result)`
};
