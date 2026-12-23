// The Python the module shows and runs. `isin-between.test.ts` runs it in .venv and pins the
// output the text describes.

export default {
	pick: String.raw`import pandas as pd

readings = pd.read_csv("readings.csv")
inner = readings["module_id"].isin(["KEP", "PLA"])
print(inner.sum())
print(readings[inner].head(3))
print()
mild = readings["temp_c"].between(21.8, 22.2)
print(readings[mild])`,
	nan: String.raw`import pandas as pd

readings = pd.read_csv("readings.csv")
temp = readings["temp_c"]
print((temp == float("nan")).sum())
print(temp.isin([float("nan")]).sum())
print(readings[temp.isin([float("nan")])])`
};
