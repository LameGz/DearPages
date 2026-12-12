"""Verify the files a user receives, independent of the working build tree."""
import sys, os, zipfile, hashlib
from urllib.parse import unquote
from pathlib import Path
from pypdf import PdfReader
from playwright.sync_api import sync_playwright
root=Path(__file__).resolve().parent.parent
os.chdir(root)
out=Path("output")
tmp=Path("tmp/ui")
tmp.mkdir(exist_ok=True,parents=True)
fixtures=[
 ('十二套手帐模板-封面与内页',24,148,210,874,24),
 ('贴纸旅行手帐-A5',5,148,210,1748,5),
 ('镰仓手帐-A5',5,148,210,1748,5),
 ('镰仓手帐-A4双拼',3,297,210,1636,5)
]
def check_pdf():
 for name,length,w,h,artwidth,images in fixtures:
    d=PdfReader(out/'pdf'/(name+'.pdf'))
    assert len(d.pages)==length
    count=0
    for i,p in enumerate(d.pages):
        assert abs(float(p.mediabox.width)*25.4/72-w)<.02
        assert abs(float(p.mediabox.height)*25.4/72-h)<.02
        x=[v.get_object() for v in p['/Resources']['/XObject'].values()]
        widths=[obj['/Width'] for obj in x]
        assert all(val==artwidth for val in widths),(name,widths)
        assert all(abs(obj['/Height']/obj['/Width']-210/148)<.001 for obj in x)
        assert len(x)==(2 if w==297 and i<2 else 1)
        if w==297:assert p.get_contents().get_data().count(b' l\n')==2
        count+=len(widths)
    assert count==images
    print('PASS PDF',name,length,'pages',count,'images',artwidth,'px')
def check_files():
 f=out/'DearPages-0.2.0-android.apk'
 with zipfile.ZipFile(f) as z:
    assert z.testzip() is None
    assert not any('\\' in name for name in z.namelist())
    for src in ['app.js','app.css','index.html']:
        assert z.read('assets/'+src)==Path('dist',src).read_bytes()
    for folder in ('fonts','photos'):
        for p in (Path('assets')/folder).glob('*'):
            if p.suffix in ('.jpg','.woff2'):assert z.read('assets/'+p.as_posix())==p.read_bytes()
    assert b'android.permission.INTERNET' not in z.read('AndroidManifest.xml')
 assert 'android.permission.INTERNET' not in Path('android/AndroidManifest.xml').read_text('utf8')
 print('PASS APK bundles this exact build',f.stat().st_size,'bytes')
 if '--draft' in sys.argv:return
 for line in (out/'SHA256SUMS.txt').read_text('utf-8').splitlines():
    digest,name=line.split('  ',1)
    assert hashlib.sha256((out/name).read_bytes()).hexdigest()==digest
 with zipfile.ZipFile(out/'DearPages-0.2.0-source.zip') as z:
    assert z.testzip() is None
    files=z.namelist()
    for p in files:
        local=Path(p.removeprefix('Shiye/'))
        assert z.read(p)==local.read_bytes(),str(local)
    assert all(p.startswith('Shiye/') for p in files)
    print('PASS source',len(files),'files')
 with zipfile.ZipFile(out/'拾页-0.2.0-完整包.zip') as z:
    assert z.testzip() is None
    names=z.namelist()
    assert len(names)==14 and 'DearPages-0.2.0/开始使用.html' in names
    for item in names:
        assert item.startswith('DearPages-0.2.0/')
        assert z.read(item)==(out/item.removeprefix('DearPages-0.2.0/')).read_bytes()
    print('PASS combined package with',len(names),'expected files')
def check_html():
 files=['开始使用','产品规划与开源调研','验收记录']
 if '--draft' in sys.argv:files=files[:2]
 with sync_playwright() as pw:
    browser=pw.chromium.launch(channel=os.environ.get('SHIYE_BROWSER','msedge'),headless=True)
    p=browser.new_page(viewport={'width':1440,'height':980},locale='zh-CN')
    errors=[]
    p.on('pageerror',lambda msg:errors.append(str(msg)))
    p.on('request',lambda req:errors.append(req.url[:80]) if req.url.startswith('http') else None)
    for i,name in enumerate(files):
        path=(out/(name+'.html')).resolve()
        p.goto(path.as_uri(),wait_until='load')
        p.evaluate('document.fonts.ready')
        p.wait_for_function('Array.from(document.images).every(im=>im.closest("dialog:not([open])")||im.complete&&im.naturalWidth>0)',timeout=6000)
        for href in p.locator('a').evaluate_all("els=>els.map(e=>e.getAttribute('href'))"):
            if href.startswith('https://'):continue
            if href.startswith('#'):
                assert p.locator(href).count(),href
            elif '--draft' not in sys.argv:assert (out/unquote(href)).exists(),href
        for w,h in ([(1440,980),(1024,764),(768,1024),(390,844),(320,568)] if i==0 else [(1440,930),(390,844)]):
            p.set_viewport_size({'width':w,'height':h})
            p.wait_for_timeout(130)
            assert p.evaluate('document.documentElement.scrollWidth<=innerWidth+1'),(name,w)
            if i==0:
                assert p.evaluate("Array.from(document.querySelectorAll('nav a')).every(el=>el.offsetHeight<27)"),w
                assert p.evaluate("""()=>{const h=document.querySelector('h1'),s=getComputedStyle(h);return Math.round(h.offsetHeight/parseFloat(s.lineHeight))===2}"""),w
            p.screenshot(path=str(tmp/('guide-'+str(i)+'-'+str(w)+'.jpg')),quality=90,animations='disabled')
        if i==2:assert p.locator('.shots img').count()==9
        if i==0:
            p.set_viewport_size({'width':1140,'height':900})
            assert p.locator('.tile').count()==12
            assert p.locator('.page-pick button').count()==4
            selection=p.evaluate("""async()=>{
              const pages=new Set()
              for(const btn of document.querySelectorAll('.tile')){
                btn.click()
                if(btn.getAttribute('aria-pressed')!=='true'||btn.textContent!==document.querySelector('#name').textContent)throw Error('tile')
                for(const item of document.querySelectorAll('.page-pick button')){
                  item.click()
                  if(item.getAttribute('aria-pressed')!=='true')throw Error('date')
                  for(const img of document.querySelectorAll('.desk img')){
                    await img.decode()
                    if(!img.naturalWidth)throw Error('blank')
                    pages.add(img.src)
                  }
                }
              }
              return pages.size
            }""")
            assert selection==60,selection
            p.locator('.desk button').last.click()
            assert p.locator('dialog').is_visible()
            p.locator('dialog img').evaluate('img=>img.decode()')
            p.keyboard.press('Escape')
            p.locator('dialog').wait_for(state='hidden')
            p.locator('a.primary').click()
            p.locator('.paper-stack canvas[data-rendered]').wait_for(timeout=25000)
            assert p.locator('.template-list .template').count()==12
            assert p.locator('.art-error').count()==0
            print('PASS gallery 60 pages, zoom and offline app')
        print('PASS links and viewports',name)
    assert not errors,errors
    browser.close()
if __name__=='__main__':
 check_pdf()
 check_files()
 check_html()
