#!/usr/bin/env python3
"""Английский ведущий радио Виража-9: озвучивает реплики синтезатором RHVoice (голос bdl) в public/radio/en/.
Нужны rhvoice, rhvoice-english и ffmpeg. Тексты лежат в public/lang-viraj.js (CX_VOICE_EN)."""
import json, os, re, subprocess, tempfile
ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "public")
src = open(os.path.join(ROOT, "lang-viraj.js"), encoding="utf-8").read()
V = json.loads(src[src.index("window.CX_VOICE_EN = ") + 21:src.rindex("};") + 1])
SAY = {"Viraj": "Virage", "Estriper": "Ess-triper", "Ghost-X": "Ghost X", "88.8": "eighty eight point eight", "99.9": "ninety nine point nine", "104.2": "one oh four point two", "20%": "twenty percent", "Phonk": "Fonk", "phonk": "fonk"}
out = os.path.join(ROOT, "radio", "en"); os.makedirs(out, exist_ok=True)
for k, t in V.items():
    for a, b in SAY.items(): t = t.replace(a, b)
    with tempfile.NamedTemporaryFile(suffix=".wav") as w:
        subprocess.run(["RHVoice-test", "-p", "bdl", "-r", "104", "-t", "96", "-o", w.name], input=t.encode(), check=True, capture_output=True)
        subprocess.run(["ffmpeg", "-y", "-v", "error", "-i", w.name, "-af", "silenceremove=start_periods=1:start_threshold=-50dB,highpass=f=90,acompressor=threshold=-20dB:ratio=3:makeup=2,loudnorm=I=-15:TP=-1.5", "-ar", "22050", "-ac", "1", "-b:a", "48k", os.path.join(out, k + ".mp3")], check=True)
print(len(V), "реплик")
