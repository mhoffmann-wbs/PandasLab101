// The Python the module shows and runs. `series.test.ts` runs it in .venv and pins the output the
// text describes.

export default {
	temp: String.raw`import pandas as pd

readings = pd.read_csv("readings.csv")
temp = readings["temp_c"]
print(temp.head(6))
print(temp.index)
print(temp.dtype)
print(temp.name)
print(temp.values[:3])
print(temp.loc[3])`,
	areas: String.raw`import pandas as pd

areas = pd.Series({"TYC": 42.5, "COP": 38.0, "KEP": 25.0})
print(areas)
print(areas.index)
print(areas.loc["KEP"])`
};
