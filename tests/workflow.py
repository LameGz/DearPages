from browser import session,open_app,shot,OUT,Path
from PIL import Image
import json,struct,sys,zipfile
from pypdf import PdfReader
from playwright.sync_api import expect

def fixtures():
    folder=Path('tmp/fixtures')
    folder.mkdir(exist_ok=True,parents=True)
    ids=['rYF-prmrzws','rYF-prmrzws','GR3_ymqYhD8','aCmpeE1buu4','SFC47e0KUQQ','YbGVDAMyYvc','cdVJkgjkHvA','s7lt1FHh148']
    stamps=['02 00:05','02 00:06','02 15:15','03 12:54','04 13:20','05 23:59','06 03:56',None]
    names=[]
    for i,key in enumerate(ids):
        raw=Path('assets/photos/'+key+'.jpg').read_bytes()
        stamp=stamps[i]
        name=f'test_{i+1}.jpg' if stamp else 'IMG_20261205_134700.jpg'
        if stamp:
            exif=Image.Exif()
            exif[0x8769]={0x9003:'2026:12:'+stamp+':00',0x9011:'+09:00'}
            segment=exif.tobytes()
            raw=raw[:2]+b'\xff\xe1'+struct.pack('>H',len(segment)+2)+segment+raw[2:]
        dest=folder/name;dest.write_bytes(raw);names.append(str(dest))
    return names

