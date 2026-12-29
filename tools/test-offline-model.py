"""Synthetic packaging regression (does NOT claim to test actual speech)."""
import importlib.util
from pathlib import Path
import tempfile
import zipfile
from model_assets import MODEL_NAME, MODEL_FILES, ASSET_ROOT, check_model_directory


def load(name):
    spec = importlib.util.spec_from_file_location(name, Path(__file__).with_name(name + ".py"))
    module = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(module)
    return module


prepare = load("prepare-offline-model").prepare
check = load("check-offline-apk").check


def fixture(archive, missing=None, unsafe=False):
    with zipfile.ZipFile(archive, "w", zipfile.ZIP_DEFLATED) as z:
        for name, size in MODEL_FILES.items():
            if name != missing:
                z.writestr(MODEL_NAME + "/" + name, b"X" * size)
        if unsafe:
            z.writestr(MODEL_NAME + "/../outside", b"bad")


def must_reject(fn):
    try:
        fn()
    except ValueError as exc:
        print("PASS: rejected", str(exc))
    else:
        raise AssertionError("Incomplete or unsafe model passed")


with tempfile.TemporaryDirectory() as folder:
    p = Path(folder)
    archive, model = p / "model.zip", p / ASSET_ROOT
    fixture(archive)
    prepare(archive, model)
    check_model_directory(model)
    fixture(archive, missing="ivector/final.ie")
    must_reject(lambda: prepare(archive, model))
    check_model_directory(model)  # existing staged files survive failed extraction
    fixture(archive, unsafe=True)
    must_reject(lambda: prepare(archive, model))
    for case in ["valid", "missing", "changed", "missing-native"]:
        apk = p / (case + ".apk")
        with zipfile.ZipFile(apk, "w", zipfile.ZIP_DEFLATED) as z:
            for f in model.rglob("*"):
                if not f.is_file():
                    continue
                name = f.relative_to(model).as_posix()
                if case == "missing" and name == "am/final.mdl":
                    continue
                key = f"assets/{ASSET_ROOT}/{name}"
                if case == "changed" and name == "conf/model.conf":
                    z.writestr(key, b"Y" * f.stat().st_size)
                else:
                    z.write(f, key)
            z.writestr("lib/arm64-v8a/libvosk.so", b"X" * 100000)
            if case != "missing-native":
                z.writestr("lib/arm64-v8a/libjnidispatch.so", b"X" * 10000)
        if case == "valid":
            check(apk, model)
        else:
            must_reject(lambda: check(apk, model))
print("PASS: official model layout, no path traversal, complete APK content comparison")
