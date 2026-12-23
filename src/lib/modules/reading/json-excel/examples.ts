// The Python the module shows and runs. `json-excel.test.ts` runs it in .venv and pins the output
// the text describes.

export default {
	readJson: String.raw`import pandas as pd

logger = pd.read_json("kep_logger.json")
print(logger.shape)
print(logger[["logger", "module_id", "exported_at"]].head(3))
print(logger.loc[0, "readings"])`,
	normalize: String.raw`import json
import pandas as pd

with open("kep_logger.json") as f:
    doc = json.load(f)

kep = pd.json_normalize(doc, record_path="readings", meta=["logger", "module_id"])
kep["taken_at"] = pd.to_datetime(kep["taken_at"])
print(kep[["taken_at", "temp_c", "air.co2_ppm", "event"]])
print(kep.dtypes)`,
	excel: String.raw`import pandas as pd

ships = pd.read_excel(
    "supply_sheet.xlsx",
    sheet_name="Shipments",
    skiprows=3,
    engine="calamine",
)
print(ships[["shipment_id", "run", "item", "perishable", "arrived"]])
print(ships.dtypes)`,
	sheets: String.raw`import pandas as pd

book = pd.read_excel("supply_sheet.xlsx", sheet_name=None, engine="calamine")
print(list(book))

ships = pd.read_excel("supply_sheet.xlsx", sheet_name="Shipments", skiprows=3, engine="calamine")
runs = book["Runs"]
both = ships.merge(runs, on="run", suffixes=("", "_run"))
print(both[["shipment_id", "item", "run", "launched", "cargo_kg"]])`
};
