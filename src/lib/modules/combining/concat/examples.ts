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
print(both.tail(3))`
};
