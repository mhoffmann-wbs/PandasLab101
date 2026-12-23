// The Python the module shows and runs. `coerce.test.ts` runs it in .venv and pins the output the
// text describes.

export default {
	numbers: String.raw`import pandas as pd

manifest = pd.read_csv("earth_manifest.csv")
try:
    pd.to_numeric(manifest["Qty"])
except ValueError as e:
    print("ValueError:", e)
print()
plain = pd.to_numeric(manifest["Qty"], errors="coerce")
print(plain.isna().sum(), "of", len(plain), "are NaN")
print()
qty = pd.to_numeric(manifest["Qty"].str.replace(" kg", ""), errors="coerce")
print(qty)
print()
print(manifest.loc[qty.isna(), "Qty"])`,
	dates: String.raw`import pandas as pd

manifest = pd.read_csv("earth_manifest.csv")
try:
    pd.to_datetime(manifest["Shipped"])
except ValueError:
    print("ValueError")
print()
print(pd.to_datetime(manifest["Shipped"], errors="coerce"))
print()
print(pd.to_datetime(manifest["Shipped"], format="mixed"))`,
	units: String.raw`import pandas as pd

manifest = pd.read_csv("earth_manifest.csv")
parts = manifest["Qty"].str.extract(r"([\d.]+)\s*([a-zA-Z]+)")
parts.columns = ["number", "unit"]
parts["number"] = pd.to_numeric(parts["number"])
parts["kg"] = parts["number"] / parts["unit"].map({"kg": 1, "g": 1000})
print(parts.assign(Qty=manifest["Qty"])[["Qty", "number", "unit", "kg"]])
print(parts["kg"].isna().sum(), round(parts["kg"].sum(), 2))`
};
