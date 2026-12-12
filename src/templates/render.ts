import {decal} from '../stickers/draw.ts'
import {travelCover,ticket,comic,dream,weekly} from './travel.ts'
import {Pen,W,H} from './draw.ts'
import {press,quiet,atlas,film} from './editorial.ts'
import {post,mood,field,scrap} from './handmade.ts'
import {stamp,cancellation,branch,shine,waves,flower,plane,sun} from './ornaments.ts'
import type {Book,Images,Sheet,Box,Theme,Rect} from '../types.ts'
import {pad,yearSpan,dayLabel} from './paginate.ts'

const masters:Record<Theme,(pen:Pen)=>void>={scrap,press,film,post,mood,quiet,field,atlas,ticket,comic,dream,weekly}
function cover(d:Pen){
  const {book:b,page:p,t:{ink,paper,accent}}=d
  const [a,second]=p.photos
  const title=b.title,place=b.place||'旅行手帐',dates=yearSpan(b)
  d.paper(p.theme==='scrap'?32:0,paper,'#75929435')
  if(['dream','weekly','comic','ticket'].includes(p.theme))travelCover(d)
  else if(p.theme==='scrap'){
    d.at(60,76,-3,()=>{
      d.text('Travel Journal',2,0,49,'script',accent,422)
      d.path('M-2 130Q173 120 488 130',undefined,'#f9ce6c',17)
      d.text(title,-2,91,86,'ink',ink,542,'left',2)
    })
    stamp(d,692,151,1.12,9,!!b.demo);cancellation(d,611,208,.71,d.date(),accent,-19)
    const angle=-3
    d.turn(408,624,angle,()=>{
      d.shadow(()=>d.rect(68,294,694,646,'#fffefa'))
      d.photo(a,85,311,660,539,0,angle)
      d.text(place,99,895,31,'pen',ink,371,'left',2)
      if(!second)d.text('Bon voyage!',728,896,39,'script',accent,231,'right')
    })
    d.tape(241,297,212,58,-9,'#ebb440','stripe')
    if(second){
      d.turn(619,841,9,()=>{
        d.shadow(()=>d.rect(465,706,308,296,'#fffefa'))
        d.photo(second,479,720,280,229,0,9)
        d.text(briefMark(b),618,977,23,'script',ink,218,'center',1)
      })
      d.tape(649,712,134,38,14,'#6ba28c','dot')
    }
    plane(d,167,1031,1.12,-12)
    d.text(dates,414,1081,25,'pen',ink,446,'center',2)
    waves(d,665,1065,1.15);shine(d,105,265,21)
  }else if(p.theme==='quiet'){
    d.text('P h o t o g r a p h s',98,119,27,'italic',ink,340)
    d.vertical(title,702,185,49,565,'serif')
    d.photo(a,96,211,511,695)
    d.vertical(place,701,789,21,230,'pen')
    d.text(dates,96,999,22,'roman',ink,466,'left',3)
    d.line(96,1042,605,1042,ink,1)
    d.rect(676,1051,49,50,undefined,1,accent,2)
    d.text('旅',701,1077,29,'ink',accent,40,'center')
  }else if(p.theme==='mood'){
    d.rect(45,42,750,H-84,'#fffefa',41,ink,3)
    d.text('Good to Feel',420,142,62,'script',accent,619,'center')
    d.text(title,420,260,78,'ink',ink,641,'center')
    d.photo(a,102,370,636,539,66)
    d.rect(102,370,636,539,undefined,66,ink,4)
    if(a.mood)d.face(a.mood,680,392,76,13);else sun(d,680,392,1.42)
    flower(d,143,882,1.83)
    d.text(place,420,988,34,'pen',ink,618,'center')
    d.text(dates,420,1068,25,'pen',ink,623,'center',2)
  }else if(p.theme==='field'){
    d.rect(47,48,W-94,H-96,undefined,0,ink,2)
    d.rect(56,57,W-112,H-114,undefined,0,ink,1)
    d.text('FIELD NOTES',420,148,54,'roman',ink,620,'center',8)
    d.text(dates,420,209,22,'mono',accent,555,'center',1)
    d.photo(a,125,287,590,553)
    d.rect(118,280,604,567,undefined,0,ink,1)
    branch(d,655,829,1.45,33);d.tape(623,946,152,41,18,'#d1ad73')
    d.text(title,116,951,63,'serif',ink,427)
    d.text(place,121,1056,23,'pen',accent,555,'left',3)
  }else if(p.theme==='post'){
    d.rect(39,39,W-78,H-78,undefined,0,ink,2)
    d.rect(50,50,W-100,H-100,undefined,0,accent,1.5)
    d.text('POST CARD',91,139,64,'roman',ink,471,'left',4)
    d.text('VIA AIR MAIL',94,210,24,'narrow',accent,380,'left',6)
    stamp(d,664,172,1.04,7);cancellation(d,566,199,1,d.date(),accent,-14)
    d.photo(a,95,311,650,489)
    d.rect(88,304,664,503,undefined,0,ink,1)
    d.text(title,91,902,70,'ink',ink,652)
    d.line(94,960,743,960,ink)
    d.text(place,95,1015,29,'pen',ink,563)
    d.text(dates,95,1083,21,'mono',accent,536)
    plane(d,670,1042,1,-8)
  }else if(p.theme==='film'){
    d.text('35 MM      /      FILM DIARY',54,102,29,'narrow',accent,652,'left',4)
    d.text('01',783,102,40,'narrow',accent,125,'right')
    d.rect(0,207,W,573,'#0d0e0f')
    for(let x=9;x<W;x+=39){d.rect(x,222,23,16,'#e0d6be',2);d.rect(x,749,23,16,'#e0d6be',2)}
    d.photo(a,20,255,800,479)
    d.text(title,55,900,78,'serif',ink,718)
    d.text(place,59,1003,26,'pen',ink,709,'left',4)
    d.line(58,1053,780,1053,accent,1)
    d.text(dates,59,1104,22,'mono',accent,615,'left',1.4)
  }else if(p.theme==='press'){
    d.line(50,60,790,60,ink,4)
    d.text('Voyage',46,163,188,'roman',accent,745,'left',-6)
    d.text('THE   TRAVEL   ISSUE',53,300,23,'narrow',ink,385,'left',4)
    d.text(dates,786,299,19,'mono',ink,363,'right')
    d.photo(a,50,344,740,574)
    d.text(title,47,1000,72,'serif',ink,744)
    d.text(place,51,1100,23,'serif',ink,740,'left',3)
    d.line(50,1134,790,1134,ink,2.4)
  }else{
    d.rect(0,0,W,H,ink)
    d.text('PHOTO',47,133,135,'narrow',paper,568)
    d.text('INDEX',47,277,135,'narrow',paper,552)
    d.text(place,787,256,29,'pen',paper,366,'right')
    d.text(dates,787,319,21,'mono',paper,362,'right')
    d.rect(683,75,101,19,paper);d.rect(724,34,19,101,paper)
    d.photo(a,49,412,742,564)
    d.text(title,50,1074,82,'ink',paper,736)
  }
}
function briefMark(b:Book){return b.from.slice(5).replace('-','.')+'   —   '+b.to.slice(5).replace('-','.')}
function notes(d:Pen){
  const {page:p,t:{ink,accent}}=d,photo=p.photos[0]
  d.paper()
  d.text(dayLabel({...p,part:1})+'   /   '+d.date()+'    '+photo.clock,65,78,22,'pen',accent,514)
  d.text('手记  '+pad(p.part),774,77,23,'pen',ink,197,'right',3)
  d.line(64,115,776,115,ink,1)
  d.photo(photo,66,151,265,215)
  d.text(p.heading,363,208,43,'ink',ink,405)
  d.text(d.book.place||d.book.title,366,283,25,'pen',ink,392)
  if(photo.mood)d.face(photo.mood,742,342,28,-5)
  const rows=p.noteText!.split('\n')
  for(let i=0;i<15;i++){
    const y=428+44*i
    d.line(68,y+23,770,y+23,ink+'40',1)
    d.text(rows[i]||'',69,y,26,'pen',ink,693,'left',1)
  }
  d.foot(ink,false)
}
export function paint(canvas:HTMLCanvasElement,book:Book,page:Sheet,images:Images,width:number,baseOnly=false,protectedAreas?:Rect[]):Box[]{
  const pw=Math.round(width),ph=Math.round(width*H/W)
  canvas.width=pw;canvas.height=ph
  const c=canvas.getContext('2d',{alpha:false})!
  c.setTransform(pw/W,0,0,ph/H,0,0)
  const pen=new Pen(c,book,page,images)
  pen.protectedAreas=protectedAreas
  if(page.kind==='cover')cover(pen)
  else if(page.kind==='notes')notes(pen)
  else masters[page.theme](pen)
  if(!baseOnly)for(const s of book.stickers?.[page.key]||[])decal(pen,s)
  return pen.boxes
}
