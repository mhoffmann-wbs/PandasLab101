// The Python the module shows and runs. `shift-diff.test.ts` runs it in .venv and pins
// the output the text describes.

export default {
	change: String.raw`import pandas as pd

readings = pd.read_csv("readings.csv")
readings["whole"] = readings["temp_c"].diff()
readings["per_module"] = readings.groupby("module_id")["temp_c"].diff()
print(readings.loc[5:7, ["module_id", "temp_c", "whole", "per_module"]])
print()

print(readings["reading_id"].dtype, readings["reading_id"].shift().dtype)
print(readings["per_module"].isna().sum())`,
	gaps: String.raw`import pandas as pd

week = pd.read_csv("readings_week.csv", parse_dates=["taken_at"])
kep = week[week["module_id"] == "KEP"].copy()
kep["gap"] = kep["taken_at"].diff()
print(kep["gap"].dtype)
print(kep["gap"].value_counts(dropna=False))
print()

print(kep.loc[kep["gap"] > pd.Timedelta("1h"), ["taken_at", "gap"]])`
};
