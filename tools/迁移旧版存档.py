#!/usr/bin/env python3
"""One-time, on-device WebView storage migration for debuggable internal APKs.
Use Chrome DevTools JSON export instead when possible. No uninstall is performed.
"""
import argparse, pathlib, subprocess, tarfile, io, sys, datetime
PKG='com.englishranch.daily'
STORAGE='app_webview/Default/Local Storage'
def adb(*args, data=None):
    proc=subprocess.run(['adb',*args],input=data,stdout=subprocess.PIPE,stderr=subprocess.PIPE)
    if proc.returncode:
        raise RuntimeError(proc.stderr.decode(errors='replace') or proc.stdout.decode(errors='replace') or 'ADB failed')
    return proc.stdout
def shell(cmd):
    return adb('shell',cmd)
def runas(cmd):
    return shell(f"run-as {PKG} sh -c '{cmd}'")
def check(raw):
    with tarfile.open(fileobj=io.BytesIO(raw),mode='r:') as arc:
        members=arc.getmembers()
        if not members or any(m.name.startswith('/') or '..' in pathlib.PurePosixPath(m.name).parts or not (m.isdir() or m.isfile()) for m in members):
            raise ValueError('无效的存档包')
        if any(not(m.name=='Local Storage' or m.name.startswith('Local Storage/')) for m in members):
            raise ValueError('目录结构不匹配')
        payload=[m for m in members if m.isfile() and (m.name.endswith('.ldb') or m.name.endswith('.log')) and m.size>0]
        if not payload: raise ValueError('未找到有效 Local Storage 数据，不要卸载旧版')
        # Chromium localStorage values may be compressed. This is a structural check, not proof of readable game data.
        return sum(m.size for m in payload)
def backup(path):
    if path.exists(): raise ValueError('文件已存在，拒绝覆盖；请选择另一个文件名')
    adb('shell','am','force-stop',PKG)
    raw=adb('exec-out',f"run-as {PKG} sh -c 'cd app_webview/Default && tar -cf - \"Local Storage\"'")
    n=check(raw)
    with path.open('xb') as out:out.write(raw)
    assert path.read_bytes()==raw
    print(f'原始数据已保存至 {path.resolve()}（{n} 字节数据库数据）。请再复制一份。')
    print('注意：只能验证档案结构，不能保证 WebView 数据可成功恢复。优先用原签名覆盖安装或 DevTools 导出 JSON。')
def restore(path):
    raw=path.read_bytes();check(raw)
    print('此操作会替换新安装 APK 的 WebView 本地存储；仅适合相同手机、相同包名及兼容 WebView。')
    if input('确认已保留原始备份且愿意替换新应用的存储？输入 RESTORE：')!='RESTORE':return
    adb('shell','am','force-stop',PKG)
    # Save a safety snapshot of the current Local Storage before relocating it.
    now=datetime.datetime.now().strftime('%Y%m%d-%H%M%S')
    runas('test -d "app_webview/Default"')
    previous=f'Local Storage.before-{now}'
    runas(f'cd app_webview/Default && if [ -d "Local Storage" ]; then mv "Local Storage" "{previous}"; fi')
    try:
        adb('shell','-T',f"run-as {PKG} sh -c 'cd app_webview/Default && tar -xf -'",data=raw)
        runas('test -d "app_webview/Default/Local Storage/leveldb"')
    except Exception:
        runas(f'cd app_webview/Default && if [ -d "Local Storage" ]; then mv "Local Storage" "Local Storage.failed-{now}"; fi; if [ -d "{previous}" ]; then mv "{previous}" "Local Storage"; fi')
        raise
    print('数据库文件已复制。打开新版核对米粒、金币、动物与进度，未核对前请勿删除电脑备份。')
def main():
    ap=argparse.ArgumentParser();ap.add_argument('operation',choices=['backup','restore','check']);ap.add_argument('file',type=pathlib.Path);a=ap.parse_args()
    if a.operation=='check': print('结构检查成功：',check(a.file.read_bytes()),'字节；不代表游戏内容已验证');return
    # adb will refuse if multiple devices connected; avoid operating on an ambiguous target.
    dev=adb('devices').decode().splitlines()[1:];ready=[x for x in dev if x.strip().endswith('\tdevice')]
    if len(ready)!=1: raise RuntimeError('请仅连接一台已授权 USB 调试的 Android 手机')
    print('设备：',ready[0].split()[0]);runas('id')
    (backup if a.operation=='backup' else restore)(a.file)
if __name__=='__main__':
    try:main()
    except Exception as e:print('操作失败：',e,'；不要卸载旧版或删除备份。',file=sys.stderr);sys.exit(1)
