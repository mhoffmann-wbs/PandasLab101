// The Python the module shows and runs. `dropna-fillna.test.ts` runs it in .venv and pins the
// output the text describes.

export default {
	fix: String.raw`import pandas as pd

readings = pd.read_csv("readings.csv")
harvests = pd.read_csv("harvests.csv")
print(readings.shape, readings.dropna().shape, readings.dropna(subset=["temp_c"]).shape)
print()
filled = readings["temp_c"].ffill()
print(pd.DataFrame({"raw": readings["temp_c"], "ffill": filled}).loc[25:27])
print()
print(round(readings["temp_c"].fillna(readings["temp_c"].mean()).loc[26], 1))
print(readings.fillna({"temp_c": 20.0, "humidity_pct": 60.0}).isna().sum())
print()
print(harvests["grade"].fillna(0).dtype)
print(harvests["grade"].fillna("n/a").dtype)`,
	interpolate: String.raw`import pandas as pd

readings_week = pd.read_csv("readings_week.csv")
pla = readings_week[readings_week["module_id"] == "PLA"]
temp = pla["temp_c"]
filled = pd.DataFrame(
    {
        "taken_at": pla["taken_at"],
        "raw": temp,
        "ffill": temp.ffill(),
        "interpolate": temp.interpolate(),
    }
)
print(filled.loc[[284, 289, 294]])
print(temp.isna().sum(), temp.interpolate().isna().sum())`
};
