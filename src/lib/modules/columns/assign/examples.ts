// The Python the module shows and runs. `assign.test.ts` runs it in .venv and pins the
// output the text describes.

export default {
	assign: String.raw`import pandas as pd

crops = pd.read_csv("crops.csv")

wide = crops.assign(span_c=crops["temp_max_c"] - crops["temp_min_c"])
print("span_c" in crops.columns)
print(wide[["variety", "span_c"]].head(3))
print()

crops["span_c"] = crops["temp_max_c"] - crops["temp_min_c"]
print("span_c" in crops.columns)
print()

chain = (
    pd.read_csv("crops.csv")
    .assign(span_c=lambda d: d["temp_max_c"] - d["temp_min_c"])
    .assign(wide=lambda d: d["span_c"] > 7)
)
print(chain[["variety", "span_c", "wide"]])`
};
