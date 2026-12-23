// The expressions the module's step players show. crosscheck.test.ts checks each against pandas.

export default {
	inner: String.raw`plantings.merge(harvests, on="planting_id")`,
	left: String.raw`plantings.merge(harvests, on="planting_id", how="left", indicator=True)`
};
