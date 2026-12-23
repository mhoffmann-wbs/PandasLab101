# Loaded by the .venv interpreter the tests start (python/testing.ts puts this folder on PYTHONPATH),
# so pandas behaves as it does in the browser. The Pyodide worker imports pandas before pyarrow is
# loaded (it loads pyarrow only for parquet code), so pandas 3 stores text in Python objects there.
# Here pandas is imported with pyarrow hidden in the same way; afterwards pyarrow is importable again,
# so to_parquet / read_parquet work, as in the browser.
import sys


class _HidePyarrow:
    def find_spec(self, name, path=None, target=None):
        if name == "pyarrow" or name.startswith("pyarrow."):
            raise ModuleNotFoundError(f"No module named {name!r}")
        return None


_hide = _HidePyarrow()
sys.meta_path.insert(0, _hide)
try:
    import pandas  # noqa: F401
except ImportError:
    pass
finally:
    sys.meta_path.remove(_hide)
