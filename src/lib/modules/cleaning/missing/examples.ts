// The Python the module shows and runs. `missing.test.ts` runs it in .venv and pins the output the
// text describes.

export default {
	missing: String.raw`import numpy as np
import pandas as pd

readings = pd.read_csv("readings.csv")
harvests = pd.read_csv("harvests.csv")
print(readings.isna().sum())
print()
print(readings[readings["temp_c"].isna() | readings["co2_ppm"].isna()])
print()
print(harvests[harvests["grade"].isna()])
print()
s = pd.Series([1.0, None, 3.0])
print(s)
print(s == np.nan)
print(s.isna())
print()
print(readings["co2_ppm"].astype("Int64").loc[15:17])`
};
