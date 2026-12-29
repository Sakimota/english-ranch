"""Fail CI instead of returning an APK with a missing or empty offline speech model."""
import sys,zipfile
with zipfile.ZipFile(sys.argv[1]) as z:
    names=set(z.namelist())
    must={"assets/model-en-us/am/final.mdl":1000000,
          "assets/model-en-us/conf/mfcc.conf":10,
          "assets/model-en-us/graph/HCLr.fst":1000,
          "assets/model-en-us/graph/Gr.fst":1000,
          "assets/model-en-us/uuid":1,
          "lib/arm64-v8a/libvosk.so":100000,
          "lib/arm64-v8a/libjnidispatch.so":10000}
    for name,minimum in must.items():
        if name not in names or z.getinfo(name).file_size<minimum:
            raise SystemExit("Offline model or engine missing from final APK: "+name)
    for abi in ("armeabi-v7a","x86","x86_64"):
        if any(n.startswith("lib/"+abi+"/") for n in names):
            for so in ("libvosk.so","libjnidispatch.so"):
                if "lib/"+abi+"/"+so not in names:
                    raise SystemExit("Incomplete native ABI "+abi)
    print("PASS embedded model, arm64 + paired installed ABI libraries, final APK:",sys.argv[1])
