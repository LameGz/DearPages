from pathlib import Path
from playwright.sync_api import sync_playwright
from http.server import SimpleHTTPRequestHandler,ThreadingHTTPServer
from threading import Thread
from contextlib import contextmanager
import sys, os
OUT=Path('tmp/ui')
OUT.mkdir(exist_ok=True,parents=True)
class Server(SimpleHTTPRequestHandler):
 def __init__(self,*args,**kw):super().__init__(*args,directory='dist',**kw)
 def log_message(self,*args):pass
@contextmanager
def session():
 with ThreadingHTTPServer(('127.0.0.1',0),Server) as server, sync_playwright() as pw:
  Thread(target=server.serve_forever,daemon=True).start()
  browser=pw.chromium.launch(channel=os.environ.get('SHIYE_BROWSER','msedge'),headless=True)
  try: yield browser,'http://127.0.0.1:'+str(server.server_port)+'/'
  finally:
   browser.close()
   server.shutdown()
def open_app(browser,url,w=390,h=844,scale=1):
 page=browser.new_page(viewport={'width':w,'height':h},locale='zh-CN',timezone_id='Asia/Shanghai',device_scale_factor=scale,has_touch=w<760,is_mobile=w<760)
 errors=[]
 page.on('pageerror',lambda error: errors.append(str(error)))
 page.on('console',lambda msg: errors.append(msg.text[:220]) if msg.type=='error' else None)
 page.goto(url,wait_until='domcontentloaded')
 page.wait_for_load_state('networkidle')
 if errors: print('open error',errors[:4],flush=True)
 page.wait_for_selector('.paper-stack canvas[data-rendered]',timeout=25000)
 page.set_default_timeout(7000)
 return page,errors
def shot(page,fn):
 page.wait_for_timeout(420)
 page.screenshot(path=str(OUT/(fn+'.png')),animations='disabled')
def assert_size(page):
 return page.evaluate("""()=>['.stage','.paper-stack','.template-list','.template-name','.panel','.tools>nav','.studio','.topbar'].map(s=>{let el=document.querySelector(s);if(!el)return [s,'missing'];let r=el.getBoundingClientRect();return [s, ...[r.x,r.y,r.width,r.height,el.scrollWidth,el.scrollHeight].map(Math.round)]})""")
if __name__=='__main__':
 with session() as (browser,url):
  page,errors=open_app(browser,url,1440,900)
  for w,h in [(1440,900),(1280,720),(1024,768),(768,1024),(430,932),(390,844),(360,740),(320,568),(844,390)]:
   page.set_viewport_size({'width':w,'height':h})
   shot(page,'home-'+str(w))
   print(w,assert_size(page),flush=True)
  print('Errors',errors)
  page.close()
  path=Path('output/拾页-离线版.html').absolute().as_uri()
  p,err=open_app(browser,path,390,844,2)
  shot(p,'standalone')
  print('offline errors',err)
  p.close()
