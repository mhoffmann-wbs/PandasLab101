// The expressions the module's step players show. crosscheck.test.ts checks each against pandas.

export default {
	fahrenheit: String.raw`readings["temp_c"] * 1.8 + 32`,
	span: String.raw`crops["temp_max_c"] - crops["temp_min_c"]`
};
