// The expressions the module's step players show. crosscheck.test.ts checks each against pandas.

export default {
	deviation: String.raw`readings.assign(module_mean=readings.groupby("module_id")["temp_c"].transform("mean"))`
};
