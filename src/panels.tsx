import {useEffect,useRef,useState} from 'preact/hooks'
import {ArrowDown,ArrowUp,CalendarDays,Check,ChevronRight,ImagePlus,Images,LayoutTemplate,PenLine,Plus,Printer,Star,Sticker,WandSparkles} from 'lucide-preact'
import {Art,Faces} from './ui.tsx'
import {templates,templateById} from './templates/catalog.ts'
import {paginate,picked,inRange,yearSpan,extra,brief,weekday,dayLabel} from './templates/paginate.ts'
import {demoBook} from './demo.ts'
import {sourceNames} from './dates.ts'
import type {Book,Photo,Sheet,Theme} from './types.ts'
import {native} from './native.ts'

export type Tab='templates'|'photos'|'notes'|'stickers'|'print'
export const tabs=[{id:'templates',label:'模板',icon:LayoutTemplate},{id:'photos',label:'选片',icon:Images},{id:'notes',label:'配文',icon:PenLine},{id:'stickers',label:'贴纸',icon:Sticker},{id:'print',label:'打印',icon:Printer}] as const
export type Change=(patch:Partial<Book>,key?:string)=>void
const sample=demoBook(),example=paginate(sample)[0]

export function Templates({book,page,choose,scope,setScope,decorate}:{decorate:()=>void;book:Book;page?:Sheet;choose:(id:Theme)=>void;scope:boolean;setScope:(v:boolean)=>void}){
  const chosen=page?.theme||book.theme
  const current=page||example
  const b=page?book:sample
  const strip=useRef<HTMLDivElement>(null)
  useEffect(()=>{
    const active=strip.current?.querySelector('button.active')
    if(active)active.scrollIntoView({block:'nearest',inline:'nearest',behavior:'smooth'})
  },[chosen])
  return <div class="template-panel">
    <div class="panel-header">
      <h2>手帐模板<small>{templates.length} 款</small></h2>
      {page&&<button class="link quick-dress" onClick={decorate} title="按当前模板搭配两枚贴纸"><WandSparkles size={15}/>配贴纸</button>}
      <div class="seg scope"><button aria-pressed={!scope} onClick={()=>setScope(false)}>整本</button><button disabled={!page} aria-pressed={scope} onClick={()=>setScope(true)}>本页</button></div>
    </div>
    <p class="template-note">{page?templateById[chosen].summary:'先用示例看版式，选好照片后会自动换图。'}</p>
    <div class="template-list" ref={strip}>{templates.map(t=>
      <button type="button" key={t.id} class={'template'+(t.id===chosen?' active':'')} aria-pressed={t.id===chosen} aria-label={t.name} onClick={()=>choose(t.id)}>
        <span class="paper-frame"><Art book={b} sheet={{...current,theme:t.id}} width={350} mini/>
          {t.id===chosen&&<span class="check"><Check size={14} strokeWidth={3}/></span>}
        </span>
        <span class="template-name">{t.name}</span>
      </button>
    )}</div>
  </div>
}

