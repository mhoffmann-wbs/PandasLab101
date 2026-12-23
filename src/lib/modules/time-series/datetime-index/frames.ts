// The expressions the module's step players show. crosscheck.test.ts checks each against pandas.

const kep = String.raw`pd.read_csv("readings_week.csv", parse_dates=["taken_at"], index_col="taken_at").query("module_id == 'KEP'")`;

export default {
	index: String.raw`pd.read_csv("readings_week.csv", parse_dates=["taken_at"], index_col="taken_at")`,
	day: String.raw`${kep}.loc["2041-03-11"]`,
	slice: String.raw`${kep}.loc["2041-03-11 12":"2041-03-11 17"]`,
	hour: String.raw`${kep}.loc["2041-03-11 12"]`
};
