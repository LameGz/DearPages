import {useState} from 'preact/hooks'
import {ArrowUpToLine,Check,Copy,Layers,Minus,PenLine,Plus,RotateCw,Shuffle,Trash2,WandSparkles,Scissors,Undo2} from 'lucide-preact'
import {Modal,pageTitle} from '../ui.tsx'
import {StickerArt} from './surface.tsx'
import {design,designs,groups,MAX_CUTS} from './model.ts'
import type {StickerTools} from './tools.ts'
import type {Sheet} from '../types.ts'
import {templateById} from '../templates/catalog.ts'

function StickerButtons({tools:t}:{tools:StickerTools}){
  const canWrite=!!t.description?.text
  return <div class="stick-controls" role="group" aria-label="调整贴纸">
    {canWrite&&<button title="改文字" aria-label="改文字" class="write-label" onClick={()=>t.open('stickerText')}><PenLine size={17}/></button>}
    <button title="缩小贴纸" aria-label="缩小贴纸" onClick={()=>t.action('smaller')} disabled={t.active!.scale<=.44}><Minus size={18}/></button>
    <button title="放大贴纸" aria-label="放大贴纸" onClick={()=>t.action('larger')} disabled={t.active!.scale>=2.5}><Plus size={18}/></button>
    <button title="旋转 15°" aria-label="旋转 15°" onClick={()=>t.action('turn')}><RotateCw size={17}/></button>
    <button title="贴纸置顶" aria-label="贴纸置顶" disabled={t.active===t.layers[t.count-1]} onClick={()=>t.action('up')}><ArrowUpToLine size={18}/></button>
    <button title="复制贴纸" aria-label="复制贴纸" onClick={()=>t.action('copy')}><Copy size={17}/></button>
    <button title="移除贴纸" aria-label="移除贴纸" class="remove-piece" onClick={()=>t.action('delete')}><Trash2 size={17}/></button>
    <button title="完成摆放" aria-label="完成摆放" class="finish-piece" onClick={()=>t.select('')}><Check size={19}/></button>
  </div>
}
export function Stickers({tools:t,pickPhotos}:{tools:StickerTools;pickPhotos:()=>void}){
  const {book,page,group,active}=t
  if(!page)return <div class="sticker-empty"><p>先选一张照片，就可以给这一页贴贴纸了。</p><button class="solid" onClick={pickPhotos}>去选片</button></div>
  const premade=t.layers.some(s=>s.preset)
  return <div class={'sticker-tray'+(active?' has-target':'')}>
    <div class="tray-heading">
      <h2><i aria-hidden/>贴纸簿</h2>
      <div class="spacer"/>
      <button class="tray-layers" aria-label="本页贴纸" onClick={()=>t.open('layers')}><Layers size={16}/>本页 {t.count}</button>
      <button class="match" onClick={t.arrange}>{premade?<Shuffle size={16}/>:<WandSparkles size={16}/>}{premade?'换一组':'帮我搭配'}</button>
    </div>
    <div class="tray-tip">{active?'拖动贴纸，拉右下角转动或缩放。也可以双指调整。':'点一枚贴到纸上。日期和地点会跟着当前页变化。'}</div>
    {active&&<div class="current-piece">
      <div class="piece-info"><b>{t.description?.label}</b><small>{Math.round(active.scale*100)}%　{Math.round(active.rotate)}°</small><button aria-label="重置大小和角度" onClick={()=>t.action('reset')}><Undo2 size={14}/>复位</button></div>
      <StickerButtons tools={t}/>
    </div>}
    <div class="tray-tabs" role="group" aria-label="贴纸分类">{groups.map(name=>
      <button key={name} aria-pressed={group===name} onClick={()=>t.setGroup(name)}>{name}</button>
    )}</div>
    <div class={'tray-grid'+(group==='自制'?' homemade':'')} key={group}>
      {group!=='自制'?designs.filter(s=>s.group===group).map(item=>
        <button class="sticker-option" key={item.kind} title={item.label} aria-label={'贴上'+item.label} onClick={()=>t.add(item.kind)}>
          <span><StickerArt small page={page} book={book} s={{id:'sample',kind:item.kind,x:0,y:0,rotate:0,scale:1}}/></span>
          <small>{item.label}</small>
        </button>
      ):<>
        <button class="sticker-option new-cut" onClick={()=>{if(t.full())return;if((book.cuts?.length||0)>=MAX_CUTS)t.message('自制贴纸已满，请先整理不用的贴纸。');else t.open('cut')}}><Scissors size={22}/><span>做贴纸</span></button>
        {book.cuts?.map((cut,i)=>
          <button key={cut.id} class="sticker-option" aria-label={'贴上自制贴纸 '+(i+1)} onClick={()=>t.add('cut',cut)}><span><img src={cut.thumb} alt=""/></span></button>
        )}
        {!book.cuts?.length&&<p>用自己的照片剪一枚邮票，或导入透明 PNG。</p>}
        {!!book.cuts?.length&&<button class="manage-cuts" onClick={()=>t.open('layers')}>整理</button>}
      </>}
    </div>
    <div class="tray-footer">
      <span>{pageTitle(page)}　·　{templateById[page.theme].name}</span>
      {active&&<button class="link" onClick={()=>t.open('layers')}>查看图层</button>}
    </div>
    {!active&&<p class="tray-footnote">「帮我搭配」会按版式摆一组贴纸。挪过位置或改过字的贴纸会保留，换一组也不会动。</p>}
  </div>
}

