// The expressions the module's step players show. crosscheck.test.ts checks each against pandas.

export default {
	south: String.raw`pd.concat([readings[readings["module_id"] == "ARI"], readings[readings["module_id"] == "KEP"]])`
};
