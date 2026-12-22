// The expressions the module's step players show. crosscheck.test.ts checks each against pandas.

export default {
	isin: String.raw`readings[readings["module_id"].isin(["KEP", "PLA"])]`,
	between: String.raw`readings[readings["temp_c"].between(21.8, 22.2)]`
};
