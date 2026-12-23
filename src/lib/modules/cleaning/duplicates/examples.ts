// The Python the module shows and runs. `duplicates.test.ts` runs it in .venv and pins the output
// the text describes.

export default {
	dupes: String.raw`import pandas as pd

manifest = pd.read_csv("earth_manifest.csv")
harvests = pd.read_csv("harvests.csv")
print(manifest.duplicated().sum())
clean = manifest.assign(Item=manifest["Item"].str.strip().str.lower())
print(clean.duplicated())
print()
print(clean.drop_duplicates())
print()
first = harvests.drop_duplicates(subset="planting_id")
print(len(harvests), "->", len(first))
print(first["harvest_id"])`,
	biggest: String.raw`import pandas as pd

harvests = pd.read_csv("harvests.csv")
twins = harvests[harvests.duplicated("planting_id", keep=False)]
print(len(twins), "of", len(harvests), "harvests share a planting")
print()
biggest = harvests.sort_values(["kg", "harvest_id"]).drop_duplicates("planting_id", keep="last")
print(biggest.sort_values("planting_id")[["planting_id", "harvest_id", "kg"]])`
};
