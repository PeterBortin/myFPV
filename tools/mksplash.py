# 1145: дані для заставки (mods/splash.data.js) — шахед-136 з гри (SHD у main.js: сітки корпусу й гвинта, текстура без написів)
# + карти нормалей і ORM з ПЛЮСІКа (та сама розгортка, написів у них немає). Запуск: python3 tools/mksplash.py [шлях до sp_res.js ПЛЮСІКа]
# Без аргументу карти беруться з уже наявного mods/splash.data.js (щоб файл можна було перегенерувати після зміни SHD).
import json,re,sys,os
os.chdir(os.path.dirname(os.path.abspath(__file__))+'/..')
src=open('main.js',encoding='utf8').read()
m=re.search(r'^const SHD=(\{.*?\});\s*$',src,re.M);shd=json.loads(m.group(1))
def maps(js):
    n=re.search(r'"n"\s*:\s*"(data:image/[^"]+)"',js);o=re.search(r'"orm"\s*:\s*"(data:image/[^"]+)"',js)
    return n.group(1),o.group(1)
if len(sys.argv)>1:nm,orm=maps(open(sys.argv[1],encoding='utf8').read())
else:nm,orm=maps(open('mods/splash.data.js',encoding='utf8').read())
d={'m':{'body':shd['body'],'prop':shd['prop'],'pc':shd['pc']},'t':{'bc':shd['tex'],'n':nm,'orm':orm}}
out='/* 1145 splash: дані заставки — згенеровано tools/mksplash.py, руками не правити. Шахед — модель і текстура з гри (SHD), нормалі й ORM — з ПЛЮСІКа. */\nwindow.__MFSP='+json.dumps(d,separators=(',',':'))+';\n'
open('mods/splash.data.js','w',encoding='utf8').write(out);print('splash.data.js',len(out))
