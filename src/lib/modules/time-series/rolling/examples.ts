// The Python the module shows and runs. `rolling.test.ts` runs it in .venv and pins
// the output the text describes.

export default {
	window: String.raw`import pandas as pd

readings = pd.read_csv("readings.csv")
tyc = readings.query("module_id == 'TYC'")["temp_c"]
print(pd.DataFrame({
    "temp_c": tyc,
    "rolling3": tyc.rolling(3).mean(),
    "min1": tyc.rolling(3, min_periods=1).mean(),
}))`,
	spike: String.raw`import pandas as pd

week = pd.read_csv("readings_week.csv", parse_dates=["taken_at"], index_col="taken_at")
ari = week.query("module_id == 'ARI'")["temp_c"]
smooth = pd.DataFrame({
    "temp_c": ari,
    "mean5": ari.rolling(5, center=True).mean(),
    "median5": ari.rolling(5, center=True).median(),
})
print(smooth.loc["2041-03-12 01:00":"2041-03-12 05:00"])`,
	gap: String.raw`import pandas as pd

week = pd.read_csv("readings_week.csv", parse_dates=["taken_at"], index_col="taken_at")
kep = week.query("module_id == 'KEP'")["temp_c"].loc["2041-03-11 10:00":"2041-03-11 18:00"]
print(pd.DataFrame({
    "temp_c": kep,
    "rows3": kep.rolling(3).mean(),
    "hours3": kep.rolling("3h").mean(),
    "n_in_3h": kep.rolling("3h").count(),
}))`
};
