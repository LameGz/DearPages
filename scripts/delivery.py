"""Build the offline gallery and verification report from the journal's actual pages."""
from pathlib import Path
from base64 import b64encode
from html import escape
from hashlib import sha256
import json, os, re, shutil, sys, zipfile
import markdown
from playwright.sync_api import sync_playwright

root=Path(__file__).resolve().parent.parent
os.chdir(root)
def read(file): return Path(file).read_text('utf8')
def data(file,mime):return 'data:'+mime+';base64,'+b64encode(Path(file).read_bytes()).decode('ascii')
def save(file,text):Path(file).write_text(text,'utf8')
def page(template):
    s=read('scripts/'+template+'.html')
    mark=re.search(r'<svg class="brand-mark".*?</svg>',read('src/ui.tsx'),re.S).group(0)
    for family in ['Brush','Script','Book']:
        if '@@'+family.lower()+'@@' in s:
            s=s.replace('@@'+family.lower()+'@@',data('assets/fonts/'+family+'.woff2','font/woff2'))
    return s.replace('@@mark@@',mark)
out=Path('output')
out.mkdir(exist_ok=True)
def render_gallery():
    folder=Path('tmp/gallery')
    themes=json.loads(read(folder/'themes.json'))
    cards=[]
    day_by_theme=[1,1,3,2,1,2,4,1,2,4,3,1]
    for i,t in enumerate(themes):
        name=t['name']
        paths=[folder/(t['id']+'-'+str(n)+'.jpg') for n in range(5)]
        t['pages']=[data(path,'image/jpeg') for path in paths]
        url=paths[day_by_theme[i]].absolute().as_uri()
        cards.append(f'<figure><img src="{url}" alt="{name}"><figcaption class="legend"><span class="title"><i>{i+1:02d}</i>{name}</span><span class="tag">{t["tag"]}</span></figcaption></figure>')
    poster=Path('tmp/poster.html')
    save(poster,page('poster').replace('@@cards@@',''.join(cards)))
    save(out/'开始使用.html',page('welcome').replace('@@library@@',json.dumps(themes,ensure_ascii=False,separators=(',',':'))))
    sheet=Path('tmp/sticker-poster.html')
    swatches=json.loads(read(folder/'swatches.json'))
    rows=[]
    for i in range(0,len(swatches),8):
        row=f'<div class="group"><section><span>{i//8+1:02d}</span><h2>'+swatches[i]['group']+'</h2></section>'
        for s in swatches[i:i+8]:
            row+='<figure><img src="'+s['img']+'"><figcaption>'+escape(s['name'])+'</figcaption></figure>'
        rows.append(row+'</div>')
    save(sheet,page('sticker-poster').replace('@@swatches@@',''.join(rows)))
    with sync_playwright() as pw:
        b=pw.chromium.launch(channel=os.environ.get('SHIYE_BROWSER','msedge'),headless=True)
        p=b.new_page(viewport={'width':1510,'height':980})
        p.goto(poster.absolute().as_uri())
        p.evaluate('document.fonts.ready')
        assert p.evaluate('Array.from(document.images).every(im=>im.complete&&im.naturalWidth)')
        p.screenshot(path=str(out/'十二套手帐模板.jpg'),full_page=True,quality=96)
        p.goto(sheet.absolute().as_uri())
        p.evaluate('document.fonts.ready')
        assert p.evaluate('document.images.length===40&&Array.from(document.images).every(im=>im.complete&&im.naturalWidth)')
        p.screenshot(path=str(out/'贴纸簿.jpg'),full_page=True,quality=96)
        b.close()
    print('Built gallery with',len(themes)*5,'proofs')

