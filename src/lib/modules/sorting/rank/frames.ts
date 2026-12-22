// The expressions the module's step players show. crosscheck.test.ts checks each against pandas.

export default {
	place: String.raw`harvests.assign(place=harvests["kg"].rank(method="min", ascending=False))`
};
