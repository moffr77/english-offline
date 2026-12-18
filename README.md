# مَسَار — تطبيق تعلّم يعمل بدون إنترنت

تطبيق أندرويد للتعلّم، شغّال بدون أي اتصال بالإنترنت: مفيش صلاحية إنترنت في التطبيق أصلًا، وكل المحتوى والصوت مدمج جوه الملف.

## التحميل
- آخر نسخة APK: [masar-5.13.apk](https://github.com/moffr77/english-offline/releases/download/v5.13/masar-5.13.apk) — حوالي 23.3 ميجا ، versionCode 53.
- المصدر كامل (كل الملفات: app.js و app.css و data.js و audio.js و content والبناء): [masar-source-5.13.zip](https://github.com/moffr77/english-offline/releases/download/v5.13/masar-source-5.13.zip)

## المسارات
- **إنجليزي**: الحروف والأصوات، أكثر من 1500 كلمة بالأمثلة والنطق، 180 عبارة يومية في 15 موقف، 24 درس قواعد، 12 محادثة مسموعة، 30 فعل شاذ، 12 نص قراءة بأسئلة فهم، وتمارين استماع.
- **برمجة**: أساسيات البرمجة بلغة JavaScript — شرح وكود وتمارين بتتنفذ جوه التطبيق نفسه (13 درس).
- **تانية بكالوريا**: مهارات مذاكرة ومراجعة وحل امتحانات، وخط زمني للتاريخ، وكتابة الفقرة وإدارة وقت الامتحان (12 درس).

## الميزات
- واجهة عربي RTL، وضع نهاري وليلي، أزرار كبيرة، وحجم خط بثلاث درجات.
- صوت نطق مدمج (Opus 32kbps) — 3702 مقطع.
- بحث فوري في كل الكلمات والعبارات (عربي وإنجليزي).
- «خطة النهاردة» بتقترح خطوات اليوم على حسب حالتك، و«كلمة النهاردة».
- نجمة لحفظ أي كلمة + صفحة «كلماتي المحفوظة».
- تقدّم محفوظ على الجهاز: دروس مكتملة، نسبة، سلسلة أيام، نقاط.
- «كمّل من حيث وقفت» + اختبار سريع + اختبار تحديد المستوى (١٢ سؤال يقولك مستواك).
- أسئلة كتابة (اكتب الكلمة الإنجليزية) بتصحيح فوري، ومراجعة تلقائية للكلمات اللي بتغلط فيها.
- شهادة إتمام PDF بتتولد جوه التطبيق من غير سيرفر، ونسخة احتياطية للتقدم بكود تقدر تنقله لجهاز تاني.
- صفحة «إزاي تنزّل الكورسات»: خطوات التنزيل بـSeal، ومكان تلزق فيه أي لينك بنفسك (الفيديوهات مش جوه التطبيق).
- بدون أي صلاحيات، وبدون أي مفاتيح أو خدمات مدفوعة.

## البناء من المصدر
محتاج Android build-tools و \`android.jar\` و JDK:
\`\`\`sh
BT=/path/to/build-tools JAR=/path/to/android.jar sh build_apk.sh
\`\`\`
لتعديل المحتوى: عدّل \`content/*.json\` ثم \`python3 build_data.py\` و\`python3 gen_audio.py\` (بيحتاج piper و ffmpeg) قبل البناء.


## بناء من المصدر (المستودع يبني نفسه)
محتاج Python 3 + Android build-tools (aapt2, d8, zipalign, apksigner) + JDK.

```sh
git clone https://github.com/moffr77/english-offline.git
cd english-offline
BT=/path/to/build-tools JAR=/path/to/android.jar JDK=/path/to/jdk/bin KEYSTORE=/path/to/your.jks sh build_all.sh
```

- `content.json` → `build_data.py` → `data.js`
- `content.json` → `gen_audio.py` → `audio.js` (Opus 32kbps، محتاج piper + ffmpeg). من غيرهم: `SKIP_AUDIO=1` يبني بدون صوت.
- `res.json` + `AndroidManifest.xml` + `MainActivity.java` + `VERSION` → `prepare_android.py` → شجرة `android/`
- `build_apk.sh` → `masar-<VERSION>.apk`

**التطابق:** `app.js` و`app.css` و`index.html` بيدخلوا الـAPK زي ما هم من غير أي تعديل، و`data.js` بيتولّد من `content.json` بنفس البايتات (md5: 8d614dea5725d1935c2fe28bc2369c87).


**ملاحظة عن الأرقام:** كل الأرقام المعروضة لاتينية 0-9. التحويل مركزي في `toAr` جوه `app.js` — أي سكان على الملفات لازم يستثني `toAr` بالاسم (فيه نطاق `[٠-٩]` وجدول تحويل)، أو يفحص النص المعروض على الشاشات بس.

**الترقيم:** `VERSION` فيه اسم الإصدار ورقمه، وهو نفسه الـrelease tag ونفسه اسم ملف الـAPK. مثال: `5.13` / `53` → tag `v5.13` → `masar-5.13.apk`.

## الرخصة
MIT — شوف \`LICENSE\`.

