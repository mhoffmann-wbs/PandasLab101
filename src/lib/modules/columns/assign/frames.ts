// The expressions the module's step players show. crosscheck.test.ts checks each against pandas.

export default {
	span: String.raw`crops.assign(span_c=crops["temp_max_c"] - crops["temp_min_c"])`,
	chain: String.raw`crops.assign(span_c=lambda d: d["temp_max_c"] - d["temp_min_c"]).assign(wide=lambda d: d["span_c"] > 7)`
};
