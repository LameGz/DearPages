import type {Sticker} from '../types.ts'
import {Pen} from '../templates/draw.ts'
import {stamp,shine} from '../templates/ornaments.ts'
import {calendar,pad,brief,weekday,lines} from '../templates/paginate.ts'
import {design} from './model.ts'
import travel from './travel.json'
import food from './food.json'
import nature from './nature.json'

// 24 Microsoft Fluent Emoji (Flat), MIT. See assets/attribution for the source manifest.
const icons:Record<string,string[][]>={...travel,...food,...nature}
const paths=new Map<string,{p:Path2D;color:string;rule:CanvasFillRule}[]>()
const paper='#fffef6',ink='#203c46',red='#c3422b',green='#19635b',gold='#f3b547'
function dieCut(d:Pen,kind:string){
  let pieces=paths.get(kind)
  if(!pieces){
    pieces=icons[kind].map(([data,color,rule])=>({p:new Path2D(data),color,rule:rule==='evenodd'?'evenodd':'nonzero'}))
    paths.set(kind,pieces)
  }
  // Stroke each shape first, then paint all fills so only the outer contour remains.
  d.at(-68,-68,0,()=>{
    const c=d.c
    c.lineJoin='round';c.lineCap='round';c.lineWidth=3.2;c.strokeStyle=paper
    for(const {p} of pieces!)c.stroke(p)
    for(const {p,color,rule} of pieces!){c.fillStyle=color;c.fill(p,rule)}
  },136/32)
}
function written(d:Pen,s:Sticker,y:number,w:number,limit:number,size:number){
  const value=s.text||design.get(s.kind)?.text||''
  const parts=lines(value,limit)
  if(parts.length>2||s.kind==='label')d.text(value,0,y,size,'pen',ink,w,'center')
  else parts.forEach((v,i)=>d.text(v,0,y+(i-(parts.length-1)/2)*33,size,'pen',ink,w,'center'))
}
export function decal(d:Pen,s:Sticker){
  const {kind:k}=s
  const {page:p,book:b}=d
  const date=p.date||b.from,place=b.place||b.title,day=pad(p.day)
  d.at(s.x,s.y,s.rotate,()=>{
    if(k==='cut'){
      const im=d.images.get(s.imageId||'')
      if(im)d.shadow(()=>d.c.drawImage(im,-104,-104,208,208),5,3,.24)
    }else if(Object.prototype.hasOwnProperty.call(icons,k)){
      dieCut(d,k)
    }else if(k==='rail'){
      const shape='M-125-51H125V-10Q105 0 125 10V51H-125V10Q-105 0-125-10Z'
      d.shadow(()=>d.path(shape,'#ffdda3',paper,7),5,3,.21)
      d.rect(-113,-42,226,84,undefined,4,green,2)
      d.line(56,-41,56,41,green,2,[3,4])
      d.text('LOCAL   EXPRESS',-102,-29,13,'narrow',red,146,'left',3)
      d.text(place,-104,-2,26,'serif',green,150)
      d.text(calendar(date),-102,27,16,'mono',green,136,'left',1)
      d.text('DAY',84,-21,13,'narrow',green,41,'center',2)
      d.text(day,84,8,37,'narrow',red,41,'center')
      for(let i=0;i<11;i++)d.line(65+3.5*i,28,65+3.5*i,36,green,i%2?1:2.6)
    }else if(k==='seal'){
      d.shadow(()=>d.dot(0,0,80,'#fffaf0'),5,3,.18)
      d.dot(0,0,72,undefined,red,4);d.dot(0,0,65,undefined,red,1.5)
      d.text('到 此 一 游',0,-35,19,'ink',red,98,'center')
      d.text(calendar(date),0,0,19,'mono',red,122,'center',0,true)
      d.line(-62,-16,62,-16,red,2);d.line(-62,16,62,16,red,2)
      d.text(place,0,35,17,'pen',red,96,'center')
    }else if(k==='stamp'){
      stamp(d,0,0,.94,0,true)
    }else if(k==='day'){
      d.shadow(()=>d.rect(-94,-36,188,72,green,35,paper,5),4,3)
      d.dot(-64,0,16,gold)
      d.text('DAY '+day,16,-11,25,'narrow',paper,118,'center',3)
      d.text(brief(date),16,15,18,'mono',paper,100,'center',3)
    }else if(k==='route'){
      d.shadow(()=>d.path('M-110-46H68L108 0 68 46H-110Z','#bcdedc',paper,6),5,3)
      d.dot(70,0,12,ink);d.dot(70,0,7,paper)
      d.rect(-104,-40,12,80,red)
      d.text('BAGGAGE   '+day,-82,-23,14,'narrow',ink,127,'left',1.5)
      d.line(-82,-10,47,-10,ink,1.3)
      d.text(place,-82,14,23,'pen',ink,130)
    }else if(k==='stub'){
      d.shadow(()=>d.rect(-112,-49,224,98,'#ef9970',5,paper,5),4,3)
      for(const x of [-1,1])for(let i=0;i<6;i++)d.rect(97*x-6,-41+15*i,12,8,'#ffefcf',1)
      d.rect(-84,-41,168,82,undefined,2,ink,1.5)
      d.text('C I N E M A',0,-28,14,'narrow',ink,148,'center',1)
      d.text('ADMIT ONE',0,-3,26,'narrow',ink,148,'center',2)
      d.text(brief(date)+'  '+(p.photos[0]?.clock||'No.'+day),0,23,16,'mono',ink,152,'center')
    }else if(k==='calendar'){
      d.shadow(()=>d.rect(-63,-58,126,126,paper,9),6,3)
      d.rect(-63,-58,126,37,red,6)
      for(const x of [-38,38])d.rect(x-4,-69,8,21,ink,4)
      d.text(date.slice(5,7)+' 月',0,-37,19,'pen',paper,69,'center')
      d.text(date.slice(-2),0,9,55,'narrow',ink,114,'center')
      d.text('星期'+weekday(date),0,50,17,'pen',red,106,'center',2)
    }else if(k==='pin'){
      d.shadow(()=>d.rect(-89,-35,178,70,paper,34),5,2)
      d.at(-57,-3,0,()=>{d.path('M0 25Q-18 6-18-5A18 18 0 1 1 18-5Q18 6 0 25Z',red);d.dot(0,-5,7,paper)})
      d.text(place,18,1,22,'pen',ink,111,'center')
    }else if(k==='memo'){
      d.shadow(()=>d.path('M-109-60L111-63 112 38 80 68-110 64Z','#ffea9d'),7,5)
      d.path('M80 68L78 33 112 38Z','#e7c26e')
      d.tape(-4,-58,88,24,5,'#d68e73','dot')
      for(const y of [2,37])d.line(-95,y,89,y,'#bb812842',1.2)
      written(d,s,-1,196,7,27)
    }else if(k==='talk'){
      d.shadow(()=>d.path('M-36 35C-130 33-131-54-4-55C125-59 133 37 27 36L-14 36Q-34 57-62 57L-36 35Z',paper,'#292130',4),4,3)
      written(d,s,-10,165,6,27)
    }else if(k==='label'){
      d.shadow(()=>d.path('M-116-31L112-34 117-25 112-9 119 9 115 31-117 34-113 13-119-1Z',paper),4,3)
      d.path('M-94 10Q-30 5 99 12',undefined,'#ffce65',14)
      written(d,s,-1,210,10,28)
    }else if(k==='love'||k==='arrow'){
      const line=k==='love'?'M3 62C-40 23-105-22-60-53Q-25-76 0-30Q29-83 61-54C95-22 44 26-6 60Q-21 72-13 60':'M-85-25C-86 44-11 49-2 4C6-25-35-19-24 9C-10 41 48 13 75-31 M29-30L83-41L81 8'
      d.path(line,undefined,paper,16);d.path(line,undefined,red,8)
      if(k==='love')shine(d,68,32,15,gold)
    }else if(k==='stripe'||k==='dot'){
      d.tape(0,0,208,55,0,k==='stripe'?'#efa42f':'#639d89',k)
    }else if(k==='gingham'){
      d.tape(0,0,208,54,0,'#ffc4bd')
      d.alpha(.42,()=>{
        for(let i=-96;i<=96;i+=22)d.line(i,-27,i,27,'#d94649',10)
        for(let i=-19;i<=19;i+=19)d.line(-101,i,101,i,'#d94649',9)
      })
    }
  },s.scale)
}
