import json, os, glob, re
ROOT=__import__('os').path.dirname(__import__('os').path.abspath(__file__))
_CB=json.load(open(__import__('os').path.join(ROOT,'content.json'),encoding='utf-8'))
C=None
def L(f): return _CB[f[:-5] if f.endswith('.json') else f]
tracks=[]; jobs=[]
def job(text,key):
    jobs.append({"text":text,"output_file":key+".wav"})

# ---------- ENGLISH ----------
en_units=[]
alpha=L('alphabet.json')
cards=[]
for L_,name,sound,word,wordar in alpha:
    cards.append({"en":L_,"ph":name,"ar":"صوت: "+sound,"ex":word,"exAr":wordar,"au":"a_"+L_,"auEx":"ax_"+L_})
    job(L_ if len(L_)==1 else L_, "a_"+L_)
    job(word,"ax_"+L_)
en_units.append({"id":"e_alpha","section":"الأساسيات","sectionSub":"الحروف والأصوات","title":"الحروف الإنجليزية ٢٦ حرف","sub":"حرف · نطق · كلمة مثال","kind":"alpha","cards":cards})

ph=L('phonics.json')
en_units.append({"id":"e_phonics","section":"الأساسيات","sectionSub":"الحروف والأصوات","title":"أصوات ومجموعات حروف","sub":"١٢ قاعدة نطق","kind":"read",
 "intro":"مجموعات الحروف بتتغير فيها النطق. القواعد دي بتخليك تنطق كلمات جديدة من غير ما تكون شفتها قبل كده.",
 "points":[p[1]+"  —  "+p[2] for p in ph],
 "quiz":[], "cards":[]})

themes=[("الأساسيات والأرقام","words_01.json"),("العائلة والناس","words_02.json"),("البيت والأثاث","words_03.json"),
 ("الأكل والشرب","words_04.json"),("الجسم والصحة","words_05.json"),("الملابس والألوان","words_06.json"),
 ("العمل والمدرسة","words_07.json"),("السفر والمواصلات","words_08.json"),("المدينة والأماكن","words_09.json"),
 ("أفعال وصفات شائعة","words_10.json"),("أدوات وروابط وكلمات استفهام","words_11.json"),("التكنولوجيا والإنترنت","words_12.json"),("المشاعر والشخصية","words_13.json"),("الروتين اليومي","words_14.json"),("الحيوانات والطبيعة","words_15.json"),("المهن والوظائف","words_16.json"),("الطعام والطبخ","words_17.json"),("التعليم والامتحانات","words_18.json"),("الرياضة والهوايات","words_19.json"),("التسوق والفلوس","words_20.json"),("السفر بالطيارة","words_21.json"),("أفعال مركبة شائعة","words_22.json"),("الربط والتعبير عن الرأي","words_23.json"),("المناسبات والحفلات","words_24.json"),("الاجتماعات والشغل المكتبي","words_25.json"),("البيئة والكوكب","words_26.json"),("أفعال وصفات ٢","words_27.json"),("الحركة والاتجاهات","words_29.json"),("كلمات مساعدة يومية","words_30.json"),("أفعال الكلام والتعامل","words_31.json"),("تعبيرات وصفية ٢","words_32.json"),("الرياضيات والأرقام","words_33.json"),("الأشكال والقياسات","words_34.json"),("الأخبار والرأي","words_35.json"),("الدراسة والتفكير","words_36.json"),("الصحة والدكتور","words_37.json"),("الموبايل والتطبيقات","words_38.json"),("الأوراق والحكومة","words_39.json"),("البيت والصيانة","words_40.json")]
for ti,(name,f) in enumerate(themes, start=1):
    cards=[]
    for i,(en,ar,phn,ex,exar) in enumerate(L(f)):
        k="w%d_%d"%(ti,i)
        cards.append({"en":en,"ph":phn,"ar":ar,"ex":ex,"exAr":exar,"au":k,"auEx":"w%dx%d"%(ti,i)})
        job(en,k); job(ex,"w%dx%d"%(ti,i))
    en_units.append({"id":"e_w%d"%ti,"section":"الكلمات","sectionSub":"٥٠٠+ كلمة بالأمثلة","title":name,
      "sub":"%d كلمة"%len(cards),"kind":"words","cards":cards})