def test_workflow(browser,url,w=390,h=844):
    names=fixtures()
    p,errors=open_app(browser,url,w,h)
    # Pin a deterministic travel year for the user's example, even after New Year.
    p.clock.set_fixed_time("2026-12-12T13:20:00+08:00")
    step='start'
    def text(s):return p.get_by_text(s,exact=True).first
    def button(s):return p.get_by_role('button',name=s,exact=True).first
    def click(s):button(s).click()
    def wait():
        p.wait_for_timeout(125)
        p.locator('.busy').wait_for(state='detached',timeout=45000)
        p.wait_for_timeout(135)
    def output(btn,path):
        with p.expect_download(timeout=40000) as download:btn.click()
        download.value.save_as(path)
        wait()
        print('Saved',path,Path(path).stat().st_size,flush=True)
    try:
        step='page themes'
        click('旅行画报')
        p.locator('.paper-stack canvas[data-rendered="press"]').wait_for()
        click('下一页')
        click('本页')
        click('胶片放映室')
        p.locator('.paper-stack canvas[data-rendered="film"]').wait_for()
        click('上一页')
        p.locator('.paper-stack canvas[data-rendered="press"]').wait_for()
        click('整本')
        click('晴日拼贴')
        click('编辑第 1 张照片')
        shot(p,'edit-'+str(w))
        prior=p.locator('.photo-editor textarea').input_value()
        p.locator('.photo-editor textarea').fill('还没写完')
        p.keyboard.press('Escape')
        expect(text('保留刚才的修改？')).to_be_visible()
        click('放弃修改')
        click('编辑第 1 张照片')
        expect(p.locator('.photo-editor textarea')).to_have_value(prior)
        click('取景')
        click('保留全图')
        shot(p,'crop-'+str(w))
        click('回到配文')
        p.locator('.photo-editor textarea').fill('坐在靠窗的位置。')
        click('喜欢')
        click('保存并下一张')
        expect(p.locator('.photo-editor textarea')).to_have_value('等一班绿色的电车。')
        click('保存')
        click('全屏阅读')
        p.locator('.reader .next').click()
        shot(p,'reading-'+str(w))
        click('关闭阅读')
        click('新建手帐')
        step='create'
        p.locator('#phrase').fill('我12月2号到12月5号是出去旅游的。')
        expect(p.locator('input[type=date]').first).to_have_value('2026-12-02')
        expect(p.locator('input[type=date]').last).to_have_value('2026-12-05')
        p.locator('input[type=text]').first.fill('江之岛')
        p.locator('input[type=text]').last.fill('我们的冬日散步')
        shot(p,'trip-'+str(w))
        click('创建并选照片')
        step='photos'
        p.locator('input[aria-label="导入照片"]').set_input_files(names)
        wait()
        shot(p,'photos-'+str(w))
        print('IMPORT',p.locator('.photo-panel').inner_text()[:480],flush=True)
        expect(text('7 张入册')).to_be_visible()
        expect(text('行程外 1')).to_be_visible()
        renamed=Path('tmp/fixtures/alias-'+str(w)+'.jpg')
        renamed.write_bytes(Path(names[0]).read_bytes())
        p.locator('input[aria-label="导入照片"]').set_input_files(renamed)
        wait()
        expect(p.locator('.callout')).to_contain_text('跳过 1 张重复照片')
        expect(text('7 张入册')).to_be_visible()
        click('必选 test_1.jpg')
        click('自动选片')
        wait()
        expect(text('6 张入册')).to_be_visible()
        shot(p,'auto-'+str(w))
        click('选择 test_2.jpg')
        expect(text('7 张入册')).to_be_visible()
        click('撤销')
        expect(text('6 张入册')).to_be_visible()
        click('重做')
        expect(text('7 张入册')).to_be_visible()
        click('自动选片');wait()
        click('给 6 张照片配文')
        step='notes'
        p.locator('.notes-panel input').first.fill('在电车站')
        p.locator('.notes-panel textarea').first.fill('一口抹茶，一口海风。')
        p.locator('.note').first.get_by_role('button',name='开心').click()
        shot(p,'notes-'+str(w))
        p.locator('.notes-panel textarea').first.fill('一口抹茶，一口海风。'+'再写一段旅途的故事，回家以后慢慢读。'*13)
        expect(text('已添加续页，保留完整手记')).to_be_visible()
        click('模板');click('见字如面')
        p.locator('.paper-stack canvas[data-rendered="post"]').wait_for()
        shot(p,'mybook-'+str(w))
        p.reload()
        p.wait_for_load_state('networkidle')
        p.locator('.paper-stack canvas[data-rendered="post"]').wait_for()
        expect(text('我们的冬日散步')).to_be_visible()
        step='export'
        click('导出与打印')
        p.get_by_role('switch',name='添加封面').click()
        click('A4 双拼')
        click('150 dpi')
        shot(p,'print-'+str(w))
        pdf=OUT/('book-'+str(w)+'.pdf')
        output(p.locator('.print-panel button.solid'),pdf)
        doc=PdfReader(str(pdf))
        print('PDF',len(doc.pages),doc.pages[0].mediabox)
        assert len(doc.pages)==3
        assert abs(float(doc.pages[0].mediabox.width)-841.89)<0.1
        output(button('本页图片'),OUT/('export-'+str(w)+'.jpg'))
        archive=OUT/('backup-'+str(w)+'.zip')
        output(button('备份手帐'),archive)
        with zipfile.ZipFile(archive) as z:
            saved=json.loads(z.read('journal.json'))['book']
            assert len(saved['photos'])==8 and saved['theme']=='post'
            assert saved['photos'][0]['date']=='2026-12-02' and saved['photos'][0]['clock']=='00:05'
            assert saved['photos'][0]['source']=='exif' and saved['photos'][0]['pinned']
            assert len(saved['photos'][0]['caption'])>220
            assert len(z.namelist())==9
        step='restore'
        p.locator('.logo-button').click()
        shot(p,'library-'+str(w))
        p.locator('input[aria-label="导入手帐备份"]').set_input_files(archive)
        wait()
        p.locator('.paper-stack canvas[data-rendered="post"]').wait_for()
        p.locator('.logo-button').click()
        expect(p.locator('.shelf article')).to_have_count(3)
        p.locator('button[title="删除这本手帐"]').first.click();click('确认删除')
        wait()
        expect(p.locator('.shelf article')).to_have_count(2)
        click('关闭')
        if errors:raise AssertionError(errors)
        print('PASS workflow',w,flush=True)
    except Exception:
        print('FAILED',step,errors,p.locator('body').inner_text()[-900:],flush=True)
        shot(p,'failure-'+str(w))
        raise
    finally:p.close()
if __name__=='__main__':
    with session() as (browser,url):
        width=int(sys.argv[1] if len(sys.argv)>1 else 390)
        test_workflow(browser,Path('output/拾页-离线版.html').absolute().as_uri() if 'file' in sys.argv else url,width,844 if width<700 else 875)
