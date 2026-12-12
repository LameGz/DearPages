import {zipSync,unzipSync,strToU8,strFromU8} from 'fflate'
import {templateById,moods} from './templates/catalog.ts'
import {validDate,validRange,validClock,sourceNames} from './dates.ts'
import {getBlob,newId,discardImages} from './storage.ts'
import {demoURL,loadImage} from './assets.ts'
import {prepare} from './photos.ts'
import {restoreStickers,MAX_CUTS} from './stickers/model.ts'
import {storeCut} from './stickers/cuts.ts'
import type {Book,Photo,Cutout} from './types.ts'
import type {Progress} from './print.ts'

export async function backup(book:Book,progress:Progress){
  const files:Record<string,Uint8Array>={}
  // Store an ordinary manifest and normalized photos so the archive stays useful without the app.
  const cuts=book.cuts||[]
  const info={v:2,app:'Shiye',book:{...book,cuts:cuts.map(({id})=>({id})),photos:book.photos.map(({thumb,...p})=>p)}}
  for(const [i,cut] of cuts.entries())files['stickers/'+i+'.png']=new Uint8Array(await (await getBlob(cut.id)).arrayBuffer())
  files['journal.json']=strToU8(JSON.stringify(info,null,2))
  for(let i=0;i<book.photos.length;i++){
    const photo=book.photos[i]
    progress(i,book.photos.length,'打包第 '+(i+1)+' 张照片')
    if(!photo.demo)files['images/'+i+'.jpg']=new Uint8Array(await (await getBlob(photo.id)).arrayBuffer())
  }
  progress(book.photos.length,book.photos.length,'正在生成可编辑的手帐备份')
  const out=zipSync(files,{level:0})
  return new Blob([new Uint8Array(out)],{type:'application/zip'})
}
const txt=(v:unknown,len=200)=>typeof v==='string'?v.slice(0,len):''
const bounded=(v:unknown,min:number,max:number,def:number)=>typeof v==='number'&&isFinite(v)?Math.min(max,Math.max(min,v)):def
const owns=(object:object,k:string)=>Object.prototype.hasOwnProperty.call(object,k)
export async function restoreArchive(file:File,progress:Progress){
  if(file.size>450*1024**2)throw new Error('备份较大，请在电脑上分册处理后再导入')
  let total=0
  const data=unzipSync(new Uint8Array(await file.arrayBuffer()),{filter:(entry)=>{
    if(!/^(journal\.json|images\/\d+\.jpg|stickers\/\d+\.png)$/.test(entry.name))return false
    total+=entry.originalSize
    if(total>520*1024**2||entry.originalSize>64*1024**2)throw new Error('备份超出读取范围')
    return true
  }})
  if(!data['journal.json'])throw new Error('这份文件不含拾页手帐资料')
  const archive=JSON.parse(strFromU8(data['journal.json']))
  const b=archive.book as Book
  if(![1,2].includes(archive.v)||archive.app!=='Shiye'||!b||!Array.isArray(b.photos)||!validRange(b)||!owns(templateById,b.theme)||!b.photos.every(p=>p&&typeof p.id==='string'))throw new Error('备份结构不完整或版本不支持')
  if(b.cuts!==undefined&&(!Array.isArray(b.cuts)||b.cuts.length>MAX_CUTS))throw new Error('自制贴纸清单不正确')
  const photos:Photo[]=[]
  const imported:string[]=[]
  const ids=new Map<string,string>()
  try{
    for(const [i,p] of b.photos.entries()){
      progress(i,b.photos.length,'正在恢复第 '+(i+1)+' 张照片')
      const bytes=data['images/'+i+'.jpg']
      let image:Photo
      if(p.demo&&/^[\w-]{11}$/.test(p.demo)){
        const thumb=demoURL(p.demo)
        const im=await loadImage(thumb)
        image={id:newId(),name:txt(p.name),demo:p.demo,width:im.naturalWidth,height:im.naturalHeight,hash:'',quality:50,exposure:127,thumb} as Photo
      }else{
        if(!bytes||bytes[0]!==255||bytes[1]!==216)throw new Error('备份中缺少第 '+(i+1)+' 张照片')
        const blob=new Blob([new Uint8Array(bytes)],{type:'image/jpeg'})
        const f=new File([blob],txt(p.name),{type:'image/jpeg'})
        image=await prepare(f,{name:f.name,modified:0,taken:0,token:''})
        imported.push(image.id)
      }
      ids.set(p.id,image.id)
      photos.push({...image,caption:txt(p.caption,10000),date:validDate(p.date)?p.date:'',clock:validClock(p.clock)?p.clock:'',
        source:owns(sourceNames,p.source)?p.source:'unknown',x:bounded(p.x,0,1,.5),y:bounded(p.y,0,1,.5),zoom:bounded(p.zoom,1,3,1),
        fit:p.fit==='contain'?'contain':'cover',mood:moods.some(m=>m.id===p.mood)?p.mood:'',selected:!!p.selected,pinned:!!p.pinned})
    }
    const cutIds=new Map<string,string>(),cuts:Cutout[]=[]
    for(const [i,old] of (b.cuts||[]).entries()){
      const bytes=data['stickers/'+i+'.png']
      if(!bytes||typeof old?.id!=='string'||cutIds.has(old.id))throw Error('缺少自制贴纸或编号重复')
      const cut=await storeCut(new Blob([new Uint8Array(bytes)],{type:'image/png'}))
      imported.push(cut.id);cutIds.set(old.id,cut.id);cuts.push(cut)
    }
    const stickers=restoreStickers(b.stickers,ids,cutIds,newId)
    const headings=Object.fromEntries(Object.entries(b.headings||{}).filter(([k])=>validDate(k)).map(([k,v])=>[k,txt(v,80)]))
    const pageThemes=Object.fromEntries(Object.entries(b.pageThemes||{}).filter(([k,v])=>owns(templateById,v)&&/^(?:cover|\d{4}-\d\d-\d\d-\d+|note-[\w-]+-\d+)$/.test(k)).map(([k,v])=>[k.replace(/^note-(.+)-(\d+)$/,(_,id,n)=>'note-'+(ids.get(id)||id)+'-'+n),v]))
    const restored:Book={id:newId(),title:txt(b.title,60)||'恢复的手帐',place:txt(b.place,60),updated:Date.now(),from:b.from,to:b.to,theme:b.theme,photos,
      cuts,stickers,headings,pageThemes,cover:!!b.cover,coverId:ids.get(b.coverId)||'',density:[1,2,3].includes(b.density)?b.density:3}
    return restored
  }catch(error){await discardImages(imported);throw error}
}
