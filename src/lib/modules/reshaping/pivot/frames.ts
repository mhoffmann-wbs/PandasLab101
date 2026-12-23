// The expressions the module's step players show. crosscheck.test.ts checks each against pandas.

export default {
	wide: String.raw`readings.pivot(index="taken_at", columns="module_id", values="temp_c")`,
	roundtrip: String.raw`rota.melt(id_vars=["crew_id", "shift"], var_name="day", value_name="module_id").dropna().pivot(index="crew_id", columns="day", values="module_id")`
};
