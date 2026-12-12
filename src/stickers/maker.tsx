import {useState,useRef,useLayoutEffect} from 'preact/hooks'
import type {JSX} from 'preact'
import {ImagePlus,Scissors} from 'lucide-preact'
import {Modal} from '../ui.tsx'
import {discardImages,imageFor} from '../storage.ts'
import {native,incomingFile,pickNative} from '../native.ts'
import {clip,type Point} from './model.ts'
import {SIDE,imageFromFile,makeCut,saveCut,shapes,type Shape} from './cuts.ts'
import type {StickerTools} from './tools.ts'

const center={x:.5,y:.5}
type Event=JSX.TargetedPointerEvent<HTMLCanvasElement>
function point(e:Event){
  const rect=e.currentTarget.getBoundingClientRect()
  return {x:clip((e.clientX-rect.left)/rect.width*SIDE,13,SIDE-13),y:clip((e.clientY-rect.top)/rect.height*SIDE,13,SIDE-13)}
}
export function Maker({tools:t,close}:{tools:StickerTools;close:()=>void}){
  const [im,setImage]=useState<HTMLImageElement>()
  const [form,setForm]=useState<Shape>('stamp')
  const [error,setError]=useState('')
  const [busy,setBusy]=useState(false)
  const [focus,setFocus]=useState(center)
  const [trace,setTrace]=useState<Point[]>([])
  const canvas=useRef<HTMLCanvasElement>(null)
  const input=useRef<HTMLInputElement>(null)
  const drag=useRef<{id:number;start:Point;focus:Point}|null>(null)
  const live=useRef(true)
  useLayoutEffect(()=>{live.current=true;return ()=>{live.current=false}},[])
  useLayoutEffect(()=>{
    if(im&&canvas.current)makeCut(canvas.current,im,form,focus,trace,true)
  },[im,form,focus,trace])
  async function run(task:()=>Promise<void>){
    if(busy)return
    setBusy(true);setError('')
    try{await task()}catch(e){if(live.current)setError((e as Error).message||'无法制作，请换张图试试')}
    finally{if(live.current)setBusy(false)}
  }
  function load(image:HTMLImageElement,shape:Shape){
    if(!live.current)return
    setImage(image);setFocus(center);setTrace([]);setForm(shape)
  }
  function browse(){
    if(!native){input.current?.click();return}
    run(async()=>{
      try{
        const result=await pickNative('cut',t.book)
        if(result.canceled)return
        if(!result.items?.length)throw Error(result.message||'没有选中图片')
        load(await imageFromFile(await incomingFile(result.items[0],false,true)),'original')
      }finally{native?.release()}
    })
  }
  function begin(e:Event){
    if(busy||!im||form==='original'||drag.current||e.button!==0)return
    e.currentTarget.setPointerCapture(e.pointerId)
    const start=point(e)
    drag.current={start,focus,id:e.pointerId}
    if(form==='free')setTrace([start])
  }
  function move(e:Event){
    const a=drag.current
    if(!im||!a||a.id!==e.pointerId)return
    const p=point(e)
    if(form==='free'){setTrace(prev=>[...prev,p]);return}
    const [w,h]=form==='round'?[652,652]:form==='instant'?[546,543]:[480,604]
    const k=Math.max(w/im.naturalWidth,h/im.naturalHeight)
    const dx=im.naturalWidth*k-w,dy=im.naturalHeight*k-h
    setFocus({x:dx>1?clip(a.focus.x-(p.x-a.start.x)/dx,0,1):.5,y:dy>1?clip(a.focus.y-(p.y-a.start.y)/dy,0,1):.5})
  }
  function finish(){
    if(im)run(async()=>{
      const cut=await saveCut(im,form,focus,trace)
      if(!live.current){await discardImages([cut.id]);return}
      t.add('cut',cut,true);close()
    })
  }
  return <Modal title="做一枚自己的贴纸" close={close} kind="maker-modal"><div class="modal-body form">
    <div class="cut-sources">
      <button class="soft" onClick={browse} disabled={busy}><ImagePlus size={17}/>选一张图</button>
      {t.page?.photos.map((p,i)=><button key={p.id} disabled={busy} aria-label={'使用本页照片 '+(i+1)} onClick={()=>run(async()=>load(await imageFor(p,true),'stamp'))}><img alt="" src={p.thumb}/></button>)}
    </div>
    <input ref={input} type="file" accept="image/png,image/jpeg,image/webp" hidden aria-label="导入贴纸图片" onChange={e=>{
      const file=e.currentTarget.files?.[0];e.currentTarget.value=''
      if(file)run(async()=>load(await imageFromFile(file),'original'))
    }}/>
    {im?<>
      <div class="cut-stage">
        <canvas aria-label="裁剪贴纸" ref={canvas} width={SIDE} height={SIDE} onPointerDown={begin} onPointerMove={move} onLostPointerCapture={()=>{drag.current=null}}/>
      </div>
      <div class="seg cut-shapes">{(Object.keys(shapes) as Shape[]).map(k=><button key={k} disabled={busy} aria-pressed={k===form} onClick={()=>{setFocus(center);setForm(k);setError('')}}>{shapes[k]}</button>)}</div>
      <p class="small">{form==='free'?'用手指圈出想剪下来的部分，松手自动闭合。重画就能重新剪。':form==='original'?'保留完整画面和 PNG 透明背景。':'拖动画面调整取景。贴纸会留在这本手帐里，其他页也能用。'}</p>
    </>:<div class="cut-guide"><Scissors size={35}/><h3>从一张照片开始</h3><p>选本页照片，或从设备导入。剪成邮票、圆片，或沿着轮廓自己剪。</p></div>}
    {error&&<p class="alert" role="alert">{error}</p>}
    <button disabled={busy||!im||form==='free'&&trace.length<3} class="solid block" onClick={finish}>{busy?'正在处理…':'剪好，贴到本页'}</button>
  </div></Modal>
}
