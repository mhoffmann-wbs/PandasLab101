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
print(trays.shape)`
};
