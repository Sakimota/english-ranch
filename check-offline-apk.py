"""Require every model file and compare its bytes to the staged source.
Never upload an APK that only contains an empty model AAR or incomplete assets.
"""
import hashlib
import sys
import zipfile
from pathlib import Path
from model_assets import ASSET_ROOT, MODEL_DIR, MARKER, MODEL_FILES, check_model_directory


def sha256(stream):
    digest = hashlib.sha256()
    for block in iter(lambda: stream.read(1024 * 1024), b""):
        digest.update(block)
    return digest.digest()


def check(apk, model_dir=MODEL_DIR):
    model_dir = Path(model_dir)
    check_model_directory(model_dir)
    with zipfile.ZipFile(apk) as z:
        names = set(z.namelist())
        required = {f"assets/{ASSET_ROOT}/{name}": size
                    for name, size in MODEL_FILES.items()}
        required[f"assets/{ASSET_ROOT}/uuid"] = len(MARKER)
        required.update({
            "lib/arm64-v8a/libvosk.so": 100000,
            "lib/arm64-v8a/libjnidispatch.so": 10000,
        })
        for name, minimum in required.items():
            if name not in names or z.getinfo(name).file_size < minimum:
                raise ValueError("Offline model or engine missing from final APK: " + name)
        # Check the complete real model byte-for-byte against the staged input.
        for source in sorted(model_dir.rglob("*")):
            if not source.is_file():
                continue
            name = f"assets/{ASSET_ROOT}/{source.relative_to(model_dir).as_posix()}"
            if name not in names:
                raise ValueError("Missing asset in final APK: " + name)
            with source.open("rb") as expected, z.open(name) as actual:
                if sha256(expected) != sha256(actual):
                    raise ValueError("Model data differs from staged source: " + name)
        for abi in ("armeabi-v7a", "x86", "x86_64"):
            if any(n.startswith("lib/" + abi + "/") for n in names):
                for so in ("libvosk.so", "libjnidispatch.so"):
                    if "lib/" + abi + "/" + so not in names:
                        raise ValueError("Incomplete native ABI " + abi)
    print("PASS: official full model contents match staged data, native libraries present:", apk)


if __name__ == "__main__":
    try:
        check(sys.argv[1])
    except (ValueError, OSError, zipfile.BadZipFile) as ex:
        raise SystemExit(str(ex))
