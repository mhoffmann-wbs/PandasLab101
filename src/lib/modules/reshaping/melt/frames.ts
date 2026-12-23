// The expressions the module's step players show. crosscheck.test.ts checks each against pandas.

export default {
	long: String.raw`rota.melt(id_vars=["crew_id", "shift"], var_name="day", value_name="module_id")`,
	shifts: String.raw`rota.melt(id_vars=["crew_id", "shift"], var_name="day", value_name="module_id").dropna()`
};
