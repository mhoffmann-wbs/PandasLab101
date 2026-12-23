// The Python the module shows and runs. `pipe.test.ts` runs it in .venv and pins the output the
// text describes.

export default {
	chain: String.raw`import pandas as pd

manifest = pd.read_csv("earth_manifest.csv")
cargo = (
    manifest
    .rename(columns={"Item": "item", "Qty": "qty"})
    .assign(item=lambda d: d["item"].str.strip().str.lower())
    .drop_duplicates(subset=["item", "qty"])
    .assign(kg=lambda d: pd.to_numeric(d["qty"].str.replace(" kg", ""), errors="coerce"))
    .dropna(subset=["kg"])
)
print(cargo[["item", "qty", "kg"]])
print(len(manifest), len(cargo), cargo["kg"].sum())`,
	pipe: String.raw`import pandas as pd

def tidy_items(df):
    return (
        df.rename(columns={"Item": "item", "Qty": "qty"})
        .assign(item=lambda d: d["item"].str.strip().str.lower())
        .drop_duplicates(subset=["item", "qty"])
    )

def in_kg(df, column):
    kg = pd.to_numeric(df[column].str.replace(" kg", ""), errors="coerce")
    return df.assign(kg=kg).dropna(subset=["kg"])

manifest = pd.read_csv("earth_manifest.csv")
cargo = manifest.pipe(tidy_items).pipe(in_kg, "qty")
print(cargo["kg"].sum())
print(cargo.equals(in_kg(tidy_items(manifest), "qty")))`
};
