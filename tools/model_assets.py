"""One manifest for the official Vosk compact English model and final APK."""
from pathlib import Path

MODEL_NAME = "vosk-model-small-en-us-0.15"
MODEL_URL = f"https://alphacephei.com/vosk/models/{MODEL_NAME}.zip"
ASSET_ROOT = "model-en-us"
MARKER = (MODEL_NAME + "\n").encode("ascii")
# Sizes are conservative lower bounds, not claimed exact upstream file sizes.
# Include all acoustic, decoding and i-vector files from the official ZIP.
MODEL_FILES = {
    "README": 40,
    "am/final.mdl": 10_000_000,
    "conf/mfcc.conf": 50,
    "conf/model.conf": 100,
    "graph/Gr.fst": 10_000_000,
    "graph/HCLr.fst": 10_000_000,
    "graph/disambig_tid.int": 10,
    "graph/phones/word_boundary.int": 100,
    "ivector/final.dubm": 100_000,
    "ivector/final.ie": 1_000_000,
    "ivector/final.mat": 10_000,
    "ivector/global_cmvn.stats": 100,
    "ivector/online_cmvn.conf": 20,
    "ivector/splice.conf": 10,
}
PROJECT_ROOT = Path(__file__).resolve().parent.parent
MODEL_DIR = PROJECT_ROOT / "app/src/main/assets" / ASSET_ROOT
MAX_ARCHIVE_SIZE = 100 * 1024 * 1024
MAX_EXPANDED_SIZE = 150 * 1024 * 1024

def check_model_directory(root):
    root = Path(root)
    for name, minimum in MODEL_FILES.items():
        p = root / name
        if not p.is_file() or p.stat().st_size < minimum:
            raise ValueError("Missing or incomplete model file: " + str(p))
    p = root / "uuid"
    if not p.is_file() or p.read_bytes() != MARKER:
        raise ValueError("Missing or incorrect model version marker: " + str(p))
