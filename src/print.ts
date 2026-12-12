import {PDFDocument,rgb} from 'pdf-lib'
import type {Book,PrintOptions,Sheet,Images} from './types.ts'
import {paint} from './templates/render.ts'
import {pageImages} from './storage.ts'
import {jpeg} from './photos.ts'

export const defaultPrint:PrintOptions={size:'a5',margin:5,dpi:300,marks:true,range:'all'}
export const paperSizes={
  a5:{label:'A5 单页',w:148,h:210,slots:1},
  a4:{label:'A4 单页',w:210,h:297,slots:1},
  two:{label:'A4 双拼',w:297,h:210,slots:2}
}
const pt=(mm:number)=>mm*72/25.4
export function placement(opt:PrintOptions){
  const paper=paperSizes[opt.size]
  const slot=paper.w/paper.slots
  const margin=opt.margin
  const w=Math.min(slot-margin*2,(paper.h-margin*2)*148/210)
  const h=w*210/148
  return {...paper,slot,artW:w,artH:h,x:(slot-w)/2,y:(paper.h-h)/2,pixels:Math.round(w*opt.dpi/25.4)}
}
export interface Frame{book:Book;sheet:Sheet}
export type Progress=(done:number,total:number,label:string)=>void
export async function createPDF(frames:Frame[],opt:PrintOptions,progress:Progress=()=>{},source?:(photos:Sheet['photos'])=>Promise<Images>){
  if(!frames.length)throw new Error('请先选择要放进手帐的照片')
  const doc=await PDFDocument.create()
  doc.setTitle(frames[0].book.title);doc.setCreator('拾页 DearPages');doc.setLanguage('zh-CN')
  const plan=placement(opt)
  const canvas=document.createElement('canvas')
  try{
    for(let i=0;i<frames.length;i++){
      const {book,sheet}=frames[i]
      progress(i,frames.length,'正在排印第 '+(i+1)+' 页')
      await new Promise(resolve=>setTimeout(resolve,4))
      const images=source?await source(sheet.photos):await pageImages(sheet.photos,'full',book.stickers?.[sheet.key])
      paint(canvas,book,sheet,images,plan.pixels)
      const photo=await doc.embedJpg(await (await jpeg(canvas,opt.dpi===300?.94:.91)).arrayBuffer())
      const index=i%plan.slots
      const paper=index===0?doc.addPage([pt(plan.w),pt(plan.h)]):doc.getPage(doc.getPageCount()-1)
      paper.drawImage(photo,{x:pt(plan.x+index*plan.slot),y:pt(plan.y),width:pt(plan.artW),height:pt(plan.artH)})
      if(plan.slots===2&&index===0&&opt.marks){
        // A short guide at the outside edges leaves the fold free of ink.
        for(const y of [0,plan.h-4.5])paper.drawLine({
          start:{x:pt(plan.slot),y:pt(y)},end:{x:pt(plan.slot),y:pt(y+4.5)},thickness:.35,color:rgb(.44,.44,.44)
        })
      }
    }
    progress(frames.length,frames.length,'正在整理 PDF')
    const bytes=await doc.save({useObjectStreams:false})
    return new Blob([new Uint8Array(bytes)],{type:'application/pdf'})
  }finally{canvas.width=canvas.height=1}
}
