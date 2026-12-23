// The Python the module shows and runs. `str-methods.test.ts` runs it in .venv and pins the
// output the text describes.

export default {
	contains: String.raw`import pandas as pd

crew_log = pd.read_csv("crew_log.csv")
ari = crew_log[crew_log["entry"].str.contains("ARI")]
print(ari)
print()
entry = crew_log["entry"]
print(pd.DataFrame({"first3": entry.str[:3], "length": entry.str.len()}))
print()

crops = pd.read_csv("crops.csv")
print(crops["variety"].str.lower().head(3))
print(crops["variety"].str.contains("(", regex=False))`,
	extract: String.raw`import pandas as pd

crew_log = pd.read_csv("crew_log.csv")
found = crew_log["entry"].str.extract(r"(\d+\.\d) C", expand=False)
print(found)
print()
temp = pd.to_numeric(found)
print(temp.dtype)
print(crew_log.loc[temp > 30, "author"])`
};
