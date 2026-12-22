// The expressions the module's step players show. crosscheck.test.ts checks each against pandas.

export default {
	plain: String.raw`pd.to_numeric(earth_manifest["Qty"], errors="coerce")`,
	clean: String.raw`pd.to_numeric(earth_manifest["Qty"].str.replace(" kg", ""), errors="coerce")`
};
