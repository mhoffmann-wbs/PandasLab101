// The expressions the module's step players show. crosscheck.test.ts checks each against pandas.

export default {
	big: String.raw`harvests.groupby("planting_id").filter(lambda g: g["kg"].sum() > 15)`
};
