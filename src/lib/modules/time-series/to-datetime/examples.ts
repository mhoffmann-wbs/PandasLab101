// The Python the module shows and runs. `to-datetime.test.ts` runs it in .venv and pins
// the output the text describes.

export default {
	parse: String.raw`import pandas as pd

readings = pd.read_csv("readings.csv")
print(readings["taken_at"].dtype)

readings["taken_at"] = pd.to_datetime(readings["taken_at"])
print(readings["taken_at"].dtype)
print(readings["taken_at"].dt.minute.head(7))
print(readings["taken_at"].dt.day_name().head(2))

late = readings[readings["taken_at"] > "2041-03-14 06:20"]
print(len(late))`,
	durations: String.raw`import pandas as pd

plantings = pd.read_csv("plantings.csv", parse_dates=["sown"])
print(plantings["sown"].dtype)

plantings["age"] = pd.Timestamp("2041-03-14") - plantings["sown"]
print(plantings["age"].dtype)
print(plantings[["planting_id", "sown", "age"]])`
};
