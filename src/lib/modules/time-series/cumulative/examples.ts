// The Python the module shows and runs. `cumulative.test.ts` runs it in .venv and pins the output
// the text describes.

export default {
	total: String.raw`import pandas as pd

harvests = pd.read_csv("harvests.csv")
ledger = harvests.assign(total_kg=harvests["kg"].cumsum())
print(ledger[["harvest_id", "harvested", "kg", "total_kg"]].iloc[6:11])
print()
over = ledger["total_kg"] > 100
print(over.idxmax())
print(ledger.loc[over.idxmax(), "harvested"])`,
	record: String.raw`import pandas as pd

week = pd.read_csv("readings_week.csv", parse_dates=["taken_at"], index_col="taken_at")
ari = week.query("module_id == 'ARI'")["temp_c"]
record = ari.cummax()
print(record["2041-03-12 01:00":"2041-03-12 04:00"])
print(ari.idxmax())
print(record.nunique())
print(record.equals(ari.expanding().max()))
print(ari.expanding().mean().iloc[-1].round(2))`
};