groups=[("greetings","التحيات والتعريف"),("restaurant","في المطعم"),("shopping","في السوق"),
 ("directions","السؤال عن الطريق"),("travel","السفر والفندق"),("health","الصحة والطوارئ"),
 ("phone","المكالمات والمواعيد"),("work","في الشغل"),("feelings","المشاعر والمجاملات"),
 ("friends","مع الأصحاب"),("bank","في البنك"),("emergency","الطوارئ"),("class","في الفصل"),("pharmacy","في الصيدلية"),("uni","في الجامعة")]
for gi,(gid,gname) in enumerate(groups, start=1):
    cards=[]
    for i,(en,ar) in enumerate(L('phrases.json')[gid]):
        k="p_%s_%d"%(gid,i)
        cards.append({"en":en,"ph":"","ar":ar,"au":k})
        job(en,k)
    en_units.append({"id":"e_p_%s"%gid,"section":"العبارات اليومية","sectionSub":"مواقف الحياة","title":gname,
      "sub":"%d عبارة"%len(cards),"kind":"phrases","cards":cards})

g1=L('grammar_1.json'); g2=L('grammar_2.json'); g3=L('grammar_3.json'); g4=L('grammar_4.json')
for gi,g in enumerate(g1+g2+g3+g4, start=1):
    cards=[]
    for i,(en,ar) in enumerate(g['examples']):
        k="g_%s_%d"%(g['id'],i)
        cards.append({"en":en,"ph":"","ar":ar,"au":k})
        job(en,k)
    en_units.append({"id":"e_"+g['id'],"section":"القواعد","sectionSub":"٢٤ قاعدة أساسية","title":g['title'],
      "sub":"%d أمثلة · %d سؤال"%(len(g['examples']),len(g['quiz'])),"kind":"grammar","cards":cards,
      "rule":g['rule'],
      "quiz":[{"q":q,"opts":o,"a":a,"why":w} for q,o,a,w in g['quiz']]})

# listening unit built from word examples
lcards=[]
n=0
for ti,(name,f) in enumerate(themes, start=1):
    for i,row in enumerate(L(f)):
        if i%11==0:
            lcards.append({"en":row[3],"ph":"","ar":row[4],"au":"w%dx%d"%(ti,i)})
            n+=1
en_units.append({"id":"e_listen","section":"الاستماع","sectionSub":"اسمع واختار المعنى","title":"استماع: اسمع واختار",
  "sub":"%d جملة مسموعة"%len(lcards),"kind":"listen","cards":lcards})

lcards2=[]
for gi,(gid,gname) in enumerate(groups, start=1):
    for i,(en,ar) in enumerate(L('phrases.json')[gid]):
        lcards2.append({"en":en,"ph":"","ar":ar,"au":"p_%s_%d"%(gid,i)})
en_units.append({"id":"e_listen2","section":"الاستماع","sectionSub":"عبارات مسموعة","title":"استماع: عبارات الحياة",
  "sub":"%d عبارة مسموعة"%len(lcards2),"kind":"listen","cards":lcards2})

rd=L('reading.json')
for r in rd:
    k='rd_'+r['id']
    job(r['text'],k)
    en_units.append({"id":"e_"+r['id'],"section":"القراءة","sectionSub":"نصوص قصيرة بأسئلة فهم","title":r['title'],
      "sub":r['level']+" · "+str(len(r['quiz']))+" أسئلة","kind":"passage","text":r['text'],"ar":r['ar'],"au":k,
      "vocab":r['vocab'],"cards":[],
      "quiz":[{"q":q,"opts":o,"a":a,"why":w} for q,o,a,w in r['quiz']]})

irr=L('irregular.json')
irr_cards=[]
for i,(base,past,ar) in enumerate(irr):
    irr_cards.append({"en":base+"  →  "+past,"ph":"","ar":ar,"ex":"I "+past+" yesterday.","exAr":"","au":"v_%d"%i,"auEx":"vx_%d"%i})
    job(base,"v_%d"%i); job(past,"vx_%d"%i)
en_units.append({"id":"e_irregular","section":"القواعد","sectionSub":"أفعال شاذة","title":"الأفعال الشاذة الأكثر استخدامًا",
  "sub":"%d فعل بالماضي"%len(irr_cards),"kind":"words","cards":irr_cards})

en_units.append({"id":"e_grammar_review","section":"القواعد","sectionSub":"مراجعة","title":"مراجعة القواعد الشاملة",
  "sub":"12 سؤال من كل الدروس","kind":"mixed","cards":[],"quiz":[]})

