// The expressions the module's step players show. crosscheck.test.ts checks each against pandas.

export default {
	typed: String.raw`earth_manifest.drop_duplicates()`,
	clean: String.raw`earth_manifest.assign(Item=earth_manifest["Item"].str.strip().str.lower()).drop_duplicates()`
};
