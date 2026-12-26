# Собирает Гавань для сайта: только графика и маршруты, без автобуса, сцен, VR, рыбалки и радио.
# python3 scripts/gavan-site.py <папка ветки> <папка с main>
import re,subprocess
import sys
B=sys.argv[1]+'/public/'; O=sys.argv[2]+'/public/'
s=open(B+'gavan.html').read()
def R(a,b,n=1):
    global s
    assert s.count(a)==n,(s.count(a),a[:90]); s=s.replace(a,b)
for m in ['radio','bus','intro','line','scenes','fun']: R('<script src="gavan-%s.js"></script>\n'%m,'')
R(' #bRadio { order: -1; }',''); 
s,n=re.subn(r'<svg class="bus".*?</svg>','',s,flags=re.S); assert n==1
s,n=re.subn(r'\n#load \.bus \{[^\n]*','',s); assert n==1
R(', body:not(.more) #bPhoto','')
page=s
s=open(B+'gavan-gfx.js').read()
i=s.index('  // ================= НОЧЬ ПРОЛЕТАЕТ'); j=s.index('  G.sleep = sleep; '); s=s[:i]+s[j:]
R('  G.sleep = sleep; ','  '); R(' sleepStep(dt);',''); R(', ночь пролетает, пока ты спишь.','.')
gfx=s; life=open(B+'gavan-life.js').read(); menu=open(B+'gavan-menu.js').read(); net=open(B+'gavan-online.js').read(); eggs=open(B+'gavan-eggs.js').read()
open(O+'gavan.html','w').write(page); open(O+'gavan-gfx.js','w').write(gfx); open(O+'gavan-life.js','w').write(life); open(O+'gavan-menu.js','w').write(menu); open(O+'gavan-online.js','w').write(net); open(O+'gavan-eggs.js','w').write(eggs)
new=open(B+'lang-gavan.js').read().split('\n'); old=open(O+'lang-gavan.js').read(); al=page+gfx+life+menu+net+eggs; out=[]; drop=[]
for l in new:
    ks=re.findall(r'"((?:[^"\\]|\\.)*)"\s*:\s*"(?:[^"\\]|\\.)*"',l)
    if ks and l.strip() not in old and not any(('"%s"'%k) in old for k in ks) and not any(k in al for k in ks): drop.append(ks[0]); continue
    out.append(l)
open(O+'lang-gavan.js','w').write('\n'.join(out)); print('убрал строк перевода',len(drop)); print(drop[:80])
s=open(O+'gavan.html').read(); open(O+'gavan.html','w').write(s.replace('    window.__gvx = GX; ','    if (TEST) window.__gvx = GX; '))
