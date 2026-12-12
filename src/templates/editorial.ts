import type {Photo} from '../types.ts'
import {Pen,W,H} from './draw.ts'
import {brief,calendar,pad,dayLabel,weekday} from './paginate.ts'

const portrait=(p:Photo)=>p.height>p.width*1.13
export function press(d:Pen){
  const {page:p,book,t:{ink,accent}}=d,[a,b,c]=p.photos
  d.paper()
  d.rect(48,49,115,46,accent)
  d.text(dayLabel(p),105,72,23,'narrow','#fffdf2',104,'center',2)
  d.text('THE TRAVEL ISSUE',186,74,22,'narrow',ink,303,'left',4)
  d.text(d.date(),790,72,21,'mono',ink,220,'right',1.5)
  d.line(48,110,792,110,ink,3)
  d.text(p.heading,47,181,78,'serif',ink,655,'left',-1)
  d.text(pad(p.day),792,176,72,'italic',accent,88,'right')
  const item=(pic:Photo,x:number,y:number,w:number,h:number,n:number)=>{
    d.photo(pic,x,y,w,h)
    d.text('0'+n,x,y+h+32,23,'narrow',accent,43)
    d.caption(pic,x+45,y+h+33,w-47,{face:'serif',size:21,line:31,limit:w>480?19:12})
  }
  if(c&&portrait(a)){
    item(a,49,250,388,740,1)
    item(b,469,250,322,310,2)
    item(c,469,673,322,317,3)
  }else if(c){
    item(a,49,247,742,390,1)
    item(b,49,741,273,257,2)
    item(c,344,741,447,257,3)
  }else if(b&&!portrait(a)&&!portrait(b)){
    item(a,49,247,742,346,1)
    item(b,49,702,489,291,2)
    d.text('On the',567,761,64,'italic',accent,220)
    d.text('road.',570,829,78,'italic',accent,216)
    d.line(569,903,790,903,ink,1.5)
    d.text(brief(p.date),569,962,38,'roman',ink,206,'left',3)
  }else if(b){
    item(a,49,254,454,portrait(a)?722:472,1)
    d.text('On the',531,326,67,'italic',accent,255)
    d.text('road.',538,389,78,'italic',accent,233)
    d.line(530,458,790,458,ink,1.5)
    item(b,532,513,258,portrait(b)?463:275,2)
  }else item(a,49,249,742,741,1)
  d.line(48,1100,792,1100,ink,2)
  d.text(book.place||book.title,49,1130,20,'serif',ink,345,'left',2)
  d.text('Journey',420,1129,31,'italic',accent,150,'center')
  d.text('VOL. '+pad(p.number),792,1130,19,'narrow',ink,148,'right',2)
}
export function film(d:Pen){
  const {page:p,t:{paper,ink,accent}}=d,[a,b,c]=p.photos
  d.paper()
  d.text('35',51,72,45,'narrow',accent,58)
  d.text('mm',104,80,21,'narrow',accent,49)
  d.line(155,77,329,77,accent,1.8)
  d.text(dayLabel(p),365,76,22,'mono',accent,149,'left',1)
  d.text(calendar(p.date),788,76,22,'mono',accent,268,'right',3)
  d.text(p.heading,49,156,57,'serif',ink,593,'left',2)
  d.text('ROLL  '+pad(p.number),789,172,22,'narrow',ink,165,'right',2)
  const strip=(x:number,y:number,w:number,h:number,pic:Photo,n:number)=>{
    d.rect(x,y,w,h,'#101011',2)
    const holes=Math.floor(h/35)
    for(const u of [x+9,x+w-23]){
      for(let i=0;i<holes;i++)d.rect(u,y+h*(i+.5)/holes-10,14,20,'#d6cbb2',2)
    }
    d.photo(pic,x+33,y+13,w-66,h-26)
    d.rect(x+w-139,y+h-56,105,35,'#151715b8',1)
    d.text(pic.clock||brief(pic.date),x+w-86,y+h-37,19,'mono','#ffae62',95,'center',1.8)
    d.at(x+27,y+h*.57,-90,()=>d.text('A',0,0,11,'mono',paper))
    d.text('▶ '+pad(n),x+2,y+h+30,19,'mono',accent,62)
    d.caption(pic,x+68,y+h+30,w-77,{size:23,face:'pen',line:30,limit:w>450?19:12,placeholder:false})
  }
  if(c&&portrait(a)){
    strip(47,229,378,760,a,1)
    strip(445,229,350,341,b,2);strip(445,662,350,327,c,3)
  }else if(c){
    strip(47,229,746,338,a,1)
    strip(47,668,360,322,b,2);strip(433,668,360,322,c,3)
  }else if(b&&(portrait(a)||portrait(b))){
    const wa=portrait(a)===portrait(b)?363:portrait(a)?335:391
    strip(47,239,wa,portrait(a)?682:381,a,1)
    strip(67+wa,portrait(b)?302:585,726-wa,portrait(b)?682:399,b,2)
    d.text('NEGATIVE   /   02',794,254,18,'mono',accent,281,'right',2)
  }else if(b){
    strip(47,226,746,334,a,1);strip(47,659,746,334,b,2)
  }else strip(47,229,746,757,a,1)
  d.line(48,1093,792,1093,'#867463',1.3,[4,6])
  d.text(d.book.place||d.book.title,48,1127,20,'pen',ink,392,'left',2)
  d.text('END  /  '+pad(p.number),788,1124,19,'mono',accent,224,'right',1.4)
  let offset=479
  for(let i=0;i<31;i++){const w=[1,4,2,6,2,2,5][i%7];d.rect(offset,1113,w,25,accent);offset+=w+2}
}
export function quiet(d:Pen){
  const {page:p,book:b,t:{ink,accent}}=d,[a,c,e]=p.photos
  d.paper()
  d.text('No.',65,83,29,'italic',ink,53)
  d.text(pad(p.day),119,81,41,'roman',ink,80)
  d.line(196,86,318,86,ink,1)
  d.text(d.date(),360,86,19,'roman',ink,225,'left',4)
  d.vertical(p.heading,733,134,46,366,'serif')
  d.rect(709,526,48,56,undefined,3,accent,2.4)
  d.vertical('日记',733,529,19,49,'ink',accent)
  d.vertical(b.place,734,644,20,290,'pen','#5a656a')
  if(c&&!e&&(portrait(a)||portrait(c))){
    d.photo(a,68,148,281,portrait(a)?542:302);d.caption(a,68,portrait(a)?731:493,276,{size:23,face:'serif',line:32})
    d.photo(c,373,portrait(c)?355:610,281,portrait(c)?566:311);d.caption(c,373,961,276,{size:23,face:'serif',line:32})
    d.text('I.',373,284,43,'italic',ink,130)
    d.text('II.',347,906,43,'italic',ink,130,'right')
  }else if(e&&portrait(a)){
    d.photo(a,68,148,319,805);d.caption(a,68,1002,319,{size:23,face:'serif',line:32})
    d.photo(c,416,198,237,311);d.caption(c,416,547,237,{size:21,face:'pen',line:31})
    d.photo(e,416,632,237,321);d.caption(e,416,1002,237,{size:21,face:'pen',line:31})
  }else{
  const mainH=e?446:c?443:754
  d.photo(a,68,148,585,mainH)
  d.caption(a,70,148+mainH+43,577,{size:24,face:'serif',line:36,limit:20})
  if(e){
    d.photo(c,68,722,237,252);d.caption(c,70,1010,234,{size:21,face:'pen',line:31})
    d.photo(e,332,762,321,212);d.caption(e,334,1010,318,{size:21,face:'pen',line:31})
  }else if(c){
    d.photo(c,67,720,586,256);d.caption(c,68,1017,582,{size:23,face:'serif',line:33})
  }
  }
  d.text('Stillness',66,1120,32,'italic','#525958',181,'left',.5)
  d.line(216,1124,681,1124,'#887e73',.8)
  d.text(pad(p.number),746,1120,28,'roman',ink,73,'right',2)
}
export function atlas(d:Pen){
  const {page:p,book,t:{ink,paper}}=d,[a,b,c]=p.photos
  d.paper()
  d.rect(0,0,W,260,ink)
  d.text('PHOTO INDEX',50,63,28,'narrow',paper,355,'left',4)
  d.text(p.heading,46,162,75,'ink',paper,542)
  d.text(pad(p.day),790,126,170,'narrow',paper,172,'right',-3)
  d.rect(54,214,30,6,paper);d.rect(66,202,6,30,paper)
  d.text(brief(p.date)+'    /    星期'+weekday(p.date),102,218,21,'pen',paper,398,'left',2)
  d.text(book.place||calendar(p.date),788,221,22,'pen',paper,265,'right')
  const tab=(pic:Photo,x:number,y:number,w:number,h:number,n:number)=>{
    d.photo(pic,x,y,w,h)
    d.rect(x,y+h-44,62,44,ink)
    d.text(pad(n),x+31,y+h-22,22,'narrow',paper,52,'center',2)
    d.caption(pic,x,y+h+35,w,{size:23,line:31,limit:w>420?17:12})
  }
  if(c){
    tab(a,49,309,438,678,1)
    tab(b,513,309,277,278,2)
    tab(c,513,707,277,280,3)
  }else if(b&&(portrait(a)||portrait(b))){
    const wa=portrait(a)===portrait(b)?358:portrait(a)?314:402
    tab(a,49,307,wa,portrait(a)?675:395,1)
    tab(b,73+wa,portrait(b)?307:590,716-wa,portrait(b)?675:392,2)
  }else if(b){
    tab(a,49,307,740,299,1)
    tab(b,49,706,740,293,2)
  }else tab(a,49,310,740,678,1)
  d.line(49,H-100,790,H-100,ink,3)
  d.text(d.date(),51,H-64,21,'narrow',ink,278,'left',2)
  for(let i=0;i<24;i++)d.line(423+i*9,H-77,423+i*9,H-54,ink,i%6===0?4:1)
  d.text('P. '+pad(p.number),788,H-65,23,'narrow',ink,144,'right',2)
}
