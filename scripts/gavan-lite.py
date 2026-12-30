# Готовит короткую Гавань (8 квестов) для приложения Claudix: app/site-gavan/. Запуск: python3 scripts/gavan-lite.py
import os, shutil, subprocess, sys, tempfile
R = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); T = tempfile.mkdtemp(); os.mkdir(T + '/public')
for f in ('index.html', 'lang.js', 'lang-gavan.js'): shutil.copy(R + '/public/' + f, T + '/public/')
subprocess.run([sys.executable, R + '/scripts/gavan-site.py', R, T], check=True, stdout=subprocess.DEVNULL)
O = R + '/app/site-gavan'; shutil.rmtree(O, ignore_errors=True); os.mkdir(O)
for f in ('gavan.html', 'gavan-gfx.js', 'gavan-life.js', 'gavan-menu.js', 'gavan-online.js', 'gavan-eggs.js', 'gavan-tut.js', 'lang-gavan.js'): shutil.copy(T + '/public/' + f, O + '/')
shutil.rmtree(T); print('готово:', sorted(os.listdir(O)))