interface PhotoProps{
  book:Book;change:Change;edit:(p:Photo)=>void;details:()=>void;add:()=>void;scan:()=>void;auto:()=>void
  limit:number;setLimit:(n:number)=>void;reasons:Record<string,string>;write:()=>void
}
export function Photos({book,change,edit,details,add,scan,auto,limit,setLimit,reasons,write}:PhotoProps){
  const inside=book.photos.filter(p=>inRange(p,book)),outside=book.photos.filter(p=>!inRange(p,book))
  const uncertain=book.photos.filter(p=>['modified','unknown','name'].includes(p.source))
  const [filter,setFilter]=useState<'in'|'out'|'time'>(inside.length||!outside.length?'in':'out')
  const [batch,setBatch]=useState('')
  const photos=filter==='out'?outside:filter==='time'?uncertain:inside
  const count=picked(book).length
  const dates=Array.from(new Set(photos.map(p=>p.date))).sort()
  const all=inside.length>0&&count===inside.length
  const setGroup=(ids:string[],on:boolean)=>change({photos:book.photos.map(p=>ids.includes(p.id)?{...p,selected:on||p.pinned}:p)})
  function update(p:Photo,partial:Partial<Photo>){change({photos:book.photos.map(q=>p.id===q.id?{...q,...partial}:q)})}
  function assign(){
    if(!batch||batch<book.from||batch>book.to)return
    const keys=new Set(photos.map(p=>p.id))
    change({photos:book.photos.map(p=>keys.has(p.id)?{...p,date:batch,source:'manual',selected:true}:p)})
    setFilter('in')
  }
  useEffect(()=>{
    if(filter==='out'&&!outside.length||filter==='time'&&!uncertain.length)setFilter('in')
    if(!inside.length&&outside.length&&filter==='in')setFilter('out')
  },[inside.length,outside.length,uncertain.length])
  return <div class="panel-scroll photo-panel">
    <div class="panel-header"><h2>挑选照片</h2><span class="highlight">{count} 张入册</span></div>
    <button class="date-summary" onClick={details}><CalendarDays size={17}/>{yearSpan(book)}<PenLine size={14}/></button>
    {book.demo?<button class="solid block" onClick={add}><Plus size={17}/>用自己的照片新建手帐</button>:<div class="row">
      <button class="soft flex" onClick={add}><ImagePlus size={17}/>从相册选</button>
      {native&&<button class="solid flex" onClick={scan}><CalendarDays size={17}/>按日期查找</button>}
    </div>}
    {!book.photos.length?<div class="empty-notes"><Images size={30}/><h3>从这一趟的照片开始</h3><p>{native?'按日期查找会请求相册授权。也可以只选几张照片，应用只处理你选定的内容。':'可一次选多张照片。会优先读取拍摄时间，按天整理行程内的照片。'}</p><small>支持 JPG、PNG、WebP{native?' 和设备可解码的 HEIC':''}</small></div>:<>
      <section class="auto-box">
        <div class="row between"><label for="quota">每天最多</label>
          <select id="quota" value={String(limit)} onChange={e=>setLimit(+e.currentTarget.value)}>{[1,2,3,4,5,6,9,12].map(v=><option key={v} value={v}>{v} 张</option>)}</select>
          <button class="soft small-button" disabled={!inside.length} onClick={()=>{setFilter('in');auto()}}><WandSparkles size={15}/>自动选片</button>
        </div>
        <small>减少连拍重复，兼顾清晰度和时段。星标照片始终保留，可能超过上限。</small>
      </section>
      <div class="filters">
        <button aria-pressed={filter==='in'} onClick={()=>setFilter('in')}>行程内 {inside.length}</button>
        {outside.length>0&&<button aria-pressed={filter==='out'} onClick={()=>setFilter('out')}>行程外 {outside.length}</button>}
        {uncertain.length>0&&<button aria-pressed={filter==='time'} onClick={()=>setFilter('time')}>核对日期 {uncertain.length}</button>}
        {filter==='in'&&inside.length>0&&<button class="select-all" onClick={()=>setGroup(inside.map(p=>p.id),!all)}>{all?'取消全选':'全选'}</button>}
      </div>
      {filter!=='in'&&photos.length>0&&<div class="review-times">
        <p>{filter==='out'?'这些照片未排进手帐。可点铅笔修正单张日期，或修改手帐时间。':'这些照片缺少可靠的拍摄时间，请核对日期。'}</p>
        <label>将本栏 {photos.length} 张统一改到</label><div class="row"><input type="date" value={batch} min={book.from} max={book.to} onInput={e=>setBatch(e.currentTarget.value)}/><button class="soft small-button" disabled={!batch||batch<book.from||batch>book.to} onClick={assign}>应用</button></div>
      </div>}
      {dates.map(date=>{
        const group=photos.filter(p=>p.date===date)
        const selected=group.filter(p=>p.selected&&inRange(p,book)).length
        return <section class="photo-day" key={date}>
          <div class="row between"><h3>{date?date.replaceAll('-','.')+'  周'+weekday(date):'日期未知'}</h3>{filter==='in'&&<button class="link" onClick={()=>setGroup(group.map(p=>p.id),selected!==group.length)}>{selected} / {group.length} 张</button>}</div>
          <div class="photo-grid">{group.map(p=>{
            const can=inRange(p,book)
            return <article class={'tile'+(p.selected&&can?' chosen':'')} key={p.id}>
              <button class="tile-img" type="button" aria-pressed={can&&p.selected} aria-label={(p.selected&&can?'取消选择 ':'选择 ')+p.name} onClick={()=>can?update(p,{selected:!p.selected,pinned:false}):edit(p)}>
                <img loading="lazy" src={p.thumb} alt=""/>{can&&<span class="tile-check">{p.selected&&<Check size={13} strokeWidth={3}/>}</span>}
              </button>
              {can&&<button class={'tile-star'+(p.pinned?' pinned':'')} aria-pressed={p.pinned} aria-label={(p.pinned?'取消必选 ':'必选 ')+p.name} onClick={()=>update(p,{pinned:!p.pinned,selected:true})}><Star size={16} fill={p.pinned?'currentColor':'none'}/></button>}
              <button class="tile-edit" onClick={()=>edit(p)} aria-label={'编辑照片 '+p.name}><span>{p.clock||'改日期'}</span><PenLine size={13}/></button>
              <div class={'why'+(!can||p.source==='modified'?' warning':'')}>{!can||filter==='time'?sourceNames[p.source]:p.pinned?'必选':reasons[p.id]||sourceNames[p.source]}</div>
            </article>
          })}</div>
        </section>
      })}
      <button class="solid block" disabled={!count} onClick={write}>给 {count} 张照片配文 <ChevronRight size={16}/></button>
    </>}
  </div>
}

