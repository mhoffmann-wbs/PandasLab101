// The expressions the module's step players show. crosscheck.test.ts checks each against pandas.

export default {
	byGrade: String.raw`harvests.sort_values(["grade", "kg"], ascending=[True, False])`
};
