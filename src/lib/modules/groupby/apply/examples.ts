// The Python the module shows and runs. `apply.test.ts` runs it in .venv and pins the output the
// text describes. The timings differ per machine; only their order is pinned.

export default {
	spread: String.raw`import pandas as pd

harvests = pd.read_csv("harvests.csv")
by_grade = harvests.groupby("grade")

# one value per group: the spread between the heaviest and the lightest harvest
print(by_grade["kg"].agg(lambda s: s.max() - s.min()))
print()

# a def works the same way; in a list, the column is named after the function
def spread(s):
    return s.max() - s.min()

print(by_grade["kg"].agg([spread, "sum"]))
print()

# named aggregation, mixed with a function name
print(by_grade["kg"].agg(spread=lambda s: s.max() - s.min(), total="sum"))`,
	top: String.raw`import pandas as pd

harvests = pd.read_csv("harvests.csv")
by_grade = harvests.groupby("grade")

# the two heaviest harvests of each grade
top = by_grade.apply(lambda g: g.nlargest(2, "kg"))
print(top)
print(top.index.tolist())
print()

# group_keys=False: the rows keep their own labels
print(harvests.groupby("grade", group_keys=False).apply(lambda g: g.nlargest(2, "kg")))`,
	shapes: String.raw`import pandas as pd

harvests = pd.read_csv("harvests.csv")
by_grade = harvests.groupby("grade")

# 1. one value: a Series with one row per group
print(by_grade.apply(lambda g: g.loc[g["kg"].idxmax(), "harvested"]))
print()

# 2. a Series with the same labels in every group: its labels become the columns
print(by_grade.apply(lambda g: pd.Series({"n": len(g), "kg": g["kg"].sum()})))
print()

# 3. rows: stacked, the group key in front of each row's label
print(by_grade.apply(lambda g: g[g["kg"] > 10]))`,
	fast: String.raw`from timeit import timeit
import pandas as pd

week = pd.read_csv("readings_week.csv")
by_hour = week.groupby("taken_at")["temp_c"]
print(by_hour.ngroups, "hours")

# how far apart the modules' temperatures are in each hour
slow = by_hour.agg(lambda s: s.max() - s.min())
fast = by_hour.max() - by_hour.min()
print(slow.equals(fast))

t_slow = timeit(lambda: by_hour.agg(lambda s: s.max() - s.min()), number=20) / 20
t_fast = timeit(lambda: by_hour.max() - by_hour.min(), number=20) / 20
print(f"lambda   {t_slow * 1000:6.2f} ms")
print(f"built-in {t_fast * 1000:6.2f} ms")`
};
