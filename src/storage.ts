import {openDB,type DBSchema} from 'idb'
import type {Photo,Book,Images,Sticker} from './types.ts'
import {demoBook} from './demo.ts'
import {demoURL,loadImage,fontsReady} from './assets.ts'

// Removed assets stay reachable for undo until the journal is closed or reloaded.
type StoredBook=Book & {detached?:string[]}
interface Store extends DBSchema{
  books:{key:string;value:StoredBook}
  images:{key:string;value:Blob}
  settings:{key:string;value:string}
}
const db=openDB<Store>('shiye-local-1',1,{upgrade(upgradeDb){
  upgradeDb.createObjectStore('books')
  upgradeDb.createObjectStore('images')
  upgradeDb.createObjectStore('settings')
}})
export function newId(){
  const bytes=new Uint8Array(16);crypto.getRandomValues(bytes)
  return Array.from(bytes,i=>i.toString(16).padStart(2,'0')).join('')
}
const restore=(b:Book):Book=>({...b,photos:b.photos.map(p=>p.demo?{...p,thumb:demoURL(p.demo)}:p)})
const snapshot=(b:Book):Book=>({...b,photos:b.photos.map(p=>p.demo?{...p,thumb:''}:p)})
export async function library(){
  const store=await db
  const [list,id]=await Promise.all([store.getAll('books'),store.get('settings','current')])
  for(const b of list)if(b.detached?.length){
    await releaseDetached(b.id)
    delete b.detached
  }
  const books=list.map(restore).sort((a,b)=>b.updated-a.updated)
  if(!books.some(b=>b.demo))books.push(demoBook())
  return {books,current:books.find(b=>b.id===id)||books[0]}
}
export async function saveBook(b:Book){
  const tx=(await db).transaction(['books','settings'],'readwrite')
  const books=tx.objectStore('books'),prior=await books.get(b.id)
  const next:StoredBook=snapshot(b)
  const known=new Set(prior?.detached)
  if(prior)for(const p of prior.photos)if(!p.demo)known.add(p.id)
  for(const p of prior?.cuts||[])known.add(p.id)
  for(const p of b.cuts||[])known.delete(p.id)
  for(const p of b.photos)known.delete(p.id)
  if(known.size)next.detached=Array.from(known)
  await Promise.all([books.put(next,b.id),tx.objectStore('settings').put(b.id,'current'),tx.done])
}
export async function releaseDetached(id:string){
  const tx=(await db).transaction(['books','images'],'readwrite')
  const saved=await tx.objectStore('books').get(id)
  if(saved?.detached?.length){
    const removed=saved.detached
    delete saved.detached
    await Promise.all([tx.objectStore('books').put(saved,id),...removed.map(key=>tx.objectStore('images').delete(key))])
  }
  await tx.done
}
export async function deleteBook(book:Book){
  const tx=(await db).transaction(['books','images'],'readwrite')
  const saved=await tx.objectStore('books').get(book.id)
  const ids=new Set([...(saved?.detached||[]),...book.photos.filter(p=>!p.demo).map(p=>p.id),...(saved?.photos||[]).filter(p=>!p.demo).map(p=>p.id)])
  for(const p of [...book.cuts||[],...saved?.cuts||[]])ids.add(p.id)
  await Promise.all([tx.objectStore('books').delete(book.id),...Array.from(ids,key=>tx.objectStore('images').delete(key)),tx.done])
  clearCache()
}
export async function writeImage(id:string,blob:Blob){await (await db).put('images',blob,id)}
export async function discardImages(ids:string[]){
  if(!ids.length)return
  const tx=(await db).transaction('images','readwrite')
  await Promise.all([...ids.map(id=>tx.store.delete(id)),tx.done])
  clearCache()
}
export async function getBlob(id:string){
  const blob=await (await db).get('images',id)
  if(!blob)throw new Error('未找到手帐中的图片副本，请重新添加这张照片')
  return blob
}
const cache=new Map<string,Promise<HTMLImageElement>>()
const MEM_LIMIT=34_000_000
let pixels=0
const weights=new Map<string,number>()
export function clearCache(){cache.clear();weights.clear();pixels=0}
export async function imageFor(p:Pick<Photo,'id'|'demo'>,full=false){
  const key=p.id+(full?':full':':preview')
  const known=cache.get(key)
  if(known){cache.delete(key);cache.set(key,known);return known}
  const get=async()=>{
    let src=p.demo?demoURL(p.demo):URL.createObjectURL(await getBlob(p.id))
    try{
      let image=await loadImage(src)
      const k=Math.min(1,1200/Math.max(image.naturalHeight,image.naturalWidth))
      if(!full&&k<.86){
        const buffer=document.createElement('canvas')
        buffer.width=Math.round(image.naturalWidth*k);buffer.height=Math.round(image.naturalHeight*k)
        buffer.getContext('2d')!.drawImage(image,0,0,buffer.width,buffer.height)
        image=await loadImage(buffer.toDataURL('image/jpeg',.91))
        buffer.width=1
      }
      const weight=image.naturalWidth*image.naturalHeight
      if(cache.get(key)===request){
        weights.set(key,weight);pixels+=weight
        while((pixels>MEM_LIMIT||cache.size>20)&&cache.size>1){
          const first=cache.keys().next().value!
          pixels-=weights.get(first)||0;weights.delete(first);cache.delete(first)
        }
      }
      return image
    }catch(error){cache.delete(key);throw error}finally{if(!p.demo)URL.revokeObjectURL(src)}
  }
  const request:Promise<HTMLImageElement>=get()
  cache.set(key,request)
  return request
}
export async function pageImages(photos:Photo[],quality:'full'|'preview'|'thumb'='preview',stickers:Sticker[]=[]):Promise<Images>{
  await fontsReady()
  const map:Images=new Map()
  for(const p of photos){
    const im=quality==='thumb'&&!p.demo?await loadImage(p.thumb):await imageFor(p,quality==='full')
    map.set(p.id,im)
  }
  for(const {imageId} of stickers)if(imageId&&!map.has(imageId))map.set(imageId,await imageFor({id:imageId},true))
  return map
}
