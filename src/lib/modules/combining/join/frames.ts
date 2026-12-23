// The expressions the module's step players show. crosscheck.test.ts checks each against pandas.

export default {
	lookup: String.raw`plantings.join(modules.set_index("module_id"), on="module_id")`
};
