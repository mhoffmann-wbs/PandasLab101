// The Python the module shows and runs. `time-zones.test.ts` runs it in .venv and pins
// the output the text describes.

export default {
	localize: String.raw`import pandas as pd

readings = pd.read_csv("readings_week.csv", parse_dates=["taken_at"])
print(readings["taken_at"].dtype)

utc = readings["taken_at"].dt.tz_localize("UTC")
print(utc.dtype)

chicago = utc.dt.tz_convert("America/Chicago")
berlin = utc.dt.tz_convert("Europe/Berlin")
both = pd.DataFrame({"utc": utc, "chicago": chicago, "berlin": berlin})
print(both.iloc[[0, -1]].to_string())`,

	dst: String.raw`import pandas as pd

readings = pd.read_csv("readings_week.csv", parse_dates=["taken_at"])
utc = readings["taken_at"].dt.tz_localize("UTC")
hours = pd.DataFrame({"utc": utc.drop_duplicates()})
hours["chicago"] = hours["utc"].dt.tz_convert("America/Chicago")
hours["berlin"] = hours["utc"].dt.tz_convert("Europe/Berlin")

around = hours[hours["utc"].between("2041-03-10 05:00", "2041-03-10 10:00")]
print(around.to_string(index=False))
print()

gap = hours["berlin"].dt.tz_localize(None) - hours["chicago"].dt.tz_localize(None)
print(gap.value_counts(sort=False))
print()

print(hours.groupby(hours["chicago"].dt.date).size())`,

	gap: String.raw`import pandas as pd

noon = pd.Series(pd.date_range("2041-03-08 12:00", "2041-04-02 12:00", freq="D", tz="UTC"))
chicago = noon.dt.tz_convert("America/Chicago").dt.tz_localize(None)
berlin = noon.dt.tz_convert("Europe/Berlin").dt.tz_localize(None)

gap = berlin - chicago
changes = gap != gap.shift()
print(pd.DataFrame({"utc_noon": noon.dt.date, "gap": gap})[changes].to_string(index=False))`,

	errors: String.raw`import pandas as pd

readings = pd.read_csv("readings_week.csv", parse_dates=["taken_at"])
naive = readings["taken_at"]
aware = naive.dt.tz_localize("UTC")

try:
    naive.dt.tz_convert("America/Chicago")
except TypeError as err:
    print("tz_convert:", err)

try:
    aware > pd.Timestamp("2041-03-10 12:00")
except TypeError as err:
    print("compare:", err)

print((aware > pd.Timestamp("2041-03-10 12:00", tz="UTC")).sum())`
};
