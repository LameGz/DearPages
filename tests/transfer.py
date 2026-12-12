"""Open a test ZIP, check text, change style and export one A4 page plus an editable ZIP."""
from browser import session,open_app,shot,OUT,Path
from playwright.sync_api import expect
from pypdf import PdfReader
import sys,zipfile,json
source=Path(sys.argv[1]) if len(sys.argv)>1 else OUT/'backup-390.zip'
with zipfile.ZipFile(source) as z:
    original=json.loads(z.read('journal.json'))['book']
    assets={n:z.read(n) for n in z.namelist() if n.startswith('images/')}
with session() as (browser,_):
    p,errors=open_app(browser,Path('output/拾页-离线版.html').absolute().as_uri(),1340,872)
    p.set_default_timeout(18000)
    def button(s):return p.get_by_role('button',name=s,exact=True).first
    def click(s):button(s).click()
    def wait():
        p.wait_for_timeout(170)
        p.locator('.busy').wait_for(state='detached',timeout=45000)
    def download(btn,filename):
        with p.expect_download(timeout=45000) as stream:btn.click()
        stream.value.save_as(filename)
        wait()
    p.locator('.logo-button').click()
    p.locator('input[aria-label="导入手帐备份"]').set_input_files(source)
    wait()
    expect(p.locator('.book-name span')).to_have_text(original['title'])
    if original['cover']:click('下一页')
    click('配文')
    note=p.locator('.notes-panel textarea').first
    expect(note).to_have_value(original['photos'][0]['caption'])
    p.locator('.notes-panel input').first.fill('去海边的第一班车')
    note.fill('海风穿过站台，电车刚好进站。')
    click('模板')
    click('旅行画报')
    p.locator('.paper-stack canvas[data-rendered="press"]').wait_for()
    click('导出与打印')
    click('A4 单页')
    p.locator('#margin').select_option('10')
    click('当前页')
    pdf=OUT/'single-A4.pdf'
    download(p.locator('.print-panel button.solid'),pdf)
    d=PdfReader(pdf)
    assert len(d.pages)==1 and abs(float(d.pages[0].mediabox.width)*25.4/72-210)<.01
    x=[v.get_object() for v in d.pages[0]['/Resources']['/XObject'].values()]
    assert len(x)==1 and x[0]['/Width']==2244
    print('A4 210 mm single page, content width 190 mm at 300 dpi',x[0]['/Width'])
    other=OUT/'ReturnToPhone.zip'
    download(button('备份手帐'),other)
    with zipfile.ZipFile(other) as z:
        result=json.loads(z.read('journal.json'))['book']
        assert len(result['photos'])==len(original['photos'])
        assert result['photos'][0]['caption']=='海风穿过站台，电车刚好进站。'
        assert result['headings'][original['photos'][0]['date']]=='去海边的第一班车'
        assert result['theme']=='press'
        for i,row in enumerate(result['photos']):
            for key in ['clock','date','source','mood','selected','pinned','x','y','fit','zoom']:
                assert row[key]==original['photos'][i][key],(i,key)
        for name,b in assets.items():assert b==z.read(name),name
    print('PASS transfer',len(result['photos']),'photo records',len(assets),'intact JPEGs')
    assert not errors,errors
    shot(p,'transfer-desktop')
    p.close()
