// The expressions the module's step players show. crosscheck.test.ts checks each against pandas.

export default {
	mean: String.raw`readings.groupby("module_id")["temp_c"].mean()`
};
