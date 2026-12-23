// The Python the module shows and runs. `resample.test.ts` runs it in .venv and pins
// the output the text describes.

export default {
	daily: String.raw`import pandas as pd

readings = pd.read_csv("readings_week.csv", parse_dates=["taken_at"], index_col="taken_at")
kep = readings.query("module_id == 'KEP'")
daily = kep.resample("D")["temp_c"].mean()
print(len(kep), len(daily))
print(daily.round(2))
print()

print(kep.resample("D")["temp_c"].agg(["min", "max", "count"]))
print()

gap = kep.loc["2041-03-11 10":"2041-03-11 18"].resample("h")["temp_c"]
print(pd.DataFrame({"count": gap.count(), "mean": gap.mean(), "sum": gap.sum()}))
print()

print(kep.resample("6h")["temp_c"].mean().head(4))`,

	grouper: String.raw`import pandas as pd

readings = pd.read_csv("readings_week.csv", parse_dates=["taken_at"])
by_day = readings.groupby(["module_id", pd.Grouper(key="taken_at", freq="D")])
daily_max = by_day["temp_c"].max()
print(daily_max.head(8))
print(len(daily_max))
print()

print(daily_max.unstack("module_id"))
print()

hourly = readings.groupby(["module_id", pd.Grouper(key="taken_at", freq="h")])["temp_c"]
print(hourly.count().loc["KEP"].shape[0])`
};
