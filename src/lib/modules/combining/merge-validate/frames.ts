// The expressions the module's step players show. crosscheck.test.ts checks each against pandas.

export default {
	explode: String.raw`plantings[["planting_id", "module_id"]].merge(readings[["module_id", "temp_c"]], on="module_id")`
};
