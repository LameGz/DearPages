"""Exercise pointer input, touch gestures, sticker storage and offline printing."""
from browser import session,open_app,shot,OUT,Path
from playwright.sync_api import expect
from pypdf import PdfReader
from PIL import Image, ImageChops, ImageStat
import io, json, zipfile, sys, math

def test(browser,url,width):
    high=844 if width<700 else 900
    p,errors=open_app(browser,url,width,high,2 if width<700 else 1)
    p.set_default_timeout(9000)
    active=p.locator('.placed.chosen')
    layers=p.locator('.placed')
    def button(s):return p.get_by_role('button',name=s,exact=True).first
    def click(s):button(s).click()
    def snapshot(s):shot(p,'stick-'+str(width)+'-'+s)
    def bounds():return active.evaluate('e=>[e.style.left,e.style.top,e.style.width,e.style.transform]')
    def tap_drag(target,dx,dy):
        r=target.bounding_box()
        x,y=r['x']+r['width']/2,r['y']+r['height']/2
        if width>700:
            p.mouse.move(x,y);p.mouse.down();p.mouse.move(x+dx,y+dy,steps=10);p.mouse.up()
        else:
            c=p.context.new_cdp_session(p)
            def send(phase,points):
                c.send('Input.dispatchTouchEvent',{'type':phase,'touchPoints':points})
            send('touchStart',[dict(x=x,y=y,id=1)])
            for i in range(1,9):send('touchMove',[dict(x=x+dx*i/8,y=y+dy*i/8,id=1)])
            send('touchEnd',[]);c.detach()
        p.wait_for_timeout(150)
    def save(control,file):
        with p.expect_download(timeout=45000) as d:control.click()
        d.value.save_as(OUT/file)
        p.locator('.busy').wait_for(state='detached')
        return OUT/file
    def restore(file):
        p.locator('.logo-button').click()
        p.locator('input[aria-label="导入手帐备份"]').set_input_files(file)
        p.locator('.busy').wait_for(state='detached',timeout=15000)
        expect(p.locator('main')).to_have_class('studio tab-templates')
        p.wait_for_selector('.paper-stack canvas[data-rendered]')
    try:
        assert p.locator('.template').count()==12
        click('白日梦剪贴');click('配贴纸')
        expect(layers).to_have_count(2)
        click('撤销')
        expect(layers).to_have_count(0)
        expect(p.locator('.sticker-option canvas[data-kind]')).to_have_count(8)
        for name in ['票纸','旅行','美食','自然','手作']:
            click(name)
            expect(p.locator('.sticker-option canvas[data-kind]')).to_have_count(8)
            assert p.locator('.sticker-option canvas').evaluate_all("""cs=>cs.every(c=>c.getContext('2d').getImageData(0,0,c.width,c.height).data.some((a,i)=>i%4===3&&a))""")
        click('票纸');snapshot('tickets')
        click('贴上旅行车票')
        expect(active).to_have_count(1)
        old=bounds()
        tap_drag(active.locator('.grab'),-96,96)
        moved=bounds()
        assert moved[0]!=old[0] and moved[1]!=old[1],(old,moved)
        click('撤销')
        assert bounds()==old
        click('重做')
        assert bounds()==moved
        tap_drag(active.locator('.scale-knob'),24,-13)
        after=bounds()
        assert after[2]!=moved[2] and after[3]!=moved[3],(moved,after)
        if width<700:
            c=p.context.new_cdp_session(p)
            r=active.bounding_box();x=r['x']+r['width']/2;y=r['y']+r['height']/2
            def pinch(phase,dx,dy):
                c.send('Input.dispatchTouchEvent',{'type':phase,'touchPoints':[dict(x=x-dx,y=y-dy,id=1),dict(x=x+dx,y=y+dy,id=2)] if dx else []})
            pinch('touchStart',12,0)
            for j in range(1,7):pinch('touchMove',12+j,j)
            pinch('touchEnd',0,0);c.detach();p.wait_for_timeout(200)
            assert bounds()[2]!=after[2] and bounds()[3]!=after[3],(bounds(),after)
        click('复制贴纸');expect(layers).to_have_count(2)
        click('移除贴纸');expect(layers).to_have_count(1)
        click('帮我搭配');expect(layers).to_have_count(3)
        before=layers.first.get_attribute('style')
        click('换一组');expect(layers).to_have_count(3)
        assert layers.first.get_attribute('style')==before
        click('手作');click('贴上手写便签');click('改文字')
        p.locator('.sticker-text input').fill('海风和电车')
        click('贴回纸上');snapshot('text')
        click('完成摆放');click('本页贴纸')
        p.locator('.layer-list button').last.click()
        click('贴纸置顶');expect(layers.last.locator('canvas')).to_have_attribute('data-kind','rail')
        click('下一页');expect(layers).to_have_count(0)
        click('自制');click('做贴纸');click('使用本页照片 2')
        expect(button('剪好，贴到本页')).to_be_enabled()
        snapshot('maker')
        click('圆片');click('拍立得');click('手剪')
        expect(button('剪好，贴到本页')).to_be_disabled()
        r=p.locator('.cut-stage canvas').bounding_box()
        for i in range(31):
            a=math.pi*i/15
            p.mouse.move(r['x']+r['width']*(.5+.35*math.cos(a)),r['y']+r['height']*(.5+.31*math.sin(a)))
            if i==0:p.mouse.down()
        p.mouse.up()
        click('剪好，贴到本页')
        p.wait_for_selector('.placed canvas[data-kind="cut"]')
        click('做贴纸')
        # Use the actual alpha result of the first cutout as imported transparent PNG.
        data_url=p.locator('.tray-grid .sticker-option img').first.get_attribute('src')
        import base64
        payload=base64.b64decode(data_url.split(',')[1])
        p.locator('input[aria-label="导入贴纸图片"]').set_input_files({'name':'alpha.png','mimeType':'image/png','buffer':payload})
        expect(button('原样')).to_have_attribute('aria-pressed','true')
        click('剪好，贴到本页');expect(layers).to_have_count(2)
        click('完成摆放');snapshot('custom')
        click('模板');click('分格漫游');click('贴纸');expect(layers).to_have_count(2)
        click('上一页');expect(layers).to_have_count(4)
        click('模板');click('白日梦剪贴')
        p.reload(wait_until='networkidle')
        click('贴纸');expect(layers).to_have_count(4)
        click('下一页');expect(layers).to_have_count(2)
        click('打印');click('当前页')
        name='stick-'+str(width)
        pic=save(button('本页图片'),name+'.jpg')
        pdf=save(p.locator('.print-panel button.solid'),name+'.pdf')
        f=save(button('备份手帐'),name+'.zip')
        page=PdfReader(str(pdf)).pages[0]
        img=page.images[0].image
        assert img.width==1630,(img.width,img.height)
        assert Image.open(pic).size[0]==1748
        with zipfile.ZipFile(f) as z:
            saved=json.loads(z.read('journal.json'))
            assert saved['v']==2
            data=saved['book']
            assert len(data['stickers']['2026-12-02-1'])==4
            assert len(data['stickers']['2026-12-03-1'])==2
            assert data['stickers']['2026-12-02-1'][-1]['kind']=='rail'
            assert any(s.get('text')=='海风和电车' for s in data['stickers']['2026-12-02-1'])
            for i in range(2):
                cut=Image.open(io.BytesIO(z.read('stickers/'+str(i)+'.png')))
                assert cut.size==(720,720)
                assert cut.getpixel((0,0))[3]==0 and cut.getpixel((360,360))[3]==255
        click('贴纸')
        for i in range(2):
            click('本页贴纸')
            p.locator('.layer-list button').first.click()
            click('移除贴纸')
        click('打印')
        clean=save(button('本页图片'),name+'-clean.jpg')
        diff=ImageChops.difference(Image.open(pic),Image.open(clean))
        assert sum(ImageStat.Stat(diff).mean)>1
        restore(f)
        click('贴纸');expect(layers).to_have_count(4)
        click('下一页');expect(p.locator('.placed canvas[data-kind="cut"]')).to_have_count(2)
        click('打印')
        restored=save(button('本页图片'),name+'-restored.jpg')
        assert restored.read_bytes()==pic.read_bytes(), 'restored JPG differs'
        click('贴纸');click('自制');click('贴上自制贴纸 1')
        expect(layers).to_have_count(3)
        # The current renderer must also accept an old V1 archive with no sticker fields.
        old=OUT/(name+'-v1.zip')
        for k in ['stickers','cuts']:data.pop(k)
        data['theme']='scrap'
        with zipfile.ZipFile(old,'w') as z:z.writestr('journal.json',json.dumps({'app':'Shiye','v':1,'book':data}))
        click('打印');restore(old);click('贴纸')
        expect(layers).to_have_count(0)
        assert not errors,errors
        print('PASS',width,'touch or mouse, layers, editable labels, 40 icons, cutouts & alpha, export, archive roundtrip, v1')
    except Exception:
        snapshot('failure')
        print('FAILED',errors,p.locator('body').inner_text()[-450:])
        raise
    finally:p.close()

if __name__=='__main__':
    with session() as (b,url):
        for width in ([int(sys.argv[1])] if sys.argv[1:] else [390,1340]):
            test(b,Path('output/拾页-离线版.html').absolute().as_uri(),width)
