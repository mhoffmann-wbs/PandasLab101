// The expressions the module's step players show. crosscheck.test.ts checks each against pandas.

export default {
	byLabel: String.raw`readings[readings["temp_c"] > 22].loc[5:11]`,
	byPosition: String.raw`readings[readings["temp_c"] > 22].iloc[5:11]`,
	rowsAndColumns: String.raw`readings.loc[3:6, ["module_id", "temp_c"]]`
};
