// The Python the module shows and runs. `read-csv.test.ts` runs it in .venv and pins the output the
// text describes.

export default {
	first: String.raw`import pandas as pd

readings = pd.read_csv("readings.csv")
print(readings.head())
print()
print(readings.dtypes)
print()
print(readings.shape)`,
	shipments: String.raw`import pandas as pd

shipments = pd.read_csv("shipments.csv")
print(shipments[["item", "quantity", "perishable", "arrived"]])
print()
print(shipments.dtypes)
print()
print(shipments["perishable"].sum())
print(shipments["arrived"].isna().sum())`
};
