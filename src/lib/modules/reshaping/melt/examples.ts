// The Python the module shows and runs. `melt.test.ts` runs it in .venv and pins the output
// the text describes.

export default {
	week: String.raw`import pandas as pd

rota = pd.read_csv("rota.csv")
print(rota.shape)

long = rota.melt(id_vars=["crew_id", "shift"], var_name="day", value_name="module_id")
print(long.shape)

shifts = long.dropna()
print(shifts.shape)
print(shifts["module_id"].value_counts())`,
	order: String.raw`import pandas as pd

rota = pd.read_csv("rota.csv")
long = rota.melt(id_vars=["crew_id", "shift"], var_name="day", value_name="module_id")
shifts = long.dropna()

kenji = shifts[shifts["crew_id"] == 2]
print(list(kenji.sort_values("day")["day"]))

days = ["mon", "tue", "wed", "thu", "fri", "sat", "sun"]
shifts = shifts.assign(day=pd.Categorical(shifts["day"], categories=days, ordered=True))
print(shifts["day"].dtype)

kenji = shifts[shifts["crew_id"] == 2]
print(list(kenji.sort_values("day")["day"]))
print((shifts["day"] >= "fri").sum())
print(shifts.groupby("crew_id").size())`
};
