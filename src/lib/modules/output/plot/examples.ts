// The Python the module shows and runs. `plot.test.ts` runs it in .venv and pins the facts the
// text points out in the charts.

export default {
	line: String.raw`import pandas as pd

readings_week = pd.read_csv("readings_week.csv", parse_dates=["taken_at"])
temps = readings_week.pivot_table(index="taken_at", columns="module_id", values="temp_c")
print(temps.shape)
print(temps.mean().round(1))

temps.plot(ylabel="temp_c (°C)", title="Hourly temperature, 2041-03-08 to 2041-03-14")`,

	bar: String.raw`import pandas as pd

harvests = pd.read_csv("harvests.csv")
plantings = pd.read_csv("plantings.csv")

kg_per_module = (
    harvests.merge(plantings, on="planting_id")
    .groupby("module_id")["kg"]
    .sum()
    .sort_values(ascending=False)
)
print(kg_per_module)

kg_per_module.plot.bar(ylabel="harvested kg", title="Harvest per module")`,

	hist: String.raw`import pandas as pd

readings_week = pd.read_csv("readings_week.csv")

print(readings_week["temp_c"].describe().round(1))
readings_week["temp_c"].plot.hist(bins=15, xlabel="temp_c (°C)", title="All hourly temperatures")`
};
