// The expressions the module's step players show. crosscheck.test.ts checks each against pandas.

export default {
	hot: String.raw`readings[readings["temp_c"] > 22]`
};
