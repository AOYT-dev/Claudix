# Гавань VR для сайта: одна страница, всё лишнее вшито внутрь. Открывается только по секретному адресу (в worker.js лежит его отпечаток, не сам адрес).
# python3 scripts/gavan-vr/site.py <папка с main>
import re, sys, os
B = os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../public/'); O = sys.argv[1] + '/public/'
s = open(B + 'gavan-vr.html').read()
s, n = re.subn(r'<link rel="(?:manifest|apple-touch-icon|canonical)"[^>]*>\n?', '', s); assert n >= 1
def put(m):
    f = m[1]
    if f in ('lang-gavan.js',) or not os.path.exists(O + f): return '<script>\n' + open(B + f).read().replace('</script', '<\\/script') + '\n</script>'
    return m[0]
s = re.sub(r'<script src="([^"]+)"></script>', put, s)
s = s.replace('<head>', '<head>\n<meta name="robots" content="noindex, nofollow">\n<meta name="referrer" content="no-referrer">', 1); assert 'noindex' in s
open(O + 'gavan-vr.html', 'w').write(s); print(len(s) // 1024, 'КБ', re.findall(r'<script src="([^"]+)"', s))