def reports():
    shutil.copyfile('THIRD_PARTY_NOTICES.txt',out/'第三方许可与摄影出处.txt')
    for file in ['产品规划与开源调研','验收记录']:
        f=Path('docs')/(file+'.md')
        if not f.exists():continue
        md=read(f)
        intro=markdown.markdown(md,extensions=['tables','fenced_code','sane_lists'])
        headings=re.findall(r'<h2>(.*?)</h2>',intro,re.S)
        toc=''
        for i,h in enumerate(headings):
            intro=intro.replace('<h2>'+h+'</h2>',f'<h2 id="s{i}">{h}</h2>',1)
            toc+=f'<a href="#s{i}">{h}</a>'
        if file=='验收记录':
            for i in range(1,10):
                img='实测/android-'+str(i)+'.png'
                intro=intro.replace('src="'+img+'"','src="'+data('docs/'+img,'image/png')+'"')
        intro=intro.replace('<table>','<div class="scroll"><table>').replace('</table>','</table></div>')
        intro=intro.replace('<a href="https://','<a target="_blank" rel="noreferrer" href="https://')
        content=page('report').replace('@@title@@',escape(file)).replace('@@toc@@',toc).replace('@@content@@',intro)
        save(out/(file+'.html'),content)
        print('Wrote',file)

def sources():
    archive=out/'DearPages-0.2.0-source.zip'
    paths=[Path(file) for file in ('README.md','package.json','package-lock.json','tsconfig.json','.gitattributes','.gitignore','THIRD_PARTY_NOTICES.txt')]
    for folder in ('src','assets','android','docs','tests','scripts'):
        paths.extend(p for p in Path(folder).rglob('*') if p.is_file() and '__pycache__' not in p.parts and p.suffix not in ['.log','.pyc','.keystore','.jks','.pfx'])
    with zipfile.ZipFile(archive,'w',zipfile.ZIP_DEFLATED,compresslevel=6) as z:
        for f in sorted(paths):
            z.write(f,'Shiye/'+f.as_posix(),compress_type=zipfile.ZIP_STORED if f.suffix in ['.jpg','.woff2'] else zipfile.ZIP_DEFLATED)
    with zipfile.ZipFile(archive) as z:
        assert z.testzip() is None
        assert all(not re.search(r'/(build|tmp|node_modules|\.venv|output|dist)/|\.keystore$|\.jks$',f) for f in z.namelist())
        print('Source files',len(z.namelist()))
    allowed=['开始使用.html','十二套手帐模板.jpg','拾页-离线版.html','DearPages-0.2.0-android.apk',
             'DearPages-0.2.0-source.zip','产品规划与开源调研.html','第三方许可与摄影出处.txt','验收记录.html',
             '贴纸旅行手帐-可编辑.zip','贴纸簿.jpg','pdf/贴纸旅行手帐-A5.pdf',
             'pdf/镰仓手帐-A5.pdf','pdf/镰仓手帐-A4双拼.pdf','pdf/十二套手帐模板-封面与内页.pdf']
    bundle=out/'拾页-0.2.0-完整包.zip'
    if all((out/entry).is_file() for entry in allowed):
        with zipfile.ZipFile(bundle,'w',zipfile.ZIP_DEFLATED,compresslevel=6) as z:
            for name in allowed:
                compression=zipfile.ZIP_DEFLATED if name.endswith(('.html','.txt')) else zipfile.ZIP_STORED
                z.write(out/name,'DearPages-0.2.0/'+name,compress_type=compression)
        print('Full package',bundle.stat().st_size,'bytes')
    hashes=[]
    for f in sorted(out.rglob('*')):
        if f.is_file() and f.name!='SHA256SUMS.txt':
            hashes.append(sha256(f.read_bytes()).hexdigest()+'  '+f.relative_to(out).as_posix())
    save(out/'SHA256SUMS.txt','\n'.join(hashes)+'\n')

if __name__=='__main__':
    if '--gallery' in sys.argv or len(sys.argv)==1:render_gallery()
    if '--reports' in sys.argv or len(sys.argv)==1:reports()
    if '--source' in sys.argv or len(sys.argv)==1:sources()
