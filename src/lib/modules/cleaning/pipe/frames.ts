// The expressions the module's step players show. crosscheck.test.ts checks each against pandas.

export default {
	chain: String.raw`(
    earth_manifest
    .rename(columns={"Item": "item", "Qty": "qty"})
    .assign(item=lambda d: d["item"].str.strip().str.lower())
    .drop_duplicates(subset=["item", "qty"])
    .assign(kg=lambda d: pd.to_numeric(d["qty"].str.replace(" kg", ""), errors="coerce"))
    .dropna(subset=["kg"])
)`
};
