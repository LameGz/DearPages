from pathlib import Path
from playwright.sync_api import sync_playwright
from http.server import SimpleHTTPRequestHandler,ThreadingHTTPServer
from threading import Thread
import base64,sys,os,json
class Local(SimpleHTTPRequestHandler):
 def __init__(self,*args,**kw):
  super().__init__(*args,directory='tmp/proof',**kw)
 def log_message(self,*args):pass
with ThreadingHTTPServer(('127.0.0.1',0),Local) as server, sync_playwright() as pw:
 Thread(target=server.serve_forever,daemon=True).start()
 browser=pw.chromium.launch(channel=os.environ.get('SHIYE_BROWSER','msedge'),headless=True)
 page=browser.new_page(viewport={'width':1120,'height':1300})
 page.on('pageerror',lambda exc: print('Page error',exc))
 page.on('console',lambda msg: print(msg.type,msg.text[:270]) if msg.type=='error' else None)
 page.goto('http://127.0.0.1:'+str(server.server_port))
 page.wait_for_load_state('networkidle')
 page.wait_for_selector('body[data-ready="1"]')
 folder=Path('tmp/plates')
 folder.mkdir(exist_ok=True)
 for canvas in page.locator('canvas').all():
  name=canvas.get_attribute('id')
  data=canvas.evaluate("c=>c.toDataURL('image/jpeg',.965).split(',')[1]")
  (folder/(name+'.jpg')).write_bytes(base64.b64decode(data))
 print('rendered',page.locator('canvas').count())
 if '--gallery' in sys.argv:
  target=Path('tmp/gallery')
  target.mkdir(exist_ok=True)
  themes=page.evaluate('proof.templates')
  (target/'themes.json').write_text(json.dumps(themes,ensure_ascii=False),'utf-8')
  for t in themes:
   data=page.evaluate("""async id=>{
      const b={...proof.book,theme:id,cover:true},result=[]
      for(const sheet of proof.paginate(b)){
        const c=await proof.get(b,sheet,724)
        result.push(c.toDataURL('image/jpeg',.92).split(',')[1])
        c.width=c.height=1
      }
      return result
    }""",t['id'])
   for i,jpg in enumerate(data):
    (target/(t['id']+'-'+str(i)+'.jpg')).write_bytes(base64.b64decode(jpg))
  print('Gallery',len(themes),'themes')
  swatches=page.evaluate("proof.designs.slice(0,-1).map((d,i)=>({name:d.label,group:d.group,img:proof.swatch(i)}))")
  (target/'swatches.json').write_text(json.dumps(swatches,ensure_ascii=False),'utf-8')
 if '--matrix' in sys.argv:
  matrix=page.evaluate(Path('tests/matrix.js').read_text('utf-8'))
  print('Validated page compositions',matrix)
  assert matrix==288
  print('Checked sticker placements',page.evaluate('proof.stats()'))
  page.locator('#wall').screenshot(path='tmp/matrix.jpg',quality=90)
 if '--pdf' in sys.argv:
  Path('output/pdf').mkdir(exist_ok=True,parents=True)
  for i,jpg in enumerate(page.evaluate('proof.illustrated()')):
   (folder/('sticker-'+str(i)+'.jpg')).write_bytes(base64.b64decode(jpg))
  for mode,name in [('stickers','贴纸旅行手帐-A5'),('sample','镰仓手帐-A5'),('catalog','十二套手帐模板-封面与内页'),('two','镰仓手帐-A4双拼')]:
   with page.expect_download(timeout=180000) as download:
    page.evaluate("([name,mode])=>proof.make(name,mode)",[name+'.pdf',mode])
   download.value.save_as(Path('output/pdf')/(name+'.pdf'))
   print(name)
  with page.expect_download() as download:
   page.evaluate("proof.make('贴纸旅行手帐-可编辑.zip','archive')")
  download.value.save_as(Path('output/贴纸旅行手帐-可编辑.zip'))
 browser.close()
 server.shutdown()
