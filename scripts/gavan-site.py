# Собирает Гавань для сайта: 8 квестов, только графика и маршруты, без автобуса, сцен, VR, рыбалки и радио.
# python3 scripts/gavan-site.py <папка ветки> <папка с main>
import re,subprocess
import sys
B=sys.argv[1]+'/public/'; O=sys.argv[2]+'/public/'
s=open(B+'gavan.html').read()
def R(a,b,n=1):
    global s
    assert s.count(a)==n,(s.count(a),a[:90]); s=s.replace(a,b)
for m in ['radio','bus','intro','line','scenes','fun','chase','nova','phone']: R('<script src="gavan-%s.js"></script>\n'%m,'')
R(' #bRadio { order: -1; }',''); 
s,n=re.subn(r'<svg class="bus".*?</svg>','',s,flags=re.S); assert n==1
s,n=re.subn(r'\n#load \.bus \{[^\n]*','',s); assert n==1
R(', body:not(.more) #bPhoto','')
# --- на сайте акты 1 и 2 (квесты 1–8), дальше история продолжается в приложении ---
CUT='--full' not in sys.argv   # --full: оставить все 12 квестов
if CUT:
    i=s.index('      { n: "Собрать команду"'); j=s.index('\n    ];\n    function signFree()'); s=s[:i].rstrip().rstrip(',')+s[j:]
    R('// ---------- 12 квестов ----------','// ---------- 8 квестов: продолжение в приложении ----------')
    R('["vint", "Вот поэтому я с тобой и дружу. Ты чокнутый."]]);','["vint", "Вот поэтому я с тобой и дружу. Ты чокнутый."]]); yield credits("part");')
    R('TR(end === "king" ? "Концовка: Хозяин"','TR(end === "part" ? "Продолжение следует" : end === "king" ? "Концовка: Хозяин"')
    R('[end === "king" ? "Город твой.','[end === "part" ? "Винт спасён, но Барон всё ещё на Холме. Чем закончится война, узнаешь в приложении «Ржавая Гавань»." : end === "king" ? "Город твой.')
    R('done ? TR("Сюжет пройден")','done ? TR("Первая часть пройдена")')
    R('"Можно пройти заново и выбрать другую концовку. Сюжет начнётся с нуля: деньги, оружие, тачки и квартиры обнулятся."','"Война с Бароном продолжается в приложении «Ржавая Гавань». Можно пройти заново, но сюжет начнётся с нуля: деньги, оружие, тачки и квартиры обнулятся."')
    R('Сюжет на 12 квестов.','Сюжет на 8 квестов.')
page=s
s=open(B+'gavan-gfx.js').read()
i=s.index('  // ================= НОЧЬ ПРОЛЕТАЕТ'); j=s.index('  G.sleep = sleep; '); s=s[:i]+s[j:]
R('  G.sleep = sleep; ','  '); R(' sleepStep(dt);',''); R(', ночь пролетает, пока ты спишь.','.')
gfx=s; life=open(B+'gavan-life.js').read(); menu=open(B+'gavan-menu.js').read(); net=open(B+'gavan-online.js').read(); eggs=open(B+'gavan-eggs.js').read(); tut=open(B+'gavan-tut.js').read()
open(O+'gavan.html','w').write(page); open(O+'gavan-gfx.js','w').write(gfx); open(O+'gavan-life.js','w').write(life); open(O+'gavan-menu.js','w').write(menu); open(O+'gavan-online.js','w').write(net); open(O+'gavan-eggs.js','w').write(eggs); open(O+'gavan-tut.js','w').write(tut)
L8="""
"Продолжение следует": "To be continued",
"Винт спасён, но Барон всё ещё на Холме. Чем закончится война, узнаешь в приложении «Ржавая Гавань».": "Bolt is safe, but Baron is still up on the Hill. Find out how the war ends in the Rusty Harbor app.",
"Первая часть пройдена": "Part one complete",
"Война с Бароном продолжается в приложении «Ржавая Гавань». Можно пройти заново, но сюжет начнётся с нуля: деньги, оружие, тачки и квартиры обнулятся.": "The war with Baron continues in the Rusty Harbor app. You can replay, but the story starts from zero: money, weapons, cars and apartments will be reset.",
"Сюжет на 8 квестов."""
ln=open(B+'lang-gavan.js').read(); a='\n"Сюжет на 12 квестов.'; assert ln.count(a)==1 and ln.count('A story of 12 quests')==1
new=(ln.replace(a,L8).replace('A story of 12 quests','A story of 8 quests') if CUT else ln).split('\n'); old=open(O+'lang-gavan.js').read(); al=page+gfx+life+menu+net+eggs+tut; out=[]; drop=[]
for l in new:
    ks=re.findall(r'"((?:[^"\\]|\\.)*)"\s*:\s*"(?:[^"\\]|\\.)*"',l)
    if ks and l.strip() not in old and not any(('"%s"'%k) in old for k in ks) and not any(k in al for k in ks): drop.append(ks[0]); continue
    out.append(l)
open(O+'lang-gavan.js','w').write('\n'.join(out)); print('убрал строк перевода',len(drop)); print(drop[:80])
s=open(O+'gavan.html').read(); open(O+'gavan.html','w').write(s.replace('    window.__gvx = GX; ','    if (TEST) window.__gvx = GX; '))

# --- тексты про Гавань на главной и в переводах сайта ---
def F(f,L):
    t=open(O+f).read()
    for a,b in L:
        assert t.count(a)+t.count(b)>=1,(f,a[:60]); t=t.replace(a,b)
    open(O+f,'w').write(t)
if CUT:
    C=[('Пройди сюжет из 12 заданий с двумя концовками или','Пройди сюжет из 8 заданий или'),('сюжет из 12 заданий с двумя концовками','сюжет из 8 заданий')]
    F('index.html',C); F('lang.js',C+[('Play a 12-quest story with two endings','Play an 8-quest story'),('a 12-quest story with two endings','an 8-quest story')] )
