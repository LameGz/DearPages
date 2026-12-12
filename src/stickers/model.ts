import type {Book,Box,Rect,Sheet,Sticker,Theme} from '../types.ts'
import {W,H} from '../templates/draw.ts'

export const groups=['票纸','手作','旅行','美食','自然','自制'] as const
export type Group=typeof groups[number]
export type Design={kind:string;label:string;group:Group;w:number;h:number;text?:string}
function series(group:Group,items:[string,string,number?,number?,string?][]):Design[]{
  return items.map(([kind,label,w=148,h=w,text])=>({kind,label,w,h,group,text}))
}
export const designs:Design[]=[
  ...series('票纸',[
    ['rail','旅行车票',260,112],['seal','到此一游',166],['stamp','海岸邮票',146,174],['day','日期签',195,78],
    ['route','行李吊牌',228,104],['stub','电影票',232,105],['calendar','日历页',140,148],['pin','地点标记',188,84]
  ]),
  ...series('手作',[
    ['memo','手写便签',236,149,'今天真好'],['talk','对白气泡',216,128,'出发啦！'],['label','手写字条',244,78,'想记住这一刻'],['love','爱心圈',174,146],
    ['arrow','弯箭头',192,103],['stripe','条纹胶带',213,62],['gingham','格子胶带',213,62],['dot','点点胶带',213,62]
  ]),
  ...series('旅行',[
    ['Tram','电车'],['Camera','相机'],['Airplane','飞机'],['Sailboat','帆船'],
    ['Luggage','行李箱'],['Bicycle','自行车'],['Ferris wheel','摩天轮'],['Passenger ship','轮船']
  ]),
  ...series('美食',[
    ['Hot beverage','咖啡'],['Dango','团子'],['Croissant','可颂'],['Rice ball','饭团'],
    ['Soft ice cream','冰淇淋'],['Strawberry','草莓'],['Shortcake','蛋糕'],['Fish cake with swirl','鱼板']
  ]),
  ...series('自然',[
    ['Cherry blossom','樱花'],['Cat face','小猫'],['Spiral shell','海螺'],['Water wave','海浪'],
    ['Maple leaf','枫叶'],['Sunflower','向日葵'],['Paw prints','脚印'],['Four leaf clover','四叶草']
  ]),
  ...series('自制',[['cut','自制贴纸',209]])
]
export const design=new Map(designs.map(item=>[item.kind,item]))
export const MAX_PER_PAGE=24
export const MAX_CUTS=40
export const clip=(n:number,lo:number,hi:number)=>Math.max(lo,Math.min(hi,n))
const real=(n:number,def:number)=>Number.isFinite(n)?n:def
export const angle=(v:number)=>((v+180)%360+360)%360-180
export const radians=Math.PI/180
export const onPage=(b:Book,p:Sheet)=>b.stickers?.[p.key]||[]
export function withPage(b:Book,p:Sheet,layers:Sticker[]):Partial<Book>{
  return {stickers:{...b.stickers,[p.key]:layers}}
}
// Dimensions are independent of device pixels. Bound all four rotated corners to the paper.
export function constrain(s:Sticker):Sticker{
  const {w,h}=design.get(s.kind)!
  const rotate=angle(real(s.rotate,0))
  const scale=clip(real(s.scale,1),.44,2.5)
  const c=Math.abs(Math.cos(rotate*radians)),q=Math.abs(Math.sin(rotate*radians))
  const dx=(w*c+h*q)*scale/2+5,dy=(w*q+h*c)*scale/2+5
  return {...s,rotate,scale,x:clip(real(s.x,W/2),dx,W-dx),y:clip(real(s.y,H/2),dy,H-dy)}
}
export type Point={x:number;y:number}
// Port of the handle math in yeliudev/LemonJournal, client/components/sticker/sticker.js (MIT).
// Keep the initial vector fixed throughout a drag to prevent incremental rotation drift.
export function transform(s:Sticker,before:Point,after:Point,handle:boolean){
  if(!handle)return constrain({...s,x:s.x+after.x-before.x,y:s.y+after.y-before.y})
  const x0=before.x-s.x,y0=before.y-s.y,x1=after.x-s.x,y1=after.y-s.y
  const distanceBefore=Math.hypot(x0,y0),distanceAfter=Math.hypot(x1,y1)
  if(distanceBefore<1||distanceAfter<1)return s
  const angleBefore=Math.atan2(y0,x0)/radians,angleAfter=Math.atan2(y1,x1)/radians
  return constrain({...s,scale:distanceAfter/distanceBefore*s.scale,rotate:angleAfter-angleBefore+s.rotate})
}
export function replace(layers:Sticker[],s:Sticker){
  return layers.map(item=>item.id===s.id?s:item)
}
const taste:Record<Theme,[string,string]>={
  ticket:['Tram','stripe'],comic:['talk','arrow'],weekly:['pin','dot'],dream:['Cat face','gingham'],
  scrap:['rail','Spiral shell'],press:['seal','Camera'],post:['day','Cherry blossom'],film:['stub','love'],
  atlas:['Airplane','day'],mood:['Sunflower','talk'],field:['Maple leaf','route'],quiet:['seal','Four leaf clover']
}
const alternatives=[['stamp','Sailboat'],['Camera','dot'],['Dango','memo'],['Water wave','day'],['Four leaf clover','stripe']]
// Pin to a printed photo corner rather than a fixed viewport coordinate. The first pair follows the page theme.
export function place(kind:string,id:string,order:number,boxes:Box[],page:Sheet,small=false):Sticker{
  const item=design.get(kind)!
  const box=boxes[order%Math.max(1,boxes.length)]||{x:84,y:212,w:672,h:694}
  const right=order%4===0||order%4===3
  const bottom=order%4>1&&page.kind!=='notes'
  const scale=small?(item.w>200?.78:.72):1
  const x=box.x+(right?box.w:0)+(right?-1:1)*item.w*scale*.25
  const y=box.y+(bottom?box.h:0)+(bottom?-1:1)*item.h*scale*(page.kind==='notes'?.55:.24)
  return constrain({id,kind,x,y,scale,rotate:[9,-8,6,-12][order%4],...(item.text?{text:item.text}:{})})
}
export function bounds(s:Sticker):Rect{
  const item=design.get(s.kind)!
  const c=Math.abs(Math.cos(s.rotate*radians)),q=Math.abs(Math.sin(s.rotate*radians))
  const w=(item.w*c+item.h*q)*s.scale,h=(item.w*q+item.h*c)*s.scale
  return {x:s.x-w/2,y:s.y-h/2,w,h}
}
export function overlaps(a:Rect,b:Rect){
  return Math.max(0,Math.min(a.x+a.w,b.x+b.w)-Math.max(a.x,b.x))*
         Math.max(0,Math.min(a.y+a.h,b.y+b.h)-Math.max(a.y,b.y))
}
// Search alternate positions along photo edges before trying a small free area of paper.
// The rendering engine supplies the actual transformed text/tape bounds for this exact page.
export function plan(kind:string,id:string,page:Sheet,layers:Sticker[],boxes:Box[],avoid:Rect[],auto=false){
  const taken=layers.map(bounds)
  const n=layers.length
  let best=place(kind,id,n,boxes,page,auto),area=Infinity
  const consider=(item:Sticker)=>{
    const s=constrain(item)
    const b=bounds(s)
    const hits=avoid.reduce((v,z)=>v+overlaps(z,b),0)*3+taken.reduce((v,z)=>v+overlaps(z,b),0)
    if(hits<area){best=s;area=hits}
    return !area
  }
  const pool=Array.from({length:Math.max(4,boxes.length*4)},(_,i)=>place(kind,id,(n+i)%12,boxes,page,auto))
  for(const factor of auto?[1,.81]:[1,.86]){
    for(const [dx,dy] of [[0,0],[0,56],[0,-55],[0,112],[93,0],[-93,0],[0,-110]]){
      for(const s of pool)if(consider({...s,scale:s.scale*factor,x:s.x+dx,y:s.y+dy}))return {sticker:best,area}
    }
  }
  for(let y=150;y<1100;y+=78)for(const x of [107,731,222,610,417])
    if(consider({...pool[0],x,y,scale:pool[0].scale*.79}))return {sticker:best,area}
  return {sticker:best,area}
}
export function dress(page:Sheet,layers:Sticker[],boxes:Box[],id:()=>string,avoid:Rect[]=[]){
  const manual=layers.filter(v=>!v.preset)
  const options=[taste[page.theme],...alternatives]
  const last=layers.find(v=>v.preset)
  const kinds=options[(options.findIndex(x=>x[0]===last?.kind)+1)%options.length]
  const result=manual.slice()
  for(const kind of kinds){
    if(result.length>=MAX_PER_PAGE)break
    const {sticker,area}=plan(kind,id(),page,result,boxes,avoid,true)
    if(area===0)result.push({...sticker,preset:true})
  }
  return result
}

