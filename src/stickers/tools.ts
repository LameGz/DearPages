import {useRef,useState} from 'preact/hooks'
import type {Book,Box,Rect,Cutout,Sheet,Sticker} from '../types.ts'
import {newId} from '../storage.ts'
import type {Change} from '../panels.tsx'
import {design,replace,constrain,dress,plan,withPage,onPage,MAX_PER_PAGE,type Group} from './model.ts'
export type StickerDialog='stickerText'|'cut'|'layers'
export type StickerTools=ReturnType<typeof useStickers>

export function useStickers(book:Book,page:Sheet|undefined,change:Change,message:(t:string)=>void,open:(t:StickerDialog)=>void){
  const [target,select]=useState('')
  const [group,setGroup]=useState<Group>('票纸')
  const avoid=useRef<Rect[]>([])
  const boxes=useRef<Box[]>([])
  const layers=page?onPage(book,page):[]
  const active=layers.find(s=>s.id===target)
  const count=layers.length
  function full(){
    if(count<MAX_PER_PAGE)return false
    message('本页最多 '+MAX_PER_PAGE+' 张贴纸，请先移走一张')
    return true
  }
  function update(s:Sticker){
    if(page)change(withPage(book,page,replace(layers,constrain({...s,preset:false}))))
  }
  function add(kind:string,cut?:Cutout,keep=false){
    if(!page||full())return
    const s=plan(kind,newId(),page,layers,boxes.current,avoid.current).sticker
    if(cut)s.imageId=cut.id
    change({...withPage(book,page,[...layers,s]),...(cut&&keep?{cuts:[...book.cuts||[],cut]}:{})})
    select(s.id)
  }
  function action(type:'delete'|'up'|'copy'|'smaller'|'larger'|'turn'|'reset'){
    if(!active||!page)return
    const rest=layers.filter(v=>v!==active)
    if(type==='delete'){
      change(withPage(book,page,rest));select('')
    }else if(type==='up'){
      change(withPage(book,page,[...rest,{...active,preset:false}]))
    }else if(type==='copy'){
      if(full())return
      const copy=constrain({...active,preset:false,id:newId(),x:active.x+(active.x>420?-49:49),y:active.y+(active.y>650?-66:66)})
      change(withPage(book,page,[...layers,copy]));select(copy.id)
    }else if(type==='turn')update({...active,rotate:active.rotate+15})
    else if(type==='reset')update({...active,rotate:0,scale:1})
    else update({...active,scale:active.scale*(type==='smaller'?1/1.17:1.17)})
  }
  function arrange(){
    if(!page)return
    const next=dress(page,layers,boxes.current,newId,avoid.current)
    if(!next.some(s=>s.preset)){message('照片周围已经贴满了，可以手动再贴。');return}
    change(withPage(book,page,next));select('')
  }
  function retrieve(key:string,s:Sticker){
    if(!page||full())return false
    const remaining=book.stickers![key].filter(v=>v!==s)
    change({stickers:{...book.stickers,[key]:remaining,[page.key]:[...layers,{...s,preset:false}]}})
    select(s.id);return true
  }
  function removeCut(cut:Cutout){
    if(Object.values(book.stickers||{}).some(layer=>layer.some(s=>s.imageId===cut.id))){
      message('这张贴纸还在使用，请先移除纸上的贴纸。');return
    }
    change({cuts:book.cuts?.filter(c=>c.id!==cut.id)})
  }
  return {book,page,layers,active,count,group,select,setGroup,boxes,avoid,update,add,action,arrange,open,full,message,retrieve,removeCut,
    description:active?design.get(active.kind):undefined}
}
