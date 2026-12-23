// The Python the module shows and runs. `ewm.test.ts` runs it in .venv and pins the output the
// text describes.

export default {
	tyc: String.raw`import pandas as pd

readings = pd.read_csv("readings.csv")
tyc = readings.query("module_id == 'TYC'")["temp_c"]
print(pd.DataFrame({
    "temp_c": tyc,
    "rolling3": tyc.rolling(3, min_periods=1).mean(),
    "ewm3": tyc.ewm(span=3).mean(),
}))`,
	spike: String.raw`import pandas as pd

week = pd.read_csv("readings_week.csv", parse_dates=["taken_at"], index_col="taken_at")
ari = week.query("module_id == 'ARI'")["temp_c"]
smooth = pd.DataFrame({
    "temp_c": ari,
    "rolling5": ari.rolling(5).mean(),
    "ewm5": ari.ewm(span=5).mean(),
})
print(smooth.loc["2041-03-12 01:00":"2041-03-12 09:00"].round(2))`,
	adjust: String.raw`import pandas as pd

readings = pd.read_csv("readings.csv")
tyc = readings.query("module_id == 'TYC'")["temp_c"]
print(pd.DataFrame({
    "temp_c": tyc,
    "adjust": tyc.ewm(alpha=0.5).mean(),
    "recursive": tyc.ewm(alpha=0.5, adjust=False).mean(),
}))`,
	times: String.raw`import pandas as pd

week = pd.read_csv("readings_week.csv", parse_dates=["taken_at"], index_col="taken_at")
kep = week.query("module_id == 'KEP'")["temp_c"].loc["2041-03-11 10:00":"2041-03-11 18:00"]
print(pd.DataFrame({
    "temp_c": kep,
    "by_rows": kep.ewm(halflife=2).mean(),
    "by_time": kep.ewm(halflife="2h", times=kep.index).mean(),
}).round(2))`
};
