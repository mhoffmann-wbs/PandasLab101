// The expressions the module's step players show. crosscheck.test.ts checks each against pandas.

export default {
	one: String.raw`readings["temp_c"]`,
	two: String.raw`readings[["module_id", "temp_c"]]`
};
