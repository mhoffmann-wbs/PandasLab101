// The Python the module shows and runs. `vectorise.test.ts` runs it in .venv and pins the
// output the text describes. The timings differ per machine; only their order is pinned.

export default {
	three: String.raw`import pandas as pd
from time import perf_counter

df = pd.read_csv("readings_week.csv")
print(df.shape, "rows with a gap in temp_c:", df["temp_c"].isna().sum())

# 1. a Python loop: iterrows() builds a Series for every row
start = perf_counter()
values = {}
for label, row in df.iterrows():
    values[label] = row["temp_c"] * 1.8 + 32
loop = pd.Series(values)
t_loop = perf_counter() - start

# 2. apply with axis=1: still one Python call per row
def to_f(row):
    return row["temp_c"] * 1.8 + 32

start = perf_counter()
applied = df.apply(to_f, axis=1)
t_apply = perf_counter() - start

# 3. one expression on the whole column
start = perf_counter()
vector = df["temp_c"] * 1.8 + 32
t_vector = perf_counter() - start

print(loop.equals(vector), applied.equals(vector))
print(f"iterrows   {t_loop * 1000:8.2f} ms")
print(f"apply      {t_apply * 1000:8.2f} ms")
print(f"vectorised {t_vector * 1000:8.2f} ms")
print(f"loop / vectorised: {t_loop / t_vector:.0f}x")`,
	flag: String.raw`import pandas as pd

df = pd.read_csv("readings_week.csv")

too_warm = df["temp_c"] > 24
print(too_warm.sum())
print(df[too_warm].head(3))

total = 0
for row in df.itertuples():
    if row.temp_c > 24:
        total += 1
print(total)`
};
