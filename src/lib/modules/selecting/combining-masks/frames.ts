// The expressions the module's step players show. crosscheck.test.ts checks each against pandas.

export default {
	both: String.raw`readings[(readings["temp_c"] > 22) & (readings["humidity_pct"] < 70)]`
};
