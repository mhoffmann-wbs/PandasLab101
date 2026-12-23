// The expressions the module's step players show. crosscheck.test.ts checks each against pandas.

export default {
	kg: String.raw`harvests.pivot_table(index="planting_id", columns="grade", values="kg", aggfunc="sum")`,
	filled: String.raw`harvests.pivot_table(index="planting_id", columns="grade", values="kg", aggfunc="sum", fill_value=0)`
};
