// The Python the module shows and runs. `merge-asof.test.ts` runs it in .venv and pins
// the output the text describes.

export default {
	asof: String.raw`import pandas as pd

harvests = pd.read_csv("harvests.csv", parse_dates=["harvested"])
plantings = pd.read_csv("plantings.csv")
readings = pd.read_csv("readings_week.csv", parse_dates=["taken_at"])

left = harvests.merge(plantings[["planting_id", "module_id"]], on="planting_id")
left = left.sort_values(["harvested", "harvest_id"])
right = readings.sort_values("taken_at")[["taken_at", "module_id", "temp_c"]]

matched = pd.merge_asof(
    left, right, left_on="harvested", right_on="taken_at", by="module_id"
)
print(matched[["harvest_id", "module_id", "harvested", "taken_at", "temp_c"]].to_string(index=False))
print(len(left), len(matched), matched["temp_c"].isna().sum())`,

	unsorted: String.raw`import pandas as pd

harvests = pd.read_csv("harvests.csv", parse_dates=["harvested"])
plantings = pd.read_csv("plantings.csv")
readings = pd.read_csv("readings_week.csv", parse_dates=["taken_at"])
left = harvests.merge(plantings[["planting_id", "module_id"]], on="planting_id")
right = readings[["taken_at", "module_id", "temp_c"]]

try:
    pd.merge_asof(
        left.sort_values("kg"), right, left_on="harvested", right_on="taken_at", by="module_id"
    )
except ValueError as err:
    print("left:", err)

try:
    pd.merge_asof(
        left, right.sort_values("module_id", kind="stable"),
        left_on="harvested", right_on="taken_at", by="module_id",
    )
except ValueError as err:
    print("right:", err)`,

	options: String.raw`import pandas as pd

harvests = pd.read_csv("harvests.csv", parse_dates=["harvested"])
plantings = pd.read_csv("plantings.csv")
readings = pd.read_csv("readings_week.csv", parse_dates=["taken_at"])
left = harvests.merge(plantings[["planting_id", "module_id"]], on="planting_id")
left = left.sort_values(["harvested", "harvest_id"])
right = readings.sort_values("taken_at")[["taken_at", "module_id", "temp_c"]]
keys = dict(left_on="harvested", right_on="taken_at", by="module_id")

strict = pd.merge_asof(left, right, allow_exact_matches=False, **keys)
soon = pd.merge_asof(left, right, direction="forward", tolerance=pd.Timedelta("2h"), **keys)

out = left[["harvest_id", "harvested"]].copy()
out["before"] = strict["taken_at"]
out["next_2h"] = soon["taken_at"]
print(out.iloc[[0, 4, 5, 6, 9]].to_string(index=False))`
};
