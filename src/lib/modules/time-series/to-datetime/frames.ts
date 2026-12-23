// The expressions the module's step players show. crosscheck.test.ts checks each against pandas.

export default {
	parse: String.raw`readings.assign(taken_at=pd.to_datetime(readings["taken_at"]))`,
	minute: String.raw`pd.to_datetime(readings["taken_at"]).dt.minute`,
	late: String.raw`pd.to_datetime(readings["taken_at"]) > "2041-03-14 06:20"`
};
