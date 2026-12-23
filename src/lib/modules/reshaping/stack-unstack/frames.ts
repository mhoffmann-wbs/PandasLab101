// The expressions the module's step players show. crosscheck.test.ts checks each against pandas.

export default {
	unstack: String.raw`harvests.groupby(["planting_id", "grade"])["kg"].sum().unstack()`,
	fill: String.raw`harvests.groupby(["planting_id", "grade"])["kg"].sum().unstack(fill_value=0)`,
	stack: String.raw`harvests.pivot_table(index="planting_id", columns="grade", values="kg", aggfunc="sum").stack()`,
	count: String.raw`harvests.groupby(["planting_id", "grade"]).size().unstack(fill_value=0)`
};
