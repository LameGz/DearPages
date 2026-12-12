import {Download,FileArchive,ImageDown} from 'lucide-preact'
import type {Book,PrintOptions,Sheet} from './types.ts'
import type {Change} from './panels.tsx'
import {Art,Toggle} from './ui.tsx'
import {paperSizes,placement} from './print.ts'
import {picked} from './templates/paginate.ts'

type Export='pdf'|'image'|'backup'
interface Props {
  book:Book;change:Change;pages:Sheet[];index:number;toggleCover:()=>void
  opt:PrintOptions;setOpt:(s:PrintOptions)=>void;run:(kind:Export)=>void
}
export function PrintPanel({book,pages,index,change,toggleCover,opt,setOpt,run}:Props){
  const paper=placement(opt)
  const count=opt.range==='one'?Math.min(1,pages.length):pages.length
  const sheets=Math.ceil(count/paper.slots)
  const offset=opt.range==='one'?index:Math.floor(index/paper.slots)*paper.slots
  const set=(patch:Partial<PrintOptions>)=>setOpt({...opt,...patch})
  return <div class="panel-scroll print-panel">
    <div class="panel-header"><h2>排版与打印</h2><span class="highlight">{picked(book).length} 张照片</span></div>
    <div class="setting-line"><span>添加封面</span><Toggle label="添加封面" on={book.cover} onClick={toggleCover}/></div>
    <div class="setting-line"><span>每页最多</span><div class="seg">{([1,2,3] as const).map(n=><button aria-pressed={book.density===n} onClick={()=>change({density:n})}>{n} 张</button>)}</div></div>
    <div class="setting-group">
      <h3>纸张尺寸</h3>
      <div class="print-sizes">{(['a5','a4','two'] as const).map(id=><button onClick={()=>set({size:id})} aria-pressed={opt.size===id}>
        <span class={'sheet-icon '+id}>{id==='two'&&<i/>}</span>{paperSizes[id].label}
      </button>)}</div>
      <div class="paper-preview">
        <div class="preview-paper" style={{aspectRatio:paper.w+'/'+paper.h,width:paper.slots===1?'103px':'210px'}}>
        {Array.from({length:paper.slots},(_,i)=>{
          const sheet=pages[offset+i]
          if(!sheet||i>0&&opt.range==='one')return null
          return <div style={{position:'absolute',left:(i*paper.slot+paper.x)/paper.w*100+'%',top:paper.y/paper.h*100+'%',width:paper.artW/paper.w*100+'%'}}><Art book={book} sheet={sheet} width={248} mini/></div>
        })}
        {paper.slots===2&&opt.marks&&<i class="cut-marks"/>}
        </div>
        <small>{paper.w} × {paper.h} mm · {count} 页内容 · {sheets} 张纸</small>
      </div>
      {paper.slots===2&&<><small>按阅读顺序左右双拼，裁开后装订。奇数页末尾会留白。</small><div class="setting-line"><span>中心裁切标记</span><Toggle on={opt.marks} label="中心裁切标记" onClick={()=>set({marks:!opt.marks})}/></div></>}
    </div>
    <div class="setting-line"><label for="margin">最小留边</label><select id="margin" value={opt.margin} onChange={e=>set({margin:+e.currentTarget.value})}>{[0,3,5,8,10,15].map(n=><option value={n}>{n} mm</option>)}</select></div>
    <div class="setting-line"><span>输出精度</span><div class="seg"><button aria-pressed={opt.dpi===150} onClick={()=>set({dpi:150})}>150 dpi</button><button aria-pressed={opt.dpi===300} onClick={()=>set({dpi:300})}>300 dpi</button></div></div>
    <div class="setting-line"><span>导出范围</span><div class="seg"><button aria-pressed={opt.range==='all'} onClick={()=>set({range:'all'})}>整本</button><button aria-pressed={opt.range==='one'} onClick={()=>set({range:'one'})}>当前页</button></div></div>
    <p class="small">打印时选择「实际大小」或 100% 比例。{opt.margin===0?'零留边需要打印机支持无边距打印。':'留边用于降低家用打印机裁边风险。'}</p>
    <div class="row"><button class="soft flex" disabled={!pages.length} onClick={()=>run('image')}><ImageDown size={16}/>本页图片</button><button class="soft flex" onClick={()=>run('backup')}><FileArchive size={16}/>备份手帐</button></div>
    <p class="tiny">PDF 为图片版。{book.photos.some(p=>p.demo)?'示例照片沿用应用内的素材。':''}备份包含自制贴纸、导入的照片副本（含未入选照片）和文字，未加密。可在「我的手帐」里重新导入。</p>
    <div class="print-confirm"><button class="solid block" disabled={!count||!pages.length} onClick={()=>run('pdf')}><Download size={17}/>导出 PDF · {sheets} 张纸</button></div>
  </div>
}
