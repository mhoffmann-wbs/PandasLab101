// The Python the module shows and runs. `creating.test.ts` runs it in .venv and pins the output the
// text describes.

export default {
	trays: String.raw`import pandas as pd

seeds = pd.Series([40, 25, 60])
print(seeds)

by_crop = pd.Series([40, 25, 60], index=["spinach", "lettuce", "basil"], name="seeds")
print(by_crop)

trays = pd.DataFrame({
    "tray_id": [101, 102, 103],
    "crop": ["spinach", "lettuce", "basil"],
    "seeds": [40, 25, 60],
    "germ_rate": [0.9, 0.85, None],
})
print(trays)
print(trays.dtypes)
print(trays.shape)`,
	rows: String.raw`import pandas as pd

rows = [
    {"tray_id": 101, "crop": "spinach", "seeds": 40},
    {"tray_id": 102, "crop": "lettuce", "seeds": 25, "germ_rate": 0.85},
    {"tray_id": 103, "crop": "basil", "seeds": 60, "germ_rate": 0.9},
]
trays = pd.DataFrame(rows)
print(trays)
print(trays.dtypes)

trays = trays.astype({"tray_id": "str"})
print(trays.dtypes)`
};
