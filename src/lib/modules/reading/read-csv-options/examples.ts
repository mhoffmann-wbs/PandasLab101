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
print(readings[readings["co2_ppm"].isna()])`,
	peek: String.raw`import pandas as pd

first = pd.read_csv("readings.csv", nrows=10)
print(first.shape)
print(first["co2_ppm"].dtype)
print()
later = pd.read_csv("readings.csv", skiprows=range(1, 11), nrows=3)
print(later)
print()
trap = pd.read_csv("readings.csv", skiprows=10, nrows=3)
print(trap.columns.tolist())`
};
