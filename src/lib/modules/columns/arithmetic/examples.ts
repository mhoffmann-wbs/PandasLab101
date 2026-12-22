// The Python the module shows and runs. `arithmetic.test.ts` runs it in .venv and pins the
// output the text describes.

export default {
	fahrenheit: String.raw`import pandas as pd

readings = pd.read_csv("readings.csv")
temp_f = readings["temp_c"] * 1.8 + 32
print(temp_f.head(4))
print(temp_f.loc[26])
print()

crops = pd.read_csv("crops.csv")
span = crops["temp_max_c"] - crops["temp_min_c"]
print(span.head(4))
print(span.dtype)
print()

plantings = pd.read_csv("plantings.csv")
print(plantings["plants"].dtype)
print((plantings["plants"] / 2).head(3))
print()

print(temp_f.head(4).round(1))`
};
