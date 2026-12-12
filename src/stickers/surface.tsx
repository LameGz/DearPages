import type {JSX} from 'preact'
import {useRef,useLayoutEffect,useState} from 'preact/hooks'
import {Scaling} from 'lucide-preact'
import {fontsReady,loadImage} from '../assets.ts'
import {imageFor} from '../storage.ts'
import {Pen,W,H} from '../templates/draw.ts'
import type {Book,Images,Sheet,Sticker} from '../types.ts'
import {decal} from './draw.ts'
import {design,transform,type Point} from './model.ts'
import type {StickerTools} from './tools.ts'

export function StickerArt({s,book,page,small=false}:{s:Sticker;book:Book;page:Sheet;small?:boolean}){
  const ref=useRef<HTMLCanvasElement>(null)
  const [error,setError]=useState(false)
  const {w,h}=design.get(s.kind)!
  useLayoutEffect(()=>{
    let live=true
    async function draw(){
      const images:Images=new Map()
      const imageId=s.imageId
      if(imageId){
        const asset=book.cuts?.find(c=>c.id===imageId)
        if(!asset)throw Error('找不到贴纸')
        images.set(imageId,small?await loadImage(asset.thumb):await imageFor(asset,true))
      }
      await fontsReady()
      const canvas=ref.current
      if(!canvas||!live)return
      const k=small?180/Math.max(w,h):3
      canvas.width=Math.round(w*k);canvas.height=Math.round(h*k)
      const ctx=canvas.getContext('2d')!
      ctx.setTransform(canvas.width/w,0,0,canvas.height/h,canvas.width/2,canvas.height/2)
      decal(new Pen(ctx,book,page,images),{...s,x:0,y:0,scale:1,rotate:0})
      canvas.dataset.kind=s.kind
      setError(false)
    }
    draw().catch(()=>{if(live)setError(true)})
    return ()=>{live=false}
  },[book.title,book.place,page.date,page.day,page.photos[0]?.clock,s.kind,s.text,s.imageId,small])
  return error?<small>读取失败</small>:<canvas aria-hidden ref={ref} width={w} height={h}/>
}
function position(s:Sticker){
  const {w,h}=design.get(s.kind)!
  return {left:s.x/W*100+'%',top:s.y/H*100+'%',width:w*s.scale/W*100+'%',height:h*s.scale/H*100+'%',transform:'translate(-50%,-50%) rotate('+s.rotate+'deg)'}
}
type Pointer=JSX.TargetedPointerEvent<HTMLDivElement>
type Track={original:Sticker;current:Sticker;from:Point;handle:boolean;rect:DOMRect;pointer:number;second?:{pointer:number;from:Point;last:Point};last:Point;node:HTMLElement}
function local(rect:DOMRect,e:Pointer){
  return {x:(e.clientX-rect.left)*W/rect.width,y:(e.clientY-rect.top)*H/rect.height}
}
const middle=(p:Point,q:Point)=>({x:(p.x+q.x)/2,y:(p.y+q.y)/2})

export function StickerSurface({tools:t}:{tools:StickerTools}){
  const track=useRef<Track|null>(null)
  if(!t.page)return null
  const page=t.page
  function start(e:Pointer){
    if(e.button!==0)return
    const target=e.target as HTMLElement
    const root=e.currentTarget
    const prev=track.current
    if(prev){
      if(prev.second||prev.pointer===e.pointerId)return
      const pt=local(prev.rect,e)
      prev.original=prev.current
      prev.from=prev.last
      prev.second={pointer:e.pointerId,from:pt,last:pt}
      root.setPointerCapture(e.pointerId);e.preventDefault()
      return
    }
    const node=target.closest<HTMLElement>('.placed')
    const layer=t.layers.find(s=>s.id===node?.dataset.id)
    if(!node||!layer){t.select('');return}
    const rect=root.getBoundingClientRect()
    root.setPointerCapture(e.pointerId)
    const pt=local(rect,e)
    track.current={original:layer,current:layer,from:pt,last:pt,handle:!!target.closest('.scale-knob'),rect,pointer:e.pointerId,node}
    t.select(layer.id)
    e.preventDefault()
  }
  function drag(e:Pointer){
    const a=track.current
    if(!a)return
    const point=local(a.rect,e)
    if(e.pointerId===a.pointer)a.last=point
    else if(a.second?.pointer===e.pointerId)a.second.last=point
    else return
    const s=a.original
    if(a.second){
      const origin=middle(a.from,a.second.from),dest=middle(a.last,a.second.last)
      const before={x:s.x+a.from.x-origin.x,y:s.y+a.from.y-origin.y}
      const after={x:s.x+a.last.x-dest.x,y:s.y+a.last.y-dest.y}
      a.current=transform(transform(s,before,after,true),origin,dest,false)
    }else a.current=transform(s,a.from,point,a.handle)
    Object.assign(a.node.style,position(a.current))
  }
  function end(e:Pointer,cancel=false){
    const a=track.current
    if(!a||(e.pointerId!==a.pointer&&e.pointerId!==a.second?.pointer))return
    track.current=null
    const previous=t.layers.find(s=>s.id===a.current.id)
    if(!previous)return
    const s=a.current
    if(!cancel&&[s.x-previous.x,s.y-previous.y,s.rotate-previous.rotate,s.scale-previous.scale].some(n=>Math.abs(n)>.001))t.update(s)
    else Object.assign(a.node.style,position(previous))
  }
  function key(e:JSX.TargetedKeyboardEvent<HTMLButtonElement>,s:Sticker){
    if(t.active!==s)return
    const n=e.shiftKey?24:5
    switch(e.key){
      case 'ArrowLeft':t.update({...s,x:s.x-n});break
      case 'ArrowRight':t.update({...s,x:s.x+n});break
      case 'ArrowUp':t.update({...s,y:s.y-n});break
      case 'ArrowDown':t.update({...s,y:s.y+n});break
      case 'Delete':case 'Backspace':t.action('delete');break
      case '+':case '=':t.action('larger');break
      case '-':t.action('smaller');break
      case '[':t.update({...s,rotate:s.rotate-5});break
      case ']':t.update({...s,rotate:s.rotate+5});break
      case 'Escape':t.select('');break
      default:return
    }
    e.preventDefault();e.stopPropagation()
  }
  return <div class="sticker-surface" onPointerDown={start} onPointerMove={drag} onPointerUp={e=>end(e)} onPointerCancel={e=>end(e,true)} onLostPointerCapture={e=>end(e,true)}>
    {t.layers.map((s,i)=>{
      const on=s.id===t.active?.id
      const label=design.get(s.kind)!.label
      return <div class={'placed'+(on?' chosen':'')} key={s.id} data-id={s.id} style={position(s)}>
        <button type="button" class="grab" aria-pressed={on} aria-label={'移动'+label+' '+(i+1)} onKeyDown={e=>key(e,s)} onFocus={()=>t.select(s.id)} onClick={()=>t.select(s.id)}>
          <StickerArt s={s} book={t.book} page={page}/>
        </button>
        {on&&<button type="button" class="scale-knob" aria-label="旋转缩放手柄" onKeyDown={e=>key(e,s)} onClick={e=>{if(e.detail===0)t.action('turn')}}><Scaling size={14}/></button>}
      </div>
    })}
  </div>
}
