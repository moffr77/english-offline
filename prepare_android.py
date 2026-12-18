#!/usr/bin/env python3
"""يبني شجرة android/ من الملفات المسطّحة: res.json + AndroidManifest.xml + MainActivity.java + VERSION."""
import json, os, base64, shutil
ROOT = os.path.dirname(os.path.abspath(__file__))
A = os.path.join(ROOT, 'android')
res = json.load(open(os.path.join(ROOT, 'res.json'), encoding='utf-8'))
ver = open(os.path.join(ROOT, 'VERSION'), encoding='utf-8').read().split()
name, code = ver[0], ver[1]

shutil.rmtree(A, ignore_errors=True)
for d, b64 in res['mipmap'].items():
    p = os.path.join(A, 'res', 'mipmap-' + d)
    os.makedirs(p, exist_ok=True)
    open(os.path.join(p, 'ic_launcher.png'), 'wb').write(base64.b64decode(b64))
p = os.path.join(A, 'res', 'values')
os.makedirs(p, exist_ok=True)
for k, txt in res['values'].items():
    open(os.path.join(p, k + '.xml'), 'w', encoding='utf-8').write(txt)
src = os.path.join(A, 'src', 'com', 'masar', 'app')
os.makedirs(src, exist_ok=True)
shutil.copy(os.path.join(ROOT, 'MainActivity.java'), os.path.join(src, 'MainActivity.java'))
man = open(os.path.join(ROOT, 'AndroidManifest.xml'), encoding='utf-8').read()
man = man.replace('__VERSION_CODE__', code).replace('__VERSION_NAME__', name)
open(os.path.join(A, 'AndroidManifest.xml'), 'w', encoding='utf-8').write(man)
print('prepare_android: %s (versionCode %s)' % (name, code))
