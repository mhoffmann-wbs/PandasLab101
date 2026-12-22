// The Python the module shows and runs. `read-csv-options.test.ts` runs it in .venv and pins the
// output the text describes.

export default {
	options: String.raw`import pandas as pd

readings = pd.read_csv(
    "readings.csv",
    usecols=["reading_id", "taken_at", "co2_ppm"],
    parse_dates=["taken_at"],
    dtype={"reading_id": "str", "co2_ppm": "Int64"},
)
print(readings.head(3))
print()
print(readings.dtypes)
print()
print(readings[readings["co2_ppm"].isna()])`
};
