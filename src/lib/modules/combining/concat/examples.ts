// The Python the module shows and runs. `concat.test.ts` runs it in .venv and pins the output the
// text describes.

export default {
	late: String.raw`import pandas as pd

readings = pd.read_csv("readings.csv")
late = pd.DataFrame(
    {
        "reading_id": [1001, 1002],
        "module_id": ["ARI", "KEP"],
        "taken_at": ["2041-03-14 07:00:00", "2041-03-14 07:00:00"],
        "temp_c": [27.9, 20.4],
        "humidity_pct": [61.0, 66.5],
        "co2_ppm": [812, 790],
    }
)
print(len(readings), len(late))

both = pd.concat([readings, late], ignore_index=True)
print(len(both))
print(both.tail(3))`,
	keys: String.raw`import pandas as pd

readings = pd.read_csv("readings.csv")
logs = {m: readings[readings["module_id"] == m] for m in ["ARI", "KEP"]}

south = pd.concat(logs, names=["source", "row"])
print(south.index.names)
print(south[["taken_at", "temp_c"]].head(3))
print(south.loc["KEP"].shape)
print(south.loc[("KEP", 12), "temp_c"])
print(south.groupby(level="source")["temp_c"].mean())`
};
