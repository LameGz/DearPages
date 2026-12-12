import type {Photo} from './types.ts'
import type {Range} from './dates.ts'
import {inRange} from './templates/paginate.ts'

export function metrics(data:Uint8ClampedArray,w=72,h=64){
  const gray=new Float32Array(w*h)
  const cells=new Float32Array(72)
  let sum=0,extreme=0,details=0
  for(let i=0;i<w*h;i++){
    const lum=.299*data[i*4]+.587*data[i*4+1]+.114*data[i*4+2]
    gray[i]=lum;sum+=lum
    if(lum<12||lum>245)extreme++
    const cell=Math.floor((i%w)*9/w)+Math.floor(Math.floor(i/w)*8/h)*9
    cells[cell]+=lum
  }
  for(let y=1;y<h-1;y++)for(let x=1;x<w-1;x++){
    const i=y*w+x
    const v=4*gray[i]-gray[i-1]-gray[i+1]-gray[i-w]-gray[i+w]
    details+=Math.min(16000,v*v)
  }
  let hash=''
  for(let y=0;y<8;y++){
    let octet=0
    for(let x=0;x<8;x++)octet=octet*2+Number(cells[y*9+x]>cells[y*9+x+1])
    hash+=octet.toString(16).padStart(2,'0')
  }
  const exposure=Math.round(sum/w/h)
  const sharp=Math.min(1,Math.sqrt(details/((w-2)*(h-2)))/52)
  const light=Math.max(0,1-Math.abs(exposure-127)/145)
  const quality=Math.round(55*sharp+30*light+15*(1-extreme/w/h))
  return {hash,quality,exposure}
}
const bits=[0,1,1,2,1,2,2,3,1,2,2,3,2,3,3,4]
export function hamming(a:string,b:string){
  if(a.length!==16||b.length!==16)return 65
  let distance=0
  for(let i=0;i<16;i++)distance+=bits[parseInt(a[i],16)^parseInt(b[i],16)]
  return distance
}
const time=(p:Photo)=>p.clock?+p.clock.slice(0,2)*60+Number(p.clock.slice(3)):null
export const minuteGap=(p:Photo,q:Photo)=>time(p)===null||time(q)===null?null:Math.abs(time(p)!-time(q)!)
export function similar(p:Photo,q:Photo){
  if(p.date!==q.date||Math.abs(p.exposure-q.exposure)>24)return false
  const dist=hamming(p.hash,q.hash),gap=minuteGap(p,q)
  return dist<=3||dist<=8&&gap!==null&&gap<=12
}
export const sortTime=(a:Photo,b:Photo)=>(a.date||'z').localeCompare(b.date||'z')||a.clock.localeCompare(b.clock)
export function curate(photos:Photo[],range:Range,limit:number){
  const selected=new Set<string>(),reasons:Record<string,string>={}
  const groups=new Map<string,Photo[]>()
  for(const p of photos){
    if(!inRange(p,range))continue
    if(!groups.has(p.date))groups.set(p.date,[])
    groups.get(p.date)!.push(p)
  }
  for(const group of groups.values()){
    const keep=group.filter(p=>p.pinned)
    for(const item of keep)reasons[item.id]='手动保留'
    const left=group.filter(p=>!p.pinned)
    while(left.length&&keep.length<limit){
      let best=-1,score=-Infinity
      for(let i=0;i<left.length;i++){
        const p=left[i]
        if(keep.some(q=>similar(q,p))){reasons[p.id]='相似画面';continue}
        const span=keep.length?Math.min(...keep.map(q=>Math.min(1,(minuteGap(p,q)??40)/150))):0
        const pixels=Math.min(1,Math.sqrt(p.width*p.height)/1500)
        const value=.68*p.quality+span*26+pixels*6
        if(value>score){score=value;best=i}
      }
      if(best<0)break
      const candidate=left.splice(best,1)[0]
      reasons[candidate.id]=keep.length?'兼顾不同时间':'清晰度与曝光'
      keep.push(candidate)
    }
    for(const p of left)reasons[p.id]=keep.some(q=>similar(q,p))?'相似画面':'已达每日张数'
    for(const p of keep)selected.add(p.id)
  }
  return {selected,reasons,photos:photos.map(p=>inRange(p,range)?{...p,selected:selected.has(p.id)}:p)}
}
