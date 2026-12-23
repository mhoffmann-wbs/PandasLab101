// The expressions the module's step players show. crosscheck.test.ts checks each against pandas.

export default {
	daily: String.raw`pd.read_csv("readings_week.csv", parse_dates=["taken_at"], index_col="taken_at").query("module_id == 'KEP'").resample("D")["temp_c"].mean()`,
	gap: String.raw`pd.read_csv("readings_week.csv", parse_dates=["taken_at"], index_col="taken_at").query("module_id == 'KEP'").loc["2041-03-11 10":"2041-03-11 18"].resample("h")["temp_c"].mean()`
};