dlg=L('dialogues.json')
for d in dlg:
    for i,(sp,en,ar) in enumerate(d['lines']):
        job(en,"d_%s_%d"%(d['id'],i))
    en_units.append({"id":"e_"+d['id'],"section":"محادثات","sectionSub":"حوارات مسموعة","title":d['title'],
      "sub":"%d سطر · %d سؤال"%(len(d['lines']),len(d['quiz'])),"kind":"dialogue",
      "intro":d['ar'],"lines":[[sp,en,ar,"d_%s_%d"%(d['id'],i)] for i,(sp,en,ar) in enumerate(d['lines'])],
      "quiz":[{"q":q,"opts":o,"a":a,"why":w} for q,o,a,w in d['quiz']],"cards":[]})

# ---------- CODE ----------
code_units=[]
for g in L('code.json'):
    code_units.append({"id":g['id'],"section":"أساسيات البرمجة","sectionSub":"لغة JavaScript","title":g['title'],
      "sub":"شرح + كود + تمرين","kind":"code","intro":g['intro'],"points":g['points'],"code":g['code'],
      "exercise":g['exercise'],"cards":[]})
gl=L('glossary.json')
cards=[]
for i,(en,ar) in enumerate(gl):
    k="c_%d"%i
    cards.append({"en":en,"ph":"","ar":ar,"au":k})
    job(en,k)
code_units.append({"id":"c_gloss","section":"مصطلحات","sectionSub":"نطق ومعنى","title":"قاموس مصطلحات البرمجة",
  "sub":"%d مصطلح"%len(cards),"kind":"glossary","cards":cards})

# ---------- BAC ----------
bac_units=[]
for g in L('bac.json'):
    bac_units.append({"id":g['id'],"section":"تانية بكالوريا","sectionSub":"مهارات ومراجعة","title":g['title'],
      "sub":"درس + أسئلة","kind":"read","intro":g['intro'],"points":g['points'],
      "quiz":[{"q":q,"opts":o,"a":a,"why":w} for q,o,a,w in g['quiz']],"cards":[]})

tracks=[
 {"id":"english","name":"إنجليزي","emblem":"A","sub":"من الحروف للجملة — أكثر من ٥٠٠ كلمة","desc":"تأسيس كامل: حروف، كلمات بالأمثلة، عبارات، قواعد، واستماع — كله بصوت مدمج.","units":en_units},
 {"id":"code","name":"برمجة","emblem":"{ }","sub":"أساسيات البرمجة بلغة JavaScript","desc":"تتعلم البرمجة بالتطبيق: شرح، كود، وتمرين بتشغّله جوه التطبيق وتشوف النتيجة.","units":code_units},
 {"id":"bac","name":"تانية بكالوريا","emblem":"ب","sub":"مهارات مذاكرة ومراجعة","desc":"خطة مذاكرة، تلخيص، مراجعة متباعدة، حل امتحانات، وخط زمني للتاريخ.","units":bac_units},
]
lib=L('library.json')
def ardigits(v):
    return re.sub(r'[0-9]', lambda m: '٠١٢٣٤٥٦٧٨٩'[int(m.group(0))], v) if isinstance(v,str) else v
for _t in tracks:
    for _k in ('name','sub','desc'):
        if _k in _t: _t[_k]=ardigits(_t[_k])
    for _u in _t['units']:
        for _k in ('title','sub','section','sectionSub'):
            if _k in _u: _u[_k]=ardigits(_u[_k])
data={"brand":"مَسَار","tracks":tracks,"library":lib}
TR=str.maketrans('٠١٢٣٤٥٦٧٨٩','0123456789')
payload=json.dumps(data,ensure_ascii=False,separators=(',',':'))
with open(__import__('os').path.join(ROOT,'data.js'),'w') as f:
    f.write("window.DATA=")
    f.write(payload)
    f.write(";\n")
with open(__import__('os').path.join(ROOT,'audio_jobs.jsonl'),'w') as f:
    for j in jobs: f.write(json.dumps(j,ensure_ascii=False)+"\n")
print("units",sum(len(t['units']) for t in tracks),"cards",sum(len(u.get('cards') or []) for t in tracks for u in t['units']),"jobs",len(jobs))
print("data.js",os.path.getsize(__import__('os').path.join(ROOT,'data.js')))
