import type {ComponentChildren,JSX} from 'preact'
import {useEffect,useLayoutEffect,useRef,useState} from 'preact/hooks'
import {X,ImageOff,ChevronLeft,ChevronRight,BookOpen,Maximize2,PanelsTopLeft,PanelTopClose} from 'lucide-preact'
import type {Book,Sheet,Box,Rect,Photo,Mood} from './types.ts'
import {pageImages} from './storage.ts'
import {paint} from './templates/render.ts'
import {W,H} from './templates/draw.ts'
import {moods} from './templates/catalog.ts'
import {pad,brief} from './templates/paginate.ts'

export function Mark(){
  return <svg class="brand-mark" viewBox="0 0 48 48" width="39" height="39" fill="none" aria-hidden>
    <g transform="rotate(-7 24 24)">
      <path d="M6 7Q17 4 24 10Q33 5 43 8V40Q33 37 24 42Q15 37 5 40Z" fill="#fff8df" stroke="#203f4a" stroke-width="2.7" stroke-linejoin="round"/>
      <path d="M24 11V41M9 30Q14 23 18 27L21 24M26 27Q30 23 35 26L41 23" stroke="#247375" stroke-width="2.1" stroke-linecap="round"/>
      <path d="M9 34Q15 30 20 33M28 32L39 30" stroke="#17485d" stroke-width="1.8" stroke-linecap="round"/>
      <path d="M11 6L16 6V20L13 17L10 19Z" fill="#e6764a"/>
      <circle cx="34" cy="16.5" r="4.8" fill="#f1ab47"/>
      <path d="M24 11V41" stroke="#203f4a" stroke-width="2.3"/>
    </g></svg>
}
export function Logo(){return <span class="brand"><Mark/><b>拾页</b></span>}
export function Toggle({on,onClick,label,disabled=false}:{on:boolean;onClick:()=>void;label:string;disabled?:boolean}){
  return <button type="button" class={'toggle'+(on?' on':'')} onClick={onClick} disabled={disabled} role="switch" aria-checked={on} aria-label={label}><span/></button>
}
export function Modal({title,close,children,wide=false,kind=''}:{title:string;close:()=>void;children:ComponentChildren;wide?:boolean;kind?:string}){
  const node=useRef<HTMLDivElement>(null)
  useEffect(()=>{
    const before=document.activeElement as HTMLElement|null
    const root=node.current
    root?.focus({preventScroll:true})
    const handle=(e:KeyboardEvent)=>{
      if(e.key!=='Tab'||!root)return
      const focusable=Array.from(root.querySelectorAll<HTMLElement>('a[href],button:not(:disabled),input:not(:disabled),textarea,select,[tabindex="0"]')).filter(el=>el.getClientRects().length)
      if(!focusable.length)return
      if(e.shiftKey&&(document.activeElement===focusable[0]||document.activeElement===root)){focusable[focusable.length-1].focus();e.preventDefault()}
      else if(!e.shiftKey&&document.activeElement===focusable[focusable.length-1]){focusable[0].focus();e.preventDefault()}
    }
    document.addEventListener('keydown',handle)
    return ()=>{document.removeEventListener('keydown',handle);before?.focus({preventScroll:true})}
  },[])
  return <div class={'veil '+kind} onClick={e=>{if(e.target===e.currentTarget)close()}}>
    <div ref={node} class={'modal'+(wide?' wide':'')} role="dialog" aria-modal="true" aria-label={title} tabIndex={-1}>
      <header class="modal-title"><h2>{title}</h2><button type="button" aria-label="关闭" class="icon" onClick={close}><X/></button></header>
      {children}
    </div>
  </div>
}
export function Faces({value,change,compact=false}:{value:Mood|'';change:(m:Mood|'')=>void;compact?:boolean}){
  return <div class={'faces'+(compact?' compact':'')}>{moods.map(m=><button key={m.id} type="button" title={m.label} aria-label={m.label} aria-pressed={m.id===value} class={m.id===value?'active':''} onClick={()=>change(m.id===value?'':m.id)}>
      <svg width="32" height="32" viewBox="0 0 40 40" fill="none" stroke="#423b30" stroke-width="1.7" stroke-linecap="round">
        <circle cx="20" cy="20" r="18" fill={m.color} stroke-width="1.2"/>
        {m.id==='calm'||m.id==='tired'?<path d="M10 17q3 3 6 0 M24 17q3 3 6 0"/>:m.id==='love'?<path d="M13 20Q6 14 10 13Q12 12 13 14Q16 11 17 14Q18 16 13 20M27 20Q20 14 24 13Q26 12 27 14Q30 11 31 14Q32 16 27 20" fill="#ac4737" stroke="none"/>:m.id==='sun'?<path d="M10 17Q13 12 16 17 M24 17Q27 12 30 17"/>:<g fill="#423b30"><circle cx="13" cy="17" r="1"/><circle cx="27" cy="17" r="1"/></g>}
        {m.id==='wow'?<ellipse cx="20" cy="25" rx="2.4" ry="3.4" fill="#423b30"/>:<path d={m.id==='rain'||m.id==='tired'?'M16 27Q20 22 24 27':'M15 24Q20 30 25 24'}/>}
        {m.id==='rain'&&<path d="M29 20q6 10-1 7q-2-2 1-7" fill="#fff" stroke="none"/>}
      </svg>
      {!compact&&<span>{m.label}</span>}
    </button>)}</div>
}
function drawKey(book:Book,p:Sheet,width:number){
 return JSON.stringify([book.stickers?.[p.key],book.title,book.place,book.from,book.to,book.demo,p.kind,p.theme,p.number,p.total,p.day,p.date,p.part,p.heading,p.noteText,width,p.photos.map(v=>[v.id,v.fit,v.x,v.y,v.zoom,v.caption,v.mood,v.clock])])
}
export function Art({book,sheet,width=840,onPhoto,mini=false,label,showFocus,onBoxes,baseOnly=false}:{onBoxes?:(boxes:Box[],avoid:Rect[])=>void;baseOnly?:boolean;book:Book;sheet:Sheet;width?:number;onPhoto?:(p:Photo)=>void;mini?:boolean;label?:string;showFocus?:string}){
  const ref=useRef<HTMLCanvasElement>(null)
  const [zones,setZones]=useState<Box[]>([])
  const [error,setError]=useState('')
  const needed=drawKey(baseOnly?{...book,stickers:undefined}:book,sheet,width)
  useEffect(()=>{
    let live=true
    const draw=async()=>{
      try{
        const images=await pageImages(sheet.photos,mini?'thumb':width>1410?'full':'preview',baseOnly?[]:book.stickers?.[sheet.key])
        if(!live||!ref.current)return
        const avoid:Rect[]=[]
        const boxes=paint(ref.current,book,sheet,images,width,baseOnly,onBoxes?avoid:undefined)
        onBoxes?.(boxes,avoid)
        ref.current.dataset.rendered=sheet.theme
        setError('')
        if(onPhoto||showFocus)setZones(boxes)
      }catch(e){if(live)setError((e as Error).message)}
    }
    let observer:IntersectionObserver|undefined
    if(mini&&ref.current&&window.IntersectionObserver){
      observer=new IntersectionObserver((entries)=>{if(entries.some(en=>en.isIntersecting)){observer?.disconnect();draw()}},{rootMargin:'180px'})
      observer.observe(ref.current)
    }else draw()
    return ()=>{live=false;observer?.disconnect()}
  },[needed,!!onPhoto,showFocus,baseOnly])
  return <div class={'art'+(mini?' mini':'')}>
    <canvas ref={ref} width={148} height={210} role="img" aria-label={label||sheet.heading+' · 第 '+sheet.number+' 页'} />
    {!mini&&!error&&<span class="art-wait" aria-hidden="true">正在排版…</span>}
    {error&&<small class="art-error" title={error}><ImageOff size={22}/>{mini?'':error}</small>}
    {zones.map((z,i)=>{
      if(!onPhoto&&showFocus!==z.id)return null
      const style={left:z.x/W*100+'%',top:z.y/H*100+'%',width:z.w/W*100+'%',height:z.h/H*100+'%',transform:'rotate('+(z.angle||0)+'deg)'}
      return onPhoto?<button key={z.id} style={style} type="button" class="photo-zone" aria-label={'编辑第 '+(i+1)+' 张照片'} onClick={()=>{const p=sheet.photos.find(p=>p.id===z.id);if(p)onPhoto(p)}}/>:<i class="photo-zone focused" style={style}/>
    })}
  </div>
}
export function pageTitle(sheet:Sheet){
  if(sheet.kind==='cover')return '封面'
  if(sheet.kind==='notes')return '手记 '+sheet.part
  return brief(sheet.date)+(sheet.part>1?' · '+sheet.part:'')
}
export function PageList({book,pages,index,go,toggleCover}:{book:Book;pages:Sheet[];index:number;go:(n:number)=>void;toggleCover:()=>void}){
  const list=useRef<HTMLDivElement>(null)
  useLayoutEffect(()=>{
    const el=list.current?.querySelector('.selected') as HTMLElement
    if(el)el.scrollIntoView({block:'nearest'})
  },[index,pages.length])
  return <div class="page-list">
    <div class="page-list-heading"><span>页面</span><span>{pages.length}</span></div>
    <div ref={list} class="page-scroll">{pages.map((s,i)=><button type="button" key={s.key} class={'page-thumb'+(i===index?' selected':'')} onClick={()=>go(i)} aria-label={'第 '+(i+1)+' 页 '+pageTitle(s)} aria-current={i===index?'page':undefined}><Art book={book} sheet={s} width={223} mini/>
      <span class="page-caption"><b>{pad(i+1)}</b> {pageTitle(s)}</span>
    </button>)}{!pages.length&&<p class="tiny">选好照片后，这里会显示每一页。</p>}</div>
    <button class="cover-switch" onClick={toggleCover} type="button">{book.cover?<PanelTopClose size={17}/>:<BookOpen size={17}/>}{book.cover?'去掉封面':'添加封面'}</button>
  </div>
}
export function SheetNav({pages,index,go,reader,contents,expand}:{pages:Sheet[];index:number;go:(n:number)=>void;reader?:boolean;contents?:()=>void;expand?:()=>void}){
  if(!pages.length)return null
  return <div class={'sheet-nav'+(reader?' reading':'')}>
    {contents&&<button class="icon contents" type="button" aria-label="全部页面" onClick={contents}><PanelsTopLeft size={18}/></button>}
    <button aria-label="上一页" class="icon prev" type="button" disabled={index<=0} onClick={()=>go(index-1)}><ChevronLeft size={19}/></button>
    <button class="page-position" type="button" aria-label="查看目录" title="查看目录" onClick={contents||expand} disabled={!contents&&!expand}>
      <strong>{pad(index+1)}</strong><em>/</em>{pad(pages.length)}
    </button>
    <button aria-label="下一页" class="icon next" type="button" disabled={index>=pages.length-1} onClick={()=>go(index+1)}><ChevronRight size={19}/></button>
    {expand&&<button class="icon zoom" type="button" aria-label="全屏阅读" title="全屏阅读" onClick={expand}><Maximize2 size={17}/></button>}
  </div>
}

export function swipe(index:number,go:(n:number)=>void):JSX.HTMLAttributes<HTMLDivElement>{
  let start:{x:number;y:number}|undefined
  return {
    onTouchStart(e){start=e.touches.length===1?{x:e.touches[0].clientX,y:e.touches[0].clientY}:undefined},
    onTouchEnd(e){if(!start||!e.changedTouches.length)return
      const dx=e.changedTouches[0].clientX-start.x,dy=e.changedTouches[0].clientY-start.y
      if(Math.abs(dx)>42&&Math.abs(dx)>1.55*Math.abs(dy)){go(index+(dx<0?1:-1));if(e.cancelable)e.preventDefault()}
      start=undefined
    }
  }
}
