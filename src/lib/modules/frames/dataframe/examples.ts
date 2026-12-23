// The Python the module shows and runs. `dataframe.test.ts` runs it in .venv and pins the output
// the text describes.

export default {
	modules: String.raw`import pandas as pd

modules = pd.read_csv("modules.csv")
print(modules)
print(modules.dtypes)
print(modules.shape)
print(modules.columns)
print(modules.index)
zone = modules["zone"]
print(zone)`,
	crops: String.raw`import pandas as pd

crops = pd.read_csv("crops.csv")
print(crops.dtypes)
print(crops["days_to_harvest"].tolist())
print(crops["days_to_harvest"].isna().sum())`
};
