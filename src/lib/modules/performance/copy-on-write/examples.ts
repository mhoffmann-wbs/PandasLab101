// The Python the module shows and runs. `copy-on-write.test.ts` runs it in .venv and pins the
// output the text describes.

export default {
	subset: String.raw`import warnings
import pandas as pd

readings = pd.read_csv("readings.csv")
ari = readings[readings["module_id"] == "ARI"]

with warnings.catch_warnings(record=True) as caught:
    warnings.simplefilter("always")
    ari["temp_c"] = 0.0

print("warnings:", len(caught))
print("ari:", ari["temp_c"].unique())
print(readings["temp_c"].head(3))
print("zeros in readings:", (readings["temp_c"] == 0).sum())`,

	chained: String.raw`import warnings
import pandas as pd

readings = pd.read_csv("readings.csv")

with warnings.catch_warnings(record=True) as caught:
    warnings.simplefilter("always")
    readings[readings["module_id"] == "ARI"]["temp_c"] = 0.0

print([w.category.__name__ for w in caught])
print("zeros after chained:", (readings["temp_c"] == 0).sum())

readings.loc[readings["module_id"] == "ARI", "temp_c"] = 0.0
print("zeros after loc:", (readings["temp_c"] == 0).sum())`,

	alias: String.raw`import pandas as pd

readings = pd.read_csv("readings.csv")
alias = readings
copied = readings.copy()

alias.loc[0, "temp_c"] = 99.0
print(alias is readings, readings.loc[0, "temp_c"])
print(copied.loc[0, "temp_c"])`,

	memory: String.raw`import numpy as np
import pandas as pd

readings = pd.read_csv("readings.csv")
temps = readings["temp_c"]

print(np.shares_memory(temps.to_numpy(), readings["temp_c"].to_numpy()))
temps.iloc[0] = -1.0
print(np.shares_memory(temps.to_numpy(), readings["temp_c"].to_numpy()))
print(temps.iloc[0], readings.loc[0, "temp_c"])`
};
