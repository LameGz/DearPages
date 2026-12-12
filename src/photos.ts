import {parse} from 'exifr'
import {loadImage} from './assets.ts'
import {writeImage,newId} from './storage.ts'
import {metrics} from './curate.ts'
import {capture} from './dates.ts'
import type {Photo} from './types.ts'
import type {NativeItem} from './native.ts'
import {demoURL} from './assets.ts'

export function jpeg(c:HTMLCanvasElement,quality=.94){
  return new Promise<Blob>((ok,fail)=>c.toBlob(blob=>blob?ok(blob):fail(new Error('图像太大，设备内存不足，请选较小尺寸')),'image/jpeg',quality))
}
function drawSize(im:HTMLImageElement,max:number,c:HTMLCanvasElement){
  const k=Math.min(1,max/Math.max(im.naturalWidth,im.naturalHeight))
  c.width=Math.max(1,Math.round(im.naturalWidth*k));c.height=Math.max(1,Math.round(im.naturalHeight*k))
  const ctx=c.getContext('2d',{alpha:false})!
  ctx.fillStyle='#ffffff';ctx.fillRect(0,0,c.width,c.height)
  ctx.imageSmoothingQuality='high'
  ctx.drawImage(im,0,0,c.width,c.height)
}
function thumbnail(im:HTMLImageElement){
  const c=document.createElement('canvas')
  drawSize(im,360,c)
  const thumb=c.toDataURL('image/jpeg',.84)
  c.width=72;c.height=64
  const ctx=c.getContext('2d',{willReadFrequently:true})!
  ctx.drawImage(im,0,0,72,64)
  const result=metrics(ctx.getImageData(0,0,72,64).data)
  c.width=1
  return {...result,thumb}
}
export async function sampleMetrics(p:Photo){
  if(!p.demo||p.hash)return p
  const {thumb,...m}=thumbnail(await loadImage(demoURL(p.demo)))
  return {...p,...m}
}
// Distinguish a second import from a burst. Android's picker may replace the display name.
export const importIdentity=(p:Photo)=>p.digest?
  [p.digest,p.date,p.clock].join('|'):[p.name,p.date,p.clock,p.hash].join('|')
async function fingerprint(image:Blob){
  if(!crypto.subtle)return undefined
  const bytes=await crypto.subtle.digest('SHA-256',await image.arrayBuffer())
  return Array.from(new Uint8Array(bytes),v=>v.toString(16).padStart(2,'0')).join('')
}
export async function prepare(file:File,item?:NativeItem):Promise<Photo>{
  let original:unknown=item?.original
  if(!item){
    try{
      const exif=await parse(file,{pick:['DateTimeOriginal','CreateDate'],reviveValues:false,gps:false})
      original=exif?.DateTimeOriginal||exif?.CreateDate
    }catch{/* Screenshots and some edited photos have no Exif. */}
  }
  const time=capture(file.name,file.lastModified,original,item?.taken)
  const url=URL.createObjectURL(file)
  try{
    const im=await loadImage(url)
    const analysis=thumbnail(im)
    const id=newId()
    let image:Blob=file,width=im.naturalWidth,height=im.naturalHeight
    if(!width||!height)throw new Error('没有读到图片尺寸')
    if(!item){
      const c=document.createElement('canvas')
      drawSize(im,3200,c)
      image=await jpeg(c,.943)
      width=c.width;height=c.height;c.width=1
    }
    const digest=await fingerprint(image)
    await writeImage(id,image)
    return {id,digest,name:file.name,...time,...analysis,width,height,selected:true,pinned:false,caption:'',mood:'',x:.5,y:.5,zoom:1,fit:'cover'}
  }finally{URL.revokeObjectURL(url)}
}
