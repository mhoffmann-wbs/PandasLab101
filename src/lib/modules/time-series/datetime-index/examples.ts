// The Python the module shows and runs. `datetime-index.test.ts` runs it in .venv and pins
// the output the text describes.

export default {
	select: String.raw`import pandas as pd

week = pd.read_csv("readings_week.csv", parse_dates=["taken_at"], index_col="taken_at")
kep = week.query("module_id == 'KEP'")
print(week.shape, kep.shape)
print(kep.index.dtype)
print()

day = kep.loc["2041-03-11"]
print(len(day), sorted(set(range(24)) - set(day.index.hour)))
print()

print(kep.loc["2041-03-11 12":"2041-03-11 17"])
print()

one = kep.loc["2041-03-11 12"]
print(type(one).__name__)
print(one)
print()

try:
    kep.loc["2041-03-11 13"]
except KeyError as err:
    print("KeyError", err)`
};
