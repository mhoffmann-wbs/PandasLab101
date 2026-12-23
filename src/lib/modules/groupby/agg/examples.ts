// The Python the module shows and runs. `agg.test.ts` runs it in .venv and pins the output the
// text describes.

export default {
	report: String.raw`import pandas as pd

readings = pd.read_csv("readings.csv")
by_module = readings.groupby("module_id")
report = by_module.agg(
    mean_temp=("temp_c", "mean"),
    max_temp=("temp_c", "max"),
    readings=("temp_c", "count"),
)
print(report)`,
	spread: String.raw`import pandas as pd

readings = pd.read_csv("readings.csv")
report = readings.groupby("module_id").agg(
    mean_temp=("temp_c", "mean"),
    spread=("temp_c", lambda s: s.max() - s.min()),
)
print(report.round(2))`
};
