import {createPDF,defaultPrint} from '../src/print.ts'
import {fontsReady,loadImage,demoURL} from '../src/assets.ts'
import {demoBook} from '../src/demo.ts'
import {templates} from '../src/templates/catalog.ts'
import {paginate} from '../src/templates/paginate.ts'
import {W,H} from '../src/templates/draw.ts'
import {paint} from '../src/templates/render.ts'
import type {Book,Images,Sheet,Rect,Sticker} from '../src/types.ts'
import {designs,plan,dress,overlaps,bounds} from '../src/stickers/model.ts'
import {decal} from '../src/stickers/draw.ts'
import {Pen} from '../src/templates/draw.ts'
import {backup} from '../src/archive.ts'
async function proof(){
  const book=demoBook()
  const images:Images=new Map()
  let stickerNo=0,checkedPairs=0,empty=0
  const nextId=()=>'proof-'+(++stickerNo)
  const get=async (b:Book,s:Sheet,w=840,choices?:string[])=>{
    await Promise.all(s.photos.map(async p=>{
      if(!images.has(p.id))images.set(p.id,await loadImage(demoURL(p.demo!)))
    }))
    const canvas=document.createElement('canvas')
    const avoid:Rect[]=[]
    const boxes=paint(canvas,b,s,images,w,false,avoid)
    if(choices){
      const layers:Sticker[]=[]
      for(const kind of choices){
        const {sticker,area}=plan(kind,nextId(),s,layers,boxes,avoid,true)
        if(!area)layers.push(sticker)
      }
      b.stickers={...b.stickers,[s.key]:layers}
      paint(canvas,b,s,images,w)
    }else{
      const paired=dress(s,[],boxes,nextId,avoid)
      if(!paired.length)empty++
      checkedPairs++
      paired.forEach((v,i)=>{
        if([...avoid,...paired.slice(0,i).map(bounds)].some(r=>overlaps(bounds(v),r)>0))throw Error('Sticker overlap on '+s.key)
      })
    }
    const ids=s.photos.map(photo=>photo.id)
    if(s.kind!=='cover'&&boxes.map(box=>box.id).join(',')!==ids.join(','))throw Error('Missing image '+s.key+' '+s.theme)
    for(const z of boxes){
      if(!(z.w>0&&z.h>0&&z.x>=0&&z.y>=0&&z.x+z.w<=W&&z.y+z.h<=H))throw Error('Out of bounds: '+JSON.stringify(z))
    }
    return canvas
  }
  await fontsReady()
  const decorated:Book={...book,theme:'ticket',cover:true,stickers:{},pageThemes:{
    '2026-12-02-1':'dream','2026-12-03-1':'comic','2026-12-04-1':'weekly','2026-12-05-1':'ticket'
  }}
  const choices=[['seal'],['rail','Cat face'],['Dango','love'],['Maple leaf','Camera'],['Sailboat','dot']]
  const illustrated=async()=>{
    const samples=[]
    for(const [i,s] of paginate(decorated).entries()){
      const c=await get(decorated,s,840,choices[i])
      samples.push(c.toDataURL('image/jpeg',.95).split(',')[1])
    }
    return samples
  }
  const swatch=(i:number)=>{
    const item=designs[i],c=document.createElement('canvas')
    c.width=item.w*2;c.height=item.h*2
    const ctx=c.getContext('2d')!
    ctx.scale(2,2)
    decal(new Pen(ctx,book,paginate(book)[0],images),{id:'',kind:item.kind,scale:1,rotate:0,x:item.w/2,y:item.h/2})
    return c.toDataURL('image/png')
  }
  const make=async(name:string,mode:'sample'|'catalog'|'two'|'stickers'|'archive')=>{
    if(mode==='stickers'||mode==='archive'){
      if(!Object.keys(decorated.stickers!).length)await illustrated()
      if(mode==='archive'){
        const a=document.createElement('a')
        a.href=URL.createObjectURL(await backup(decorated,()=>{}));a.download=name;document.body.append(a);a.click();a.remove()
        return
      }
    }
    const b=mode==='stickers'?decorated:{...book,cover:true}
    const frames=mode==='catalog'?templates.flatMap(t=>paginate(b,t.id).slice(0,2).map(sheet=>({book:b,sheet}))):paginate(b).map(sheet=>({book:b,sheet}))
    const pdf=await createPDF(frames,{...defaultPrint,size:mode==='two'?'two':'a5',margin:mode==='two'?5:0,dpi:mode==='catalog'?150:300})
    const a=document.createElement('a')
    a.href=URL.createObjectURL(pdf);a.download=name;document.body.append(a);a.click();a.remove()
  }
  Object.assign(window,{proof:{get,book,paginate,templates,make,illustrated,swatch,designs,decorated,stats:()=>({checkedPairs,empty})}})
  for(const theme of templates){
    const b={...book,theme:theme.id,cover:true}
    const pages=paginate(b)
    for(const j of [1,0]){
      const canvas=await get(b,pages[j])
      canvas.id=theme.id+'-'+j
      document.body.append(canvas)
    }
  }
  document.body.dataset.ready='1'
}
proof().catch(e=>{document.body.textContent=e.stack;console.error(e)})
