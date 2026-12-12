import {loadImage} from '../assets.ts'
import {newId,writeImage} from '../storage.ts'
import type {Cutout} from '../types.ts'
import type {Point} from './model.ts'

export const shapes={stamp:'邮票',round:'圆片',instant:'拍立得',free:'手剪',original:'原样'}
export type Shape=keyof typeof shapes
export const SIDE=720
export async function imageFromFile(file:File){
  const url=URL.createObjectURL(file)
  try{return await loadImage(url)}finally{URL.revokeObjectURL(url)}
}
// Draw a square local sticker. A custom contour is in the same square coordinates in edit and export.
export function makeCut(canvas:HTMLCanvasElement,im:HTMLImageElement,form:Shape,focus:Point,path:Point[],editing=false){
  canvas.width=canvas.height=SIDE
  const c=canvas.getContext('2d')!
  c.imageSmoothingQuality='high'
  const iw=im.naturalWidth,ih=im.naturalHeight
  function photo(x:number,y:number,w:number,h:number,cover:boolean){
    const k=cover?Math.max(w/iw,h/ih):Math.min(w/iw,h/ih)
    c.save()
    c.beginPath();c.rect(x,y,w,h);c.clip()
    c.drawImage(im,x+(w-iw*k)*(cover?focus.x:.5),y+(h-ih*k)*(cover?focus.y:.5),iw*k,ih*k)
    c.restore()
  }
  c.fillStyle='#fffdf4'
  if(form==='original'){photo(0,0,SIDE,SIDE,false);return}
  if(form==='free'){
    if(editing){c.globalAlpha=path.length>2?.34:1;photo(15,15,690,690,false);c.globalAlpha=1}
    if(path.length>2){
      c.beginPath()
      for(const p of path)c.lineTo(p.x,p.y)
      c.closePath();c.lineJoin='round';c.lineWidth=22;c.strokeStyle='#fffdf6';c.stroke()
      c.clip();photo(15,15,690,690,false)
    }
    return
  }
  if(form==='round'){
    c.beginPath();c.arc(360,360,350,0,Math.PI*2);c.fill()
    c.beginPath();c.arc(360,360,326,0,Math.PI*2);c.clip()
    photo(34,34,652,652,true)
  }else if(form==='instant'){
    c.fillRect(58,13,604,694)
    photo(87,42,546,543,true)
  }else{
    c.fillRect(71,9,578,702)
    c.globalCompositeOperation='destination-out'
    for(let i=0;i<17;i++)for(const x of [70,650]){c.beginPath();c.arc(x,30+41.25*i,13,0,Math.PI*2);c.fill()}
    for(let i=0;i<14;i++)for(const y of [8,712]){c.beginPath();c.arc(92+41.25*i,y,13,0,Math.PI*2);c.fill()}
    c.globalCompositeOperation='source-over'
    c.strokeStyle='#234a57';c.lineWidth=4;c.strokeRect(104,42,512,636)
    photo(120,58,480,604,true)
  }
}

export async function storeCut(blob:Blob):Promise<Cutout>{
  if(blob.size>3*1024**2)throw Error('这张贴纸太大了')
  const header=new Uint8Array(await blob.slice(0,24).arrayBuffer())
  if(header.length!==24||header[0]!==137||header[1]!==80||header[2]!==78||header[3]!==71||
    new DataView(header.buffer).getUint32(16)!==SIDE||new DataView(header.buffer).getUint32(20)!==SIDE)throw Error('自制贴纸格式不正确')
  const im=await imageFromFile(new File([blob],'cut.png',{type:'image/png'}))
  const c=document.createElement('canvas')
  c.width=c.height=144
  const ctx=c.getContext('2d')!
  ctx.drawImage(im,0,0,144,144)
  if(!ctx.getImageData(0,0,144,144).data.some((v,i)=>i%4===3&&v>10))throw Error('没剪到图案，试试重新圈一块')
  const thumb=c.toDataURL('image/png'),id=newId()
  await writeImage(id,blob)
  return {id,thumb}
}
export async function saveCut(im:HTMLImageElement,form:Shape,focus:Point,path:Point[]){
  const canvas=document.createElement('canvas')
  makeCut(canvas,im,form,focus,path)
  const blob=await new Promise<Blob>((ok,fail)=>canvas.toBlob(v=>v?ok(v):fail(Error('无法制作，请换张图试试')),'image/png'))
  return storeCut(blob)
}
