// The expressions the module's step players show. crosscheck.test.ts checks each against pandas.

export default {
	tyc: String.raw`readings.query("module_id == 'TYC'")["temp_c"].rolling(3).mean()`,
	median: String.raw`pd.read_csv("readings_week.csv", parse_dates=["taken_at"], index_col="taken_at").query("module_id == 'ARI'")["temp_c"].loc["2041-03-12 00":"2041-03-12 06"].rolling(5, center=True).median()`,
	gap: String.raw`pd.read_csv("readings_week.csv", parse_dates=["taken_at"], index_col="taken_at").query("module_id == 'KEP'").loc["2041-03-11 08":"2041-03-11 20"]["temp_c"].rolling("3h").mean()`
};