export function restoreStickers(value:unknown,photoIds:Map<string,string>,cuts:Map<string,string>,newId:()=>string){
  const output:Record<string,Sticker[]>={}
  if(value===undefined)return output
  if(!value||typeof value!=='object'||Array.isArray(value))throw Error('贴纸页数据损坏')
  for(const [key,list] of Object.entries(value)){
    if(!/^(?:cover|\d{4}-\d\d-\d\d-\d{1,8}|note-[\w-]{1,120}-\d{1,8})$/.test(key)||!Array.isArray(list)||list.length>MAX_PER_PAGE)throw Error('无法识别贴纸页')
    const dest=key.replace(/^note-(.+)-(\d+)$/,(_,id,n)=>'note-'+(photoIds.get(id)||id)+'-'+n)
    output[dest]=list.map(s=>{
      const item=design.get(s?.kind)
      if(!item)throw Error('含有此版本不支持的贴纸，请更新拾页后再导入')
      const sticker:Sticker={id:newId(),kind:item.kind,x:s.x,y:s.y,scale:s.scale,rotate:s.rotate}
      if(item.text)sticker.text=typeof s.text==='string'?s.text.slice(0,48):item.text
      if(item.kind==='cut'){
        sticker.imageId=cuts.get(s.imageId)
        if(!sticker.imageId)throw Error('缺少自制贴纸')
      }
      if(s.preset===true)sticker.preset=true
      return constrain(sticker)
    })
  }
  return output
}
