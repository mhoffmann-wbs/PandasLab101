// The Python the module shows and runs. `rank.test.ts` runs it in .venv and pins the
// output the text describes.

export default {
	place: String.raw`import pandas as pd

harvests = pd.read_csv("harvests.csv")
kg = harvests["kg"]
harvests["place"] = kg.rank(method="min", ascending=False)
print(harvests.sort_values(["place", "harvest_id"])[["harvest_id", "kg", "place"]].head(8))
print()
print(harvests["place"].dtype)`
};
