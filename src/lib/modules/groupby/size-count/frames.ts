// The expressions the module's step players show. crosscheck.test.ts checks each against pandas.

export default {
	size: String.raw`readings.groupby("module_id").size()`,
	count: String.raw`readings.groupby("module_id").count()`
};
