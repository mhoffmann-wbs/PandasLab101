// The expressions the module's step players show. crosscheck.test.ts checks each against pandas.

export default {
	sum: String.raw`harvests.groupby(["planting_id", "grade"])["kg"].sum()`,
	flat: String.raw`harvests.groupby(["planting_id", "grade"], as_index=False)["kg"].sum()`
};
