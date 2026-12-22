// The expressions the module's step players show. crosscheck.test.ts checks each against pandas.

export default {
	mask: String.raw`readings["temp_c"].mask(readings["temp_c"] > 30)`
};
