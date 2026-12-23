// The Python the module shows and runs. `boolean-masks.test.ts` runs it in .venv and pins the
// output the text describes.

export default {
	hot: String.raw`import pandas as pd

readings = pd.read_csv("readings.csv")
hot = readings["temp_c"] > 22
print(hot.head(8))
print()
print(readings[hot])`,
	text: String.raw`import pandas as pd

readings = pd.read_csv("readings.csv")
kep = readings[readings["module_id"] == "KEP"]
print(kep["co2_ppm"])
print()
print(readings[readings["co2_ppm"].isna()])
print(readings["co2_ppm"].notna().sum())`
};
