// The expressions the module's step players show. crosscheck.test.ts checks each against pandas.

export default {
	contains: String.raw`crew_log[crew_log["entry"].str.contains("ARI")]`,
	slice: String.raw`crew_log["entry"].str[:3]`
};