export function Notes({book,page,change,edit,photos,advance,hasNext}:{book:Book;page?:Sheet;change:Change;edit:(p:Photo)=>void;photos:()=>void;advance:()=>void;hasNext:boolean}){
  if(!page)return <div class="panel-scroll"><h2>照片手记</h2><div class="empty-notes"><PenLine size={26}/><p>选好照片，就可以为每张图写下几句话。</p><button class="solid" onClick={photos}>选择照片</button></div></div>
  const cover=page.kind==='cover'
  function update(p:Photo,patch:Partial<Photo>){change({photos:book.photos.map(q=>p.id===q.id?{...q,...patch}:q)},'caption:'+p.id)}
  function shift(p:Photo,dir:number){
    const group=picked(book).filter(q=>q.date===p.date)
    const other=group[group.indexOf(p)+dir]
    if(!other)return
    const all=book.photos.slice(),a=all.indexOf(p),b=all.indexOf(other)
    ;[all[a],all[b]]=[all[b],all[a]]
    change({photos:all})
  }
  return <div class="panel-scroll notes-panel">
    <div class="panel-header"><h2>{cover?'手帐封面':'照片手记'}</h2><span class="highlight">{cover?'封面':brief(page.date)+' · '+dayLabel(page)}</span></div>
    {cover?<><label>手帐标题<input type="text" value={book.title} maxLength={32} onInput={e=>change({title:e.currentTarget.value},'title')}/></label>
      <p class="small">选择一张已经入册的照片做封面。</p>
      <div class="photo-grid cover-choices">{picked(book).map(p=><button class={'tile-img'+(page.photos[0].id===p.id?' chosen':'')} aria-pressed={page.photos[0].id===p.id} aria-label={'封面使用 '+p.name} onClick={()=>change({coverId:p.id})}><img src={p.thumb} alt=""/>{page.photos[0].id===p.id&&<span class="tile-check"><Check size={14}/></span>}</button>)}</div>
    </>:<>
      <label>当天标题<input type="text" placeholder={page.heading||book.title} value={book.headings[page.date]||''} maxLength={32} onInput={e=>change({headings:{...book.headings,[page.date]:e.currentTarget.value}},'heading:'+page.date)}/></label>
      {page.photos.map((p,i)=>{
        const set=picked(book).filter(q=>q.date===p.date)
        return <section class="note" key={p.id}><div class="row"><button class="note-thumb" onClick={()=>edit(p)} aria-label={'调整取景 '+p.name}><img src={p.thumb} alt=""/></button><div class="note-name flex"><b>{p.clock||'照片 '+(i+1)}</b><button class="link" onClick={()=>edit(p)}>编辑与取景 <ChevronRight size={13}/></button></div><button class="icon" title="向前移动" aria-label="向前移动" disabled={set.indexOf(p)<=0} onClick={()=>shift(p,-1)}><ArrowUp size={17}/></button><button class="icon" title="向后移动" aria-label="向后移动" disabled={set.indexOf(p)===set.length-1} onClick={()=>shift(p,1)}><ArrowDown size={17}/></button></div>
          <textarea rows={2} maxLength={1200} value={p.caption} aria-label={'第 '+(i+1)+' 张照片配文'} placeholder="留一句想记住的话…" onInput={e=>update(p,{caption:e.currentTarget.value})}/>
          {extra(p)&&<small>已添加续页，保留完整手记</small>}
          <Faces compact value={p.mood} change={mood=>update(p,{mood})}/>
        </section>
      })}
    </>}
    <button class="solid block" onClick={advance}>{hasNext?'下一页':'准备导出'} <ChevronRight size={17}/></button>
  </div>
}
