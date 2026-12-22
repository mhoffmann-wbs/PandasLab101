// The expressions the module's step players show. crosscheck.test.ts checks each against pandas.

export default {
	fresh: String.raw`harvests.nlargest(3, "kg").reset_index(drop=True)`,
	counts: String.raw`crew["role"].value_counts().sort_index()`
};
