// The Python the module shows and runs. `to-csv-json.test.ts` runs it in .venv and pins the output
// the text describes.

const totals = String.raw`import pandas as pd

harvests = pd.read_csv("harvests.csv", parse_dates=["harvested"])
harvests["grade"] = harvests["grade"].astype("category")
totals = harvests.groupby("planting_id").agg(
    kg=("kg", "sum"), last_harvest=("harvested", "max"), grade=("grade", "last")
).round({"kg": 1})`;

export default {
	totals,
	csv: String.raw`${totals}
print(totals.dtypes)
print()

totals.to_csv("totals.csv")
print(open("totals.csv").read())

flat = totals.reset_index()
flat.to_csv("flat.csv")
print(open("flat.csv").readlines()[:2])
flat.to_csv("flat.csv", index=False)
print(open("flat.csv").read())`,
	roundtrip: String.raw`${totals}
totals.reset_index().to_csv("flat.csv", index=False)

back = pd.read_csv("flat.csv")
print(back.dtypes)
print()

back = pd.read_csv(
    "flat.csv", parse_dates=["last_harvest"], dtype={"grade": "category"}
)
print(back.dtypes)`,
	json: String.raw`${totals}
flat = totals.reset_index()
print(flat.to_json(orient="records", date_format="iso"))

flat.to_json("totals.json", orient="records", date_format="iso")
back = pd.read_json("totals.json")
print(back.dtypes)`,
	parquet: String.raw`${totals}
totals.to_parquet("totals.parquet")

back = pd.read_parquet("totals.parquet")
print(back.dtypes)
print(back.index.name)`
};
