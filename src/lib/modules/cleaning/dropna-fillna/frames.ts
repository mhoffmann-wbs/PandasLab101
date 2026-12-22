// The expressions the module's step players show. crosscheck.test.ts checks each against pandas.

export default {
	drop: String.raw`readings.dropna(subset=["temp_c"])`,
	ffill: String.raw`readings["temp_c"].ffill()`
};
