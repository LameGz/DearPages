import {useLayoutEffect,useState} from 'preact/hooks'
import {BookMarked,Check,ChevronRight,LockKeyhole,Plus,RotateCcw,Trash2,Upload,ScanLine,ArrowRight,Star,FileArchive,PenLine} from 'lucide-preact'
import type {Book,Photo,Theme} from './types.ts'
import {Art,Faces,Modal} from './ui.tsx'
import {interpret,placeFromText,sourceNames,validRange,validDate,validClock} from './dates.ts'
import {yearSpan,dayDistance,inRange,picked,paginate} from './templates/paginate.ts'
import {templateById} from './templates/catalog.ts'
import {newId} from './storage.ts'
import {native} from './native.ts'
import acknowledgements from '../THIRD_PARTY_NOTICES.txt'
import credits from '../assets/photos/credits.json'

export function TripForm({current,theme,close,done}:{current?:Book;theme:Theme;close:()=>void;done:(b:Book)=>void}){
  const [phrase,setPhrase]=useState('')
  const [from,setFrom]=useState(current?.from||'')
  const [to,setTo]=useState(current?.to||'')
  const [title,setTitle]=useState(current?.title||'')
  const [place,setPlace]=useState(current?.place||'')
  const [hasPlace,setHasPlace]=useState(!!current?.place)
  const [edited,setEdited]=useState(false)
  const [error,setError]=useState('')
  const parsed=interpret(phrase)
  const good=validRange({from,to})
  function recognize(v:string){
    setPhrase(v);setError('');setEdited(false)
    const r=interpret(v)
    if(r){setFrom(r.from);setTo(r.to)}
    else if(!current){setFrom('');setTo('')}
    if(!hasPlace)setPlace(placeFromText(v))
  }
  function submit(){
    if(!good||phrase&&!edited&&!parsed){setError('请确认起止日期，结束日期应不早于出发日期。');return}
    const defaults:Book={id:newId(),title:'',place:'',theme,photos:[],headings:{},pageThemes:{},cover:false,coverId:'',density:3,updated:Date.now(),from,to}
    done({...current||defaults,title:title.trim()||(place.trim()?place.trim()+'手记':+from.slice(5,7)+'月旅行手记'),place:place.trim(),from,to})
  }
  const total=good?dayDistance(from,to)+1:0
  return <Modal title={current?'手帐信息':'新建手帐'} close={close} kind="trip-modal">
    <form class="modal-body form" onSubmit={e=>{e.preventDefault();submit()}}>
      <div class="form-block">
        <label for="phrase">这趟旅行是什么时候？</label>
        <textarea autoFocus={!current&&!native} id="phrase" rows={2} value={phrase} placeholder="我 12 月 2 号到 12 月 5 号去了镰仓旅行" onInput={e=>recognize(e.currentTarget.value)}/>
        <div class="suggestions">
          {!phrase?<><button type="button" onClick={()=>recognize('12月2号到12月5号')}>12 月 2 日到 5 日</button><button type="button" onClick={()=>recognize('上周末')}>上周末</button><button type="button" onClick={()=>recognize('最近七天')}>最近七天</button></>:parsed&&!edited?<span class="parsed"><Check size={15}/> 识别到 {total} 天，请核对年份</span>:!edited?<span class="error">没能识别时间，可以直接选择下方日期。</span>:<span>使用你调整后的日期</span>}
        </div>
      </div>
      <div class="dates">
        <label>出发日期<input type="date" value={from} min="1900-01-01" max="2199-12-31" onInput={e=>{setEdited(true);setError('');setFrom(e.currentTarget.value)}}/></label>
        <span>至</span>
        <label>结束日期<input type="date" value={to} min={from||'1900-01-01'} max="2199-12-31" onInput={e=>{setEdited(true);setError('');setTo(e.currentTarget.value)}}/></label>
      </div>
      <label>地点 <small>选填</small><input type="text" value={place} maxLength={28} placeholder="例如，镰仓 · 江之岛" onInput={e=>{setPlace(e.currentTarget.value);setHasPlace(true)}}/></label>
      <label>手帐标题 <small>选填</small><input type="text" value={title} maxLength={32} placeholder={place?place+'手记':'给这趟旅行起个名字'} onInput={e=>setTitle(e.currentTarget.value)}/></label>
      {error&&<span class="error" role="alert">{error}</span>}
      {current&&good&&current.photos.some(p=>!inRange(p,{from,to}))&&<small>行程外的照片仍保存在「选片」中，不会排进这本手帐。</small>}
      <button type="submit" class="solid block">{current?'保存修改':'创建并选照片'}<ArrowRight size={18}/></button>
      {!current&&<p class="privacy"><LockKeyhole size={13}/> 仅保存在本机，照片不会上传</p>}
    </form>
  </Modal>
}
export function Library({books,book,close,choose,create,backup,remove,restore,about}:{books:Book[];book:Book;close:()=>void;choose:(b:Book)=>void;create:()=>void;backup:(b:Book)=>void;remove:(b:Book)=>void;restore:()=>void;about:()=>void}){
  const [deleting,setDeleting]=useState<Book|null>(null)
  if(deleting)return <Modal title={deleting.demo?'还原示例？':'删除这本手帐？'} close={()=>setDeleting(null)}><div class="modal-body form">
    <p>「{deleting.title}」{deleting.demo?'将恢复为初始样子，你对示例做的改动会丢失。':'的手帐副本和文字将从本机移除，手机相册里的原图不受影响。此操作无法撤销。'}</p>
    <div class="row"><button class="soft flex" onClick={()=>setDeleting(null)}>取消</button><button class="solid danger flex" onClick={()=>{remove(deleting);setDeleting(null)}}>{deleting.demo?'还原示例':'确认删除'}</button></div>
  </div></Modal>
  return <Modal title="我的手帐" close={close} kind="library">
    <div class="modal-body">
      <div class="row"><button class="solid flex" onClick={create}><Plus size={17}/>新建手帐</button><button class="soft flex" onClick={restore}><Upload size={17}/>导入备份</button></div>
      <div class="shelf">{books.map(b=>{
        const first=picked(b)[0]
        return <article key={b.id} class={b.id===book.id?'current':''}>
          <button class="shelf-book" onClick={()=>choose(b)}>
            <span class="shelf-spine" style={{background:templateById[b.theme].paper}}>{first?<img src={first.thumb} alt=""/>:<BookMarked size={28}/>}</span>
            <span class="shelf-name"><strong>{b.title}</strong><small>{yearSpan(b)}</small><span>{b.demo?'示例 · ':''}{picked(b).length} 张 · {paginate(b).length} 页</span></span>
          </button>
          <button class="icon" onClick={()=>backup(b)} aria-label={'备份'+b.title} title="导出可编辑备份"><FileArchive size={18}/></button>
          <button class="icon" onClick={()=>setDeleting(b)} aria-label={b.demo?'还原示例':'删除'+b.title} title={b.demo?'还原示例':'删除这本手帐'}>{b.demo?<RotateCcw size={17}/>:<Trash2 size={17}/>}</button>
        </article>
      })}</div>
      <p class="small">草稿保存在当前设备。换机、清理数据或卸载前，请点手帐右侧的备份图标，保存可继续编辑的 ZIP 文件。</p>
      <button class="about-link" onClick={about}>关于拾页与示例照片 <ChevronRight size={14}/></button>
    </div>
  </Modal>
}
export function PhotoEditor({book,photo,close,back,discard,done,remove}:{book:Book;photo:Photo;close:()=>void;back:{current:null|(()=>boolean)};discard:()=>void;done:(p:Photo,next?:string)=>void;remove:()=>void}){
  const [edit,setEdit]=useState(photo)
  const [showCrop,setShowCrop]=useState(false)
  const [confirm,setConfirm]=useState(false)
  const [leaving,setLeaving]=useState(false)
  useLayoutEffect(()=>{
    back.current=()=>{
      if(confirm){setConfirm(false);return true}
      if(leaving){setLeaving(false);return true}
      if(showCrop){setShowCrop(false);return true}
      if((Object.keys(edit) as (keyof Photo)[]).some(key=>edit[key]!==photo[key])){setLeaving(true);return true}
      return false
    }
    return ()=>{back.current=null}
  })
  const [error,setError]=useState('')
  const [dateOpen,setDateOpen]=useState(!inRange(photo,book)||photo.source==='modified'||photo.source==='unknown')
  const update=(patch:Partial<Photo>)=>{setEdit(old=>({...old,...patch}));setError('')}
  const preview={...book,photos:book.photos.map(p=>p.id===edit.id?{...edit,selected:true}:p)}
  const pages=paginate(preview)
  const idx=pages.findIndex(s=>s.kind==='day'&&s.photos.some(p=>p.id===edit.id))
  const sheet=pages[idx]
  const selected=picked(book)
  const number=selected.findIndex(p=>p.id===photo.id)
  function finish(next?:string){
    if(!validDate(edit.date)||edit.clock&&!validClock(edit.clock)){setDateOpen(true);setError('请补全照片日期，时间可留空。');return}
    done(edit,next)
  }
  const reset=()=>update({x:.5,y:.5,zoom:1,fit:'cover'})
  if(leaving)return <Modal title="保留刚才的修改？" close={()=>setLeaving(false)}><div class="modal-body form">
    <p>这张照片有未保存的改动。点右上角可返回继续编辑。</p>
    <div class="row"><button class="soft flex" onClick={discard}>放弃修改</button><button class="solid flex" onClick={()=>{setLeaving(false);finish()}}>保存修改</button></div>
  </div></Modal>
  if(confirm)return <Modal title="从手帐中移除照片？" close={()=>setConfirm(false)}><div class="modal-body form"><p>只会移除这张照片在手帐里的副本和配文，系统相册原图不受影响。</p><div class="row"><button class="soft flex" onClick={()=>setConfirm(false)}>取消</button><button class="solid danger flex" onClick={remove}>移除副本</button></div></div></Modal>
  return <Modal title={showCrop?'调整画面':number>=0?'写手记  ·  '+(number+1)+' / '+selected.length:'照片信息'} close={close} kind="photo-modal" wide>
    <div class="modal-body photo-editor">
      <div class="edit-preview">
        {sheet?<Art book={preview} sheet={sheet} width={800} showFocus={showCrop?edit.id:undefined}/>:<img src={edit.thumb} alt="待编辑照片"/>}
        {showCrop&&<span class="edit-hint">蓝框标记正在调整的照片</span>}
      </div>
      <div class="edit-fields form">
        {showCrop?<><div class="row between"><h3>取景方式</h3><button type="button" class="link" onClick={reset}><RotateCcw size={15}/> 重置</button></div>
          <div class="seg two">{(['cover','contain'] as const).map(mode=><button key={mode} aria-pressed={edit.fit===mode} onClick={()=>update({fit:mode})}>{mode==='cover'?'铺满相框':'保留全图'}</button>)}</div>
          {edit.fit==='cover'?<>
            <label>放大 <small>{edit.zoom.toFixed(1)}×</small><input type="range" min={1} max={3} step={.05} value={edit.zoom} onInput={e=>update({zoom:+e.currentTarget.value})}/></label>
            <label>左右取景<input type="range" min={0} max={1} step={.01} value={edit.x} onInput={e=>update({x:+e.currentTarget.value})}/></label>
            <label>上下取景<input type="range" min={0} max={1} step={.01} value={edit.y} onInput={e=>update({y:+e.currentTarget.value})}/></label>
            <small>只有相框外还有画面时才可移动，放大后可以上下左右取景。</small>
          </>:<small>按原比例显示整张照片，剩余区域会留边。</small>}
          <button class="soft" onClick={()=>setShowCrop(false)}>回到配文</button>
        </>:<>
          <div class="photo-info"><img src={edit.thumb} alt="当前照片"/><div class="flex"><button class="date-link" onClick={()=>setDateOpen(!dateOpen)}><span>{edit.date||'补全日期'} {edit.clock}</span><PenLine size={14}/></button><small>{sourceNames[edit.source]}</small></div>
          {sheet&&<button class="soft small-button" onClick={()=>setShowCrop(true)}><ScanLine size={16}/>取景</button>}</div>
          {dateOpen&&<div class="dates"><label>照片日期<input type="date" value={edit.date} onInput={e=>update({date:e.currentTarget.value,source:'manual'})}/></label>
            <label>时间<input type="time" value={edit.clock} onInput={e=>update({clock:e.currentTarget.value,source:'manual'})}/></label></div>}
          {!inRange(edit,book)&&<div class="date-warning"><span>日期在行程外，暂不入册。</span><button class="link" onClick={()=>update({date:book.from,source:'manual',selected:true})}>改到出发日</button></div>}
          <label>写下这一刻<textarea value={edit.caption} maxLength={1200} rows={3} placeholder="是什么让你按下了快门？" onInput={e=>update({caption:e.currentTarget.value})}/><small class="muted">{edit.caption.length} / 1200 · 长文会自动续页</small></label>
          <div><label>当时的心情</label><Faces value={edit.mood} change={m=>update({mood:m})}/></div>
          <div class="row between"><button class={'link pin'+(edit.pinned?' active':'')} onClick={()=>update({pinned:!edit.pinned,selected:true})}><Star size={16} fill={edit.pinned?'currentColor':'none'}/>{edit.pinned?'已设为必选':'自动选片时保留'}</button><button class="icon danger-icon" aria-label="移除照片" title="移除照片" onClick={()=>setConfirm(true)}><Trash2 size={17}/></button></div>
        </>}
        {error&&<span role="alert" class="error">{error}</span>}
        <div class="row save-row">{!showCrop&&number>=0&&number+1<selected.length&&<button class="soft flex" onClick={()=>finish(selected[number+1].id)}>保存并下一张</button>}<button class="solid flex" onClick={()=>finish()}><Check size={17}/>保存</button></div>
      </div>
    </div>
  </Modal>
}
export function About({close}:{close:()=>void}){
  return <Modal title="关于拾页" close={close}>
    <div class="modal-body about-copy">
      <p>拾页 · DearPages　0.2.0</p>
      <p>一册手帐由你选中的照片和手记组成。日期识别、选片和排版均在本机完成。相似度、亮度和清晰度只是选片参考，星标照片优先保留。</p>
      <p>图片副本长边最多 3200 像素。PDF 用整页图片保留手帐外观，文字不可直接编辑。请另存 ZIP 备份，以便日后修改。备份包含自制贴纸和这本手帐中未入选的照片，不会加密。</p>
      <h3>示例作品</h3>
      <p>镰仓行程、日期和文字均为创作示例。照片来自 Unsplash，拍摄者和原图编号如下。</p>
      <div class="credits">{credits.map(c=><div key={c.file}>{c.author}<span>{c.file}</span></div>)}</div>
      <h3>所用工具与字体</h3>
      <p>Preact、Lucide、exifr、idb、pdf-lib、fflate。霞鹜文楷、马善政、思源宋体系列 Noto Serif SC、Oswald、Caveat、Cormorant Garamond。</p>
      <details class="acknowledgements"><summary>查看开源许可、字体与摄影出处</summary><pre>{acknowledgements}</pre></details>
    </div>
  </Modal>
}
