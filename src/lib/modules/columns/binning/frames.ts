// The expressions the module's step players show. crosscheck.test.ts checks each against pandas.

export default {
	bands: String.raw`pd.cut(readings["temp_c"], bins=[15, 20, 25, 35], labels=["cool", "ideal", "hot"])`
};
