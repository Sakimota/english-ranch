"""Download and stage the official English model at the actual APK asset path.

CI downloads it before Gradle runs. For manual builds or testing, pass
--archive PATH to use an existing copy of the official ZIP.
"""
import argparse
import hashlib
import os
from pathlib import Path, PurePosixPath
import shutil
import stat
import subprocess
import tempfile
import zipfile

from model_assets import (
    MODEL_NAME, MODEL_URL, MODEL_DIR, MODEL_FILES, MARKER,
    MAX_ARCHIVE_SIZE, MAX_EXPANDED_SIZE, check_model_directory
)


def prepare(archive, dest):
    archive, dest = Path(archive), Path(dest)
    if archive.stat().st_size > MAX_ARCHIVE_SIZE:
        raise ValueError("Model ZIP exceeds size limit")
    dest.parent.mkdir(parents=True, exist_ok=True)
    # Use a sibling temporary directory; preserve a previous valid model on error.
    with tempfile.TemporaryDirectory(prefix=".model-en-us-", dir=dest.parent) as stage:
        target = Path(stage) / "model"
        target.mkdir()
        with zipfile.ZipFile(archive) as z:
            entries = {}
            expanded = 0
            for entry in z.infolist():
                p = PurePosixPath(entry.filename)
                # Only copy the contents of the official model root. Reject unsafe paths.
                if (p.is_absolute() or "\\" in entry.filename or
                        any(s == ".." for s in p.parts) or
                        not p.parts or p.parts[0] != MODEL_NAME):
                    raise ValueError("Unexpected model archive path: " + entry.filename)
                if entry.is_dir():
                    continue
                if len(p.parts) < 2 or stat.S_ISLNK(entry.external_attr >> 16):
                    raise ValueError("Unexpected archive entry: " + entry.filename)
                relative = "/".join(p.parts[1:])
                if relative in entries:
                    raise ValueError("Duplicate archive entry: " + relative)
                entries[relative] = entry
                expanded += entry.file_size
                if expanded > MAX_EXPANDED_SIZE:
                    raise ValueError("Expanded model exceeds size limit")
            for name, minimum in MODEL_FILES.items():
                if name not in entries or entries[name].file_size < minimum:
                    raise ValueError("Official model ZIP is missing or incomplete: " + name)
            for name, entry in entries.items():
                path = target / name
                path.parent.mkdir(parents=True, exist_ok=True)
                # Reading the full entry checks its ZIP CRC.
                with z.open(entry) as src, path.open("wb") as dst:
                    shutil.copyfileobj(src, dst, length=1024 * 1024)
        (target / "uuid").write_bytes(MARKER)
        check_model_directory(target)
        if dest.exists():
            shutil.rmtree(dest)
        os.replace(target, dest)
    check_model_directory(dest)
    digest = hashlib.sha256()
    with archive.open("rb") as f:
        for block in iter(lambda: f.read(1024 * 1024), b""):
            digest.update(block)
    print("Model ZIP SHA-256:", digest.hexdigest(), flush=True)
    print("PASS: staged", MODEL_NAME, "at", dest, flush=True)
    print("Model asset bytes:", sum(p.stat().st_size for p in dest.rglob("*") if p.is_file()))


def download(archive):
    print("Downloading official model:", MODEL_URL, flush=True)
    subprocess.run([
        "curl", "--fail", "--location", "--silent", "--show-error",
        "--retry", "4", "--retry-all-errors", "--connect-timeout", "20",
        "--max-time", "240", "--max-filesize", str(MAX_ARCHIVE_SIZE),
        "--proto", "=https", "--proto-redir", "=https",
        "-o", str(archive), MODEL_URL
    ], check=True)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--archive", type=Path, help="local official model ZIP")
    args = parser.parse_args()
    if args.archive:
        prepare(args.archive, MODEL_DIR)
    else:
        with tempfile.TemporaryDirectory(prefix="ranch-vosk-") as work:
            archive = Path(work) / (MODEL_NAME + ".zip")
            download(archive)
            prepare(archive, MODEL_DIR)


if __name__ == "__main__":
    main()
