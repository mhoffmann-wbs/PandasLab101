// The Python the module shows and runs. `nlargest.test.ts` runs it in .venv and pins the
// output the text describes.

export default {
	top: String.raw`import pandas as pd

harvests = pd.read_csv("harvests.csv")
top = harvests.nlargest(5, "kg")
print(top)
print()
longhand = harvests.sort_values("kg", ascending=False).head(5)
print(top.equals(longhand))
print()
print(harvests.nsmallest(3, "kg")[["harvest_id", "kg"]])`
};
