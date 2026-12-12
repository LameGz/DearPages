import {createPDF,defaultPrint} from '../src/print.ts'
import {fontsReady,loadImage,demoURL} from '../src/assets.ts'
import {demoBook} from '../src/demo.ts'
import {templates} from '../src/templates/catalog.ts'
import {paginate} from '../src/templates/paginate.ts'
import {W,H} from '../src/templates/draw.ts'
import {paint} from '../src/templates/render.ts'
import type {Book,Images,Sheet} from '../src/types.ts'
async function proof(){
  const book=demoBook()
  const images:Images=new Map()
  const get=async (b:Book,s:Sheet,w=840)=>{
    await Promise.all(s.photos.map(async p=>{
      if(!images.has(p.id))images.set(p.id,await loadImage(demoURL(p.demo!)))
    }))
    const canvas=document.createElement('canvas')
    const boxes=paint(canvas,b,s,images,w)
    const ids=s.photos.map(photo=>photo.id)
    if(s.kind!=='cover'&&boxes.map(box=>box.id).join(',')!==ids.join(','))throw Error('Missing image '+s.key+' '+s.theme)
    for(const z of boxes){
      if(!(z.w>0&&z.h>0&&z.x>=0&&z.y>=0&&z.x+z.w<=W&&z.y+z.h<=H))throw Error('Out of bounds: '+JSON.stringify(z))
    }
    return canvas
  }
  await fontsReady()
  const make=async(name:string,mode:'sample'|'catalog'|'two')=>{
    const b={...book,cover:true}
    const frames=mode==='catalog'?templates.flatMap(t=>paginate(b,t.id).slice(0,2).map(sheet=>({book:b,sheet}))):paginate(b).map(sheet=>({book:b,sheet}))
    const pdf=await createPDF(frames,{...defaultPrint,size:mode==='two'?'two':'a5',margin:mode==='two'?5:0,dpi:mode==='catalog'?150:300})
    const a=document.createElement('a')
    a.href=URL.createObjectURL(pdf);a.download=name;document.body.append(a);a.click();a.remove()
  }
  Object.assign(window,{proof:{get,book,paginate,templates,make}})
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
