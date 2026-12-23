// The Python the module shows and runs. `memory.test.ts` runs it in .venv and pins the numbers the
// text states.

export default {
	measure: String.raw`import pandas as pd

readings = pd.read_csv("readings_week.csv")
readings.info(memory_usage="deep")
print()
print(readings.memory_usage())
print()
print(readings.memory_usage(deep=True))`,

	shrink: String.raw`import pandas as pd

readings = pd.read_csv("readings_week.csv")
print("before:", readings.memory_usage(deep=True).sum())

small = readings.copy()
small["module_id"] = small["module_id"].astype("category")
small["taken_at"] = pd.to_datetime(small["taken_at"])
small["temp_c"] = small["temp_c"].astype("float32")
small["humidity_pct"] = small["humidity_pct"].astype("float32")

print("after: ", small.memory_usage(deep=True).sum())
print()
print(small.memory_usage(deep=True))
print()
print(readings["temp_c"].iloc[0], float(small["temp_c"].iloc[0]))`,

	downcast: String.raw`import pandas as pd

readings = pd.read_csv("readings_week.csv")
co2 = readings["co2_ppm"].dropna()
small = pd.to_numeric(co2, downcast="integer")
print(co2.dtype, co2.memory_usage(index=False))
print(small.dtype, small.memory_usage(index=False))`,

	readLess: String.raw`import pandas as pd

full = pd.read_csv("readings_week.csv")
lean = pd.read_csv(
    "readings_week.csv",
    usecols=["module_id", "taken_at", "temp_c"],
    dtype={"module_id": "category"},
    parse_dates=["taken_at"],
)
print(full.memory_usage(deep=True).sum())
print(lean.memory_usage(deep=True).sum())
print(lean.dtypes)`
};