export function TextDialog({tools:t,close}:{tools:StickerTools;close:()=>void}){
  const [text,set]=useState(t.active?.text||'')
  if(!t.active||!t.page)return null
  const sticker=t.active
  return <Modal title="写张字贴" close={close} kind="sticker-text"><form class="modal-body form" onSubmit={e=>{e.preventDefault();if(text.trim()){t.update({...sticker,text:text.trim()});close()}}}>
    <div class="text-proof"><StickerArt s={{...sticker,text}} book={t.book} page={t.page}/></div>
    <label>贴纸文字<input autoFocus maxLength={sticker.kind==='label'?12:16} value={text} onInput={e=>set(e.currentTarget.value)} onFocus={e=>e.currentTarget.select()}/></label>
    <button type="submit" class="solid" disabled={!text.trim()}>贴回纸上</button>
  </form></Modal>
}

export function LayersDialog({tools:t,close,pages}:{tools:StickerTools;close:()=>void;pages:Sheet[]}){
  if(!t.page)return null
  const {page,book}=t
  const visible=new Set(pages.map(p=>p.key))
  const hidden=Object.entries(book.stickers||{}).filter(([key])=>!visible.has(key)).flatMap(([key,items])=>items.map(s=>({key,s})))
  return <Modal title="本页贴纸" close={close} kind="layer-modal"><div class="modal-body form">
    <p class="small">从上到下排列，点选被遮住的贴纸也能继续编辑。</p>
    {!t.count?<p>这页还没贴东西。</p>:<div class="layer-list">
      {[...t.layers].reverse().map(s=><button key={s.id} aria-pressed={t.active===s} onClick={()=>{t.select(s.id);close()}}>
        <StickerArt small s={s} book={book} page={page}/><span>{s.text||design.get(s.kind)?.label}</span>
        <small>{Math.round(s.scale*100)}%　{Math.round(s.rotate)}°</small>
      </button>)}
    </div>}
    {hidden.length>0&&<>
      <h3>暂存的贴纸</h3><p class="small">重新分页或隐藏封面后，原页的贴纸会暂存。可以恢复原页，也可以点一下移到本页。</p>
      <div class="layer-list">{hidden.map(({s,key})=><button key={s.id} onClick={()=>{if(t.retrieve(key,s))close()}}>
        <StickerArt small s={s} book={book} page={page}/><span>{s.text||design.get(s.kind)?.label}</span><small>移到本页</small>
      </button>)}</div>
    </>}
    {!!book.cuts?.length&&<>
      <h3>整理自制贴纸</h3>
      <div class="layer-list">{book.cuts.map((c,i)=>{
        const count=Object.values(book.stickers||{}).flat().filter(v=>v.imageId===c.id).length
        return <button key={c.id} onClick={()=>t.removeCut(c)} disabled={count>0} aria-label={'移除自制素材 '+(i+1)}>
          <img src={c.thumb} alt=""/><span>自制 {i+1}</span><small>{count?'已使用 '+count+' 次':'移出贴纸簿'}</small>{!count&&<Trash2 size={16}/>}
        </button>
      })}</div>
    </>}
  </div></Modal>
}
