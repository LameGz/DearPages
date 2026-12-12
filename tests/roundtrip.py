"""Compare every printed page of the downloadable demo with its editable ZIP."""
from browser import session,open_app,shot,OUT,Path
from playwright.sync_api import expect
from pypdf import PdfReader
from PIL import Image,ImageChops,ImageStat
import io
import json,zipfile,sys

def pixels(file):
    reader=PdfReader(file)
    return [page.images[0].data for page in reader.pages]
def check(b):
    p,errors=open_app(b,Path('output/拾页-离线版.html').absolute().as_uri(),390,844,2)
    def click(label):p.get_by_role('button',name=label,exact=True).first.click()
    def restore(path):
        p.locator('.logo-button').click()
        p.locator('input[aria-label="导入手帐备份"]').set_input_files(path)
        p.locator('.busy').wait_for(state='detached',timeout=35000)
        p.wait_for_selector('.paper-stack canvas[data-rendered]')
    def save(target,path):
        with p.expect_download(timeout=90000) as d:target.click()
        d.value.save_as(path)
        p.locator('.busy').wait_for(state='detached')
    try:
        restore('output/贴纸旅行手帐-可编辑.zip')
        p.wait_for_selector('.paper-stack canvas[data-rendered="ticket"]')
        click('下一页');click('贴纸')
        expect(p.locator('.placed')).to_have_count(2)
        p.locator('.placed canvas[data-kind="rail"]').wait_for()
        shot(p,'showcase-web')
        click('打印')
        p.locator('#margin').select_option('0')
        file=OUT/'sample-restored.pdf'
        save(p.locator('.print-panel button.solid'),file)
        pdf=Path('output/pdf/贴纸旅行手帐-A5.pdf')
        first=pixels(pdf)
        after=pixels(file)
        assert len(first)==len(after)==5
        # HTTP image decoding in the proof rig and embedded JPEGs offline can differ in photo resampling.
        # Check dimensions and per-channel mean error against the reference, independently of the manifest.
        for i,(a,b) in enumerate(zip(first,after)):
            x,y=Image.open(io.BytesIO(a)),Image.open(io.BytesIO(b))
            assert x.size==y.size==(1748,2480)
            error=max(ImageStat.Stat(ImageChops.difference(x,y)).mean)
            assert error<.75,(i,error)
            print('Page',i+1,'max channel MAE',round(error,4))
        if '--publish-sample' in sys.argv:
            # Distribute the file actually exported from the same offline HTML that readers receive.
            (OUT/'sample-reference.pdf').write_bytes(pdf.read_bytes())
            pdf.write_bytes(file.read_bytes())
        fresh=OUT/'sample-second.pdf'
        restore('output/贴纸旅行手帐-可编辑.zip')
        p.wait_for_selector('.paper-stack canvas[data-rendered="ticket"]')
        click('打印');p.locator('#margin').select_option('0')
        save(p.locator('.print-panel button.solid'),fresh)
        assert after==pixels(fresh), 'Offline exports deviate after a second import'
        print('PASS all five offline page images match across two independent ZIP imports')
        if '--android' in sys.argv:
            source=Path('tmp/android-v2.zip')
            restore(source)
            p.wait_for_selector('.paper-stack canvas[data-rendered="weekly"]')
            click('贴纸')
            expect(p.locator('.placed')).to_have_count(3)
            p.locator('.placed canvas[data-kind="cut"]').wait_for()
            shot(p,'android-v2-restored')
            click('打印')
            again=OUT/'android-return.zip'
            save(p.get_by_role('button',name='备份手帐'),again)
            with zipfile.ZipFile(source) as old, zipfile.ZipFile(again) as new:
                assert old.read('stickers/0.png')==new.read('stickers/0.png')
                def entries(f):
                    obj=json.loads(f.read('journal.json'))
                    return [{k:v for k,v in s.items() if k not in ('id','imageId')} for s in obj['book']['stickers']['2026-12-02-1']]
                assert entries(old)==entries(new)
            print('PASS Android archive and transparent cutout survived desktop round trip')
        assert not errors,errors
    finally:p.close()
with session() as (b,_):check(b)
