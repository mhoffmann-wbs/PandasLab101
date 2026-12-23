// The expressions the module's step players show. crosscheck.test.ts checks each against pandas.

export default {
	whole: String.raw`readings["temp_c"].diff()`,
	grouped: String.raw`readings.groupby("module_id")["temp_c"].diff()`,
	gap: String.raw`pd.read_csv("readings_week.csv", parse_dates=["taken_at"]).query("module_id == 'KEP'")["taken_at"].diff()`
};
