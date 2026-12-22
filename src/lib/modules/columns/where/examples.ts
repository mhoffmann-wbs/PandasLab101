// The Python the module shows and runs. `where.test.ts` runs it in .venv and pins the
// output the text describes.

export default {
	where: String.raw`import numpy as np
import pandas as pd

readings = pd.read_csv("readings.csv")
temp = readings["temp_c"]

clean = temp.mask(temp > 30)
print(pd.DataFrame({"temp_c": temp, "clean": clean}).loc[[22, 23]])
print(temp.where(temp <= 30).equals(clean))
print(clean.isna().sum())
print()

label = np.where(temp > 25, "warm", "ok")
print(type(label).__name__)
print(readings.assign(label=label)[["module_id", "temp_c", "label"]].iloc[[0, 23, 26]])`
};
