import type {Range} from './dates.ts'
export interface NativeItem{
  token:string
  name:string
  modified:number
  taken:number
  original?:string
}
export interface NativeResult{
  items?:NativeItem[]
  limited?:boolean
  message?:string
  canceled?:boolean
  action?:'backup'|'picked'|'scan'
}
interface ShiyeBridge{
  choose():void
  chooseCut():void
  scan(from:string,to:string):void
  chooseBackup():void
  read(token:string,offset:number):string
  release():void
  beginSave(name:string,mime:string):boolean
  write(chunk:string):boolean
  finishSave():void
  abortSave():void
  original():string
}
declare global{
  interface Window{
    Shiye?:ShiyeBridge
    shiyeIncoming?:(payload:NativeResult)=>void
    shiyeSaved?:(error:string)=>void
    shiyeBack?:()=>boolean
  }
}
export const native=window.Shiye
let resolveIn:((payload:NativeResult)=>void)|undefined
window.shiyeIncoming=payload=>{
  const resolve=resolveIn;resolveIn=undefined
  resolve?.(payload)
}
let resolveSaved:((error:string)=>void)|undefined
window.shiyeSaved=error=>{
  const resolve=resolveSaved;resolveSaved=undefined
  resolve?.(error)
}
export async function pickNative(action:'choose'|'scan'|'backup'|'cut',range:Range){
  if(!native||resolveIn)throw new Error('请先完成上一次选择')
  return await new Promise<NativeResult>(resolve=>{
    resolveIn=resolve
    if(action==='choose')native.choose()
    else if(action==='cut')native.chooseCut()
    else if(action==='scan')native.scan(range.from,range.to)
    else native.chooseBackup()
  })
}
export async function incomingFile(item:NativeItem,backup=false,cut=false){
  const chunks:Uint8Array<ArrayBuffer>[]=[]
  let offset=0
  for(;;){
    const s=native!.read(item.token,offset)
    if(s==='')break
    if(s.startsWith('!'))throw new Error(s.slice(1))
    const raw=atob(s)
    const bytes=new Uint8Array(raw.length)
    for(let j=0;j<bytes.length;j++)bytes[j]=raw.charCodeAt(j)
    chunks.push(bytes);offset+=raw.length
    if(chunks.length%6===0)await new Promise(resolve=>setTimeout(resolve,0))
  }
  if(!backup)item.original=native!.original()
  if(!offset)throw new Error('没有读到文件内容')
  return new File(chunks,item.name,{type:backup?'application/zip':cut?'image/png':'image/jpeg',lastModified:item.modified})
}
function dataPart(b:Blob){
  return new Promise<string>((ok,fail)=>{
    const file=new FileReader()
    file.onload=()=>ok(String(file.result).split(',')[1])
    file.onerror=()=>fail(new Error('写入文件失败'))
    file.readAsDataURL(b)
  })
}
export const safeName=(title:string)=>title.replace(/[\\/:*?"<>|\u0000-\u001f]/g,'_').trim().slice(0,62)||'旅行手帐'
export async function saveFile(blob:Blob,name:string){
  if(!native){
    const url=URL.createObjectURL(blob)
    const a=document.createElement('a')
    a.href=url;a.download=name;document.body.append(a);a.click();a.remove()
    setTimeout(()=>URL.revokeObjectURL(url),60000)
    return true
  }
  if(!native.beginSave(name,blob.type))throw new Error('无法创建文件，请检查手机剩余空间')
  try{
    const chunk=384*1024
    for(let off=0;off<blob.size;off+=chunk){
      if(!native.write(await dataPart(blob.slice(off,off+chunk))))throw new Error('写入失败，请检查手机剩余空间')
    }
    const status=await new Promise<string>(resolve=>{resolveSaved=resolve;native.finishSave()})
    if(status==='cancel')return false
    if(status)throw new Error(status)
    return true
  }catch(error){native.abortSave();throw error}
}
