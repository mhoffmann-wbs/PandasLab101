// The expressions the module's step players show. crosscheck.test.ts checks each against pandas.

export default {
	hotDry: String.raw`readings.query("temp_c > 25 and humidity_pct < 70")`
};
