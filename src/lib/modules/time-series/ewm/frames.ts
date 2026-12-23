// The expressions the module's step players show. crosscheck.test.ts checks each against pandas.

export default {
	tyc: String.raw`readings.query("module_id == 'TYC'")["temp_c"].ewm(span=3).mean()`,
	spike: String.raw`pd.read_csv("readings_week.csv", parse_dates=["taken_at"], index_col="taken_at").query("module_id == 'ARI'")["temp_c"].loc["2041-03-12 00":"2041-03-12 09"].ewm(span=5).mean()`
};
