// The Python the module shows and runs. `rename-drop.test.ts` runs it in .venv and pins the output
// the text describes.

export default {
	tidy: String.raw`import pandas as pd

manifest = pd.read_csv("earth_manifest.csv")
renamed = manifest.rename(columns={"Shipment No": "shipment_no", "Item": "item", "Qty": "qty"})
print(list(renamed.columns))
print(list(manifest.rename(columns={"Colour": "color"}).columns))
print()
manifest.columns = manifest.columns.str.lower().str.replace(" ", "_")
print(list(manifest.columns))
print()
slim = manifest.drop(columns=["notes"])
print(slim.head(3))
print(list(manifest.columns))`
};
