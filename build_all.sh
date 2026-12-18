#!/bin/sh
# أمر واحد: من الريبو لـAPK.  SKIP_AUDIO=1 يتخطى توليد الصوت (بيحتاج piper + ffmpeg).
set -e
ROOT=$(cd "$(dirname "$0")" && pwd)
cd "$ROOT"
python3 build_data.py
if [ "$SKIP_AUDIO" = "1" ]; then
  echo "build_all: متخطّي الصوت (SKIP_AUDIO=1)"
  [ -f audio.js ] || echo "/* audio skipped */" > audio.js
else
  python3 gen_audio.py
fi
python3 prepare_android.py
sh build_apk.sh
