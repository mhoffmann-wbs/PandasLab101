// The Python the module shows and runs. `rank.test.ts` runs it in .venv and pins the
// output the text describes.

export default {
	place: String.raw`import pandas as pd

harvests = pd.read_csv("harvests.csv")
kg = harvests["kg"]
harvests["place"] = kg.rank(method="min", ascending=False)
print(harvests.sort_values(["place", "harvest_id"])[["harvest_id", "kg", "place"]].head(8))
print()
print(harvests["place"].dtype)`,
	inPlanting: String.raw`import pandas as pd

harvests = pd.read_csv("harvests.csv")
harvests["place"] = harvests.groupby("planting_id")["kg"].rank(method="first", ascending=False)
print(harvests[harvests["planting_id"] == 3][["harvest_id", "kg", "place"]])
print()
best = harvests[harvests["place"] == 1]
print(best[["harvest_id", "planting_id", "kg"]])`
};
