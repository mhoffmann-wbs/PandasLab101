// The expressions the module's step players show. crosscheck.test.ts checks each against pandas.

export default {
	spread: String.raw`harvests.groupby("grade")["kg"].agg(lambda s: s.max() - s.min())`,
	top: String.raw`harvests.groupby("grade").apply(lambda g: g.nlargest(2, "kg"))`
};
