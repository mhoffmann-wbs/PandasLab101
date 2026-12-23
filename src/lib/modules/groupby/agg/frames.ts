// The expressions the module's step players show. crosscheck.test.ts checks each against pandas.

export default {
	report: String.raw`readings.groupby("module_id").agg(mean_temp=("temp_c", "mean"), max_temp=("temp_c", "max"), readings=("temp_c", "count"))`
};
