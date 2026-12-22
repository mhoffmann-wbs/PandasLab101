// The expressions the module's step players show. crosscheck.test.ts checks each against pandas.

export default {
	count: String.raw`readings.isna().sum()`
};
