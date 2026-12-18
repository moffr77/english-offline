import json,os,subprocess,sys,base64,glob
B=__import__('os').path.dirname(__import__('os').path.abspath(__file__))+'/'
PIPER=__import__('os').environ.get('PIPER','/tmp/dl/piper/piper')
MODEL=__import__('os').environ.get('PIPER_MODEL','/tmp/dl/voices/en_US-lessac-medium.onnx')
jobs=[json.loads(l) for l in open(B+'audio_jobs.jsonl')]
os.makedirs(B+'wav',exist_ok=True); os.makedirs(B+'opus',exist_ok=True)
made=0; conv=0
for j in jobs:
    w=B+'wav/'+j['output_file']
    if not os.path.exists(w) or os.path.getsize(w)==0:
        p=subprocess.run([PIPER,'--model',MODEL,'--output_file',w],
            input=j['text'],text=True,capture_output=True,env={**os.environ,'LD_LIBRARY_PATH':__import__('os').path.dirname(PIPER)})
        if not os.path.exists(w): print('FAIL',j['output_file'],p.stderr[-200:],file=sys.stderr); continue
        made+=1
    o=B+'opus/'+j['output_file'].replace('.wav','.ogg')
    if not os.path.exists(o) or os.path.getmtime(o)<os.path.getmtime(w):
        r=subprocess.run(['ffmpeg','-v','error','-y','-i',w,'-c:a','libopus','-b:a','32k','-ar','24000','-ac','1',o])
        if r.returncode: print('CONVFAIL',o,file=sys.stderr); continue
        conv+=1
# rebuild audio.js in job order
keys=[j['output_file'].replace('.wav','') for j in jobs]
extra=[os.path.basename(x)[:-4] for x in sorted(glob.glob(B+'opus/*.ogg'))]
seen=set(keys); keys+= [k for k in extra if k not in seen]
parts=[]
missing=[]
for k in keys:
    p=B+'opus/'+k+'.ogg'
    if not os.path.exists(p): missing.append(k); continue
    parts.append('"%s": "data:audio/ogg;base64,%s"'%(k,base64.b64encode(open(p,'rb').read()).decode()))
out='Object.assign(window.__AUD=window.__AUD||{},{%s});\n'%',\n'.join(parts)
open(B+'audio.js','w').write(out)
print('wav_made',made,'converted',conv,'clips',len(parts),'missing',len(missing),'audio.js',os.path.getsize(B+'audio.js'))
