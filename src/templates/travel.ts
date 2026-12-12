import {Pen,H,W} from './draw.ts'
import {brief,calendar,dayLabel,pad,weekday,yearSpan,lines,shortCaption} from './paginate.ts'
import {flower,shine,plane,stamp} from './ornaments.ts'
import type {Photo} from '../types.ts'

const ivory='#fffef8'
// Paper and small accents adapted from Daydream Room (MIT). No character art is bundled.
const dreamInk={paper:'#faf7f1',card:'#fffdf8',ink:'#221d16',coral:'#ff6a55',mustard:'#f0b23e',indigo:'#4c5bd6',mint:'#47c49a',lilac:'#9b7ede'}
function code(d:Pen,x:number,y:number,w:number,h:number){
  let i=1
  for(let a=0;a<w-5;){
    const bw=[1.5,3,5,2,1,2,2,4,1][(i*7)%9]
    d.rect(x+a,y,bw,h,d.t.ink);a+=bw+(i%3===1?3:1.6);i++
  }
}
function perforate(d:Pen,y:number){
  d.dot(39,y,13,'#ddd2b9')
  d.dot(W-39,y,13,'#ddd2b9')
  d.line(59,y,W-59,y,d.t.ink,1.5,[8,8])
}
function ticketBase(d:Pen){
  const {ink,accent}=d.t
  d.paper(0,'#dfd5bf')
  d.shadow(()=>d.rect(39,41,762,H-82,'#fdf4db',15),8,5,.2)
  d.rect(39,44,762,70,ink,5)
  d.rect(39,112,762,6,accent)
  d.text('LOCAL     EXPRESS',74,79,30,'narrow','#fef4de',454,'left',5)
  d.text('No. '+d.page.date.replaceAll('-','')+'-'+pad(d.page.part),766,79,20,'mono','#fef4de',294,'right',1)
  d.grain(40,45,760,H-100,1.15)
}
function ticketStub(d:Pen,y:number,cover=false){
  const {page:p,t:{ink,accent}}=d
  perforate(d,y)
  d.text(cover?'旅行纪念':dayLabel(p),75,y+47,31,'narrow',ink,185,'left',2)
  d.line(262,y+19,262,y+71,ink,1.8)
  d.text(cover?yearSpan(d.book):calendar(p.date)+'   星期'+weekday(p.date),289,y+47,23,'pen',ink,276)
  code(d,588,y+24,176,46)
  d.text(pad(p.number)+' / '+pad(p.total),761,y-32,17,'mono',accent,103,'right')
}
export function ticket(d:Pen){
  const {page:p,t:{ink,accent},book:b}=d
  const n=p.photos.length
  ticketBase(d)
  d.text(p.heading,74,183,52,'serif',ink,481)
  d.text(p.photos[0].clock||'DAY '+pad(p.day),759,174,46,'narrow',accent,164,'right',1)
  d.line(76,239,748,239,ink,2.1)
  for(const x of [83,743])d.dot(x,239,8,ivory,ink,3.5)
  for(let i=1;i<n;i++)d.dot(83+660*i/n,239,5,ink)
  const row=(photo:Photo,num:number,x:number,y:number,w:number,h:number)=>{
    d.rect(x-4,y-4,w+8,h+8,undefined,0,ink,1.6)
    d.photo(photo,x,y,w,h)
    d.rect(x-2,y+h+19,44,40,ink,4)
    d.text(pad(num),x+20,y+h+38,23,'narrow',ivory,38,'center')
    d.caption(photo,x+58,y+h+34,w-60,{size:w<400?23:25,limit:w<400?11:19,line:28})
  }
  if(n===1)row(p.photos[0],1,79,278,682,592)
  else if(n===2&&p.photos.every(a=>a.height<=a.width)){
    row(p.photos[0],1,79,278,682,245);row(p.photos[1],2,79,625,682,245)
  }else if(n===2){
    row(p.photos[0],1,79,278,327,589);row(p.photos[1],2,434,278,327,589)
  }else if(p.photos[0].height>p.photos[0].width){
    row(p.photos[0],1,79,278,326,589);row(p.photos[1],2,433,278,328,244);row(p.photos[2],3,433,625,328,242)
  }else{
    row(p.photos[0],1,79,278,682,269);row(p.photos[1],2,79,652,329,215);row(p.photos[2],3,432,652,329,215)
  }
  d.text(b.place||b.title,74,1007,22,'pen',ink,526,'left',2)
  ticketStub(d,1040)
}

function dots(d:Pen,x:number,y:number,w:number,h:number,color:string){
  for(let j=0;j<h;j+=12)for(let i=0;i<w;i+=12)d.dot(x+i+(j%24?6:0),y+j,2.7,color)
}
function burst(d:Pen,x:number,y:number,text:string,k=1){
  d.at(x,y,10,()=>{
    d.path('M-90-31L-37-30 -44-60 -8-38 17-66 26-34 69-51 60-19 96-9 68 9 90 36 41 30 36 60 7 37 -25 61 -39 35 -76 52 -68 21 -98 14 -65-4Z','#f9cd42',d.t.ink,5)
    d.text(text,0,1,32,'narrow',d.t.ink,125,'center',1,true)
  },k)
}
function strip(d:Pen,x:number,y:number,w:number,h:number,photo:Photo,num:number){
  const {ink,accent}=d.t
  d.rect(x+7,y+7,w,h,ink)
  d.photo(photo,x,y,w,h)
  d.rect(x,y,w,h,undefined,0,ink,6)
  d.rect(x,y,58,47,num===1?accent:'#ffda55',0,ink,4)
  d.text(pad(num),x+29,y+23,27,'narrow',num===1?ivory:ink,49,'center',1,true)
  if(photo.clock){
    d.rect(x+w-111,y+11,99,36,ink)
    d.text(photo.clock,x+w-61,y+29,20,'mono',ivory,84,'center',1)
  }
  if(photo.caption.trim()){
    const bottom=y+h-15,wide=w>400
    const width=wide?Math.min(486,w-34):w-30
    const start=x+(num===2?w-15-width:15)
    d.rect(start,bottom-80,width,80,ivory,20,ink,3.5)
    d.at(start+width*(num%2?.28:.72),bottom-79,0,()=>d.path('M-17 1L-24-21 11 1',ivory,ink,3.5))
    d.line(start+width*(num%2?.28:.72)-15,bottom-80,start+width*(num%2?.28:.72)+8,bottom-80,ivory,6)
    const limit=wide?16:11
    const single=lines(shortCaption(photo),limit).length===1
    d.caption(photo,start+20,bottom-(single?39:53),width-39,{size:25,limit,line:29})
  }
}
export function comic(d:Pen){
  const {page:p,t:{ink,accent}}=d
  const n=p.photos.length
  d.paper()
  dots(d,44,47,748,104,'#f4ce64')
  d.rect(48,40,204,42,ink)
  d.text('PHOTO   STORY',150,61,23,'narrow',ivory,184,'center',2)
  d.text(p.heading,43,134,68,'ink',ink,566,'left',1)
  burst(d,701,108,'DAY '+pad(p.day),.92)
  if(n===1)strip(d,47,208,738,834,p.photos[0],1)
  else if(n===2){
    if(p.photos.every(a=>a.width<a.height)){
      strip(d,47,208,357,834,p.photos[0],1);strip(d,428,208,357,834,p.photos[1],2)
    }else{
      strip(d,47,208,738,406,p.photos[0],1);strip(d,47,639,738,403,p.photos[1],2)
    }
  }else if(p.photos[0].width<p.photos[0].height){
    strip(d,47,208,361,834,p.photos[0],1);strip(d,433,208,352,405,p.photos[1],2);strip(d,433,638,352,404,p.photos[2],3)
  }else{
    strip(d,47,208,738,376,p.photos[0],1);strip(d,47,609,357,433,p.photos[1],2);strip(d,428,609,357,433,p.photos[2],3)
  }
  d.text(d.date(),52,1096,25,'narrow',accent,200,'left',4)
  d.text(p.number===p.total?'THE  END':'TO BE CONTINUED',784,1096,24,'narrow',ink,360,'right',2,true)
  d.foot(ink,false)
}

function dreamPaper(d:Pen){
  d.paper(0,dreamInk.paper)
  for(let y=22;y<H;y+=26)for(let x=20;x<W;x+=26)d.dot(x,y,1.45,'#c2b6ab70')
  for(let i=0;i<3;i++)d.line(0,64+i*9,38,64+i*9,dreamInk.indigo,3)
}
function postcard(d:Pen,a:Photo,x:number,y:number,w:number,h:number,deg:number,num:number){
  const {card,ink,lilac,coral,mint,mustard}=dreamInk
  d.turn(x+w/2,y+h/2,deg,()=>{
    d.shadow(()=>d.rect(x-13,y-14,w+26,h+100,card,3),15,6,.19)
    d.photo(a,x,y,w,h,0,deg)
    d.caption(a,x+6,y+h+29,w-15,{size:25,limit:w<400?11:20,line:30,color:ink})
    d.tape(x+w*(num%2?.29:.66),y-12,Math.min(w*.52,176),44,num%2?-9:6,[mint,mustard,lilac,coral][num],num===1?'dot':'stripe')
  })
}
export function dream(d:Pen){
  const {page:p}=d
  const {indigo,coral,mustard,ink,lilac}=dreamInk
  const [a,b,c]=p.photos
  dreamPaper(d)
  d.text('Little things',64,70,44,'script',indigo,409)
  d.text(d.date(),777,65,22,'mono',ink,305,'right',2)
  d.path('M63 161Q242 141 500 148',undefined,'#fbd38c',22)
  d.text(p.heading,59,142,62,'ink',ink,533)
  d.at(694,146,7,()=>{
    d.rect(-76,-28,152,56,indigo,26)
    d.text(dayLabel(p),0,0,24,'narrow',ivory,124,'center',3)
  })
  if(!b){
    d.rect(136,225,595,813,'#dcccfb')
    postcard(d,a,110,267,613,686,-3,1)
    flower(d,725,920,1.57,coral,10)
  }else if(!c&&a.width>a.height&&b.width>b.height){
    postcard(d,a,87,252,605,265,-3,1);postcard(d,b,146,693,610,268,3,2)
    flower(d,710,517,1.4,coral,15)
  }else if(!c){
    postcard(d,a,68,248,333,556,-4,1);postcard(d,b,440,407,328,537,4,2)
    flower(d,653,297,1.17,coral,-10)
    d.text('Keep this one.',120,1000,47,'script',indigo,264)
  }else if(a.height>a.width){
    postcard(d,a,70,270,312,581,-4,1);postcard(d,b,431,239,322,259,4,2);postcard(d,c,429,681,315,257,-2,3)
    flower(d,202,1013,1.15,coral,-10)
  }else{
    d.rect(143,220,580,333,'#f9ddbc')
    postcard(d,a,101,247,572,272,-3,1);postcard(d,b,73,692,319,273,3,2);postcard(d,c,452,676,310,265,-4,3)
    flower(d,691,477,1.48,coral,12)
  }
  shine(d,61,625,26,mustard,-13);shine(d,769,602,22,lilac)
  d.foot(indigo,false)
}

function week(d:Pen,y:number){
  const {ink,accent}=d.t
  const date=new Date(d.page.date+'T00:00:00Z')
  const index=(date.getUTCDay()+6)%7
  date.setUTCDate(date.getUTCDate()-index)
  d.line(58,y-52,782,y-52,ink,1.5);d.line(58,y+65,782,y+65,ink,1.5)
  for(let i=0;i<7;i++){
    const x=107+104*i
    if(i===index)d.ellipse(x,y+20,40,34,'#ffe1ad',accent,3.3,-.22)
    d.text(['MON','TUE','WED','THU','FRI','SAT','SUN'][i],x,y-27,18,'narrow',i>4?accent:ink,69,'center',2)
    d.text(pad(date.getUTCDate()),x,y+20,34,'roman',i===index?accent:ink,65,'center')
    date.setUTCDate(date.getUTCDate()+1)
  }
}
export function weekly(d:Pen){
  const {page:p,t:{ink,accent}}=d
  d.paper()
  d.text(brief(p.date),53,94,68,'roman',accent,213)
  d.text('星期'+weekday(p.date),250,102,25,'pen',ink,145,'left',2)
  d.text(p.heading,782,94,40,'serif',ink,387,'right')
  week(d,207)
  const n=p.photos.length,stride=763/n
  d.line(74,330,74,1068,ink,1)
  p.photos.forEach((a,i)=>{
    const y=320+i*stride
    d.dot(74,y+16,10,ivory,accent,4)
    d.text(a.clock||pad(i+1),98,y+16,23,'narrow',accent,85,'left',1)
    if(n===3){
      d.photo(a,180,y,290,215,3)
      d.caption(a,502,y+63,266,{size:24,limit:11,line:38})
      for(let j=0;j<3;j++)d.line(499,y+83+j*38,777,y+83+j*38,'#294a6245',1)
      if(a.mood)d.face(a.mood,742,y+186,23,-6)
    }else{
      d.photo(a,184,y,592,stride-114,3)
      d.caption(a,187,y+stride-84,502,{size:26,limit:18,line:32})
      if(a.mood)d.face(a.mood,749,y+stride-70,25,8)
    }
    if(i<n-1)d.line(176,y+stride-21,782,y+stride-21,'#39576f77',1,[4,6])
  })
  d.text(dayLabel(p),72,1084,19,'narrow',accent,114,'left',2)
  d.foot(ink)
}

export function travelCover(d:Pen){
  const {page:p,book:b,t:{ink,accent}}=d
  const [a,second]=p.photos,dates=yearSpan(b)
  if(p.theme==='ticket'){
    ticketBase(d)
    d.text('旅 行 纪 念 券',73,176,26,'serif',accent,455,'left',4)
    d.text('ONE  WAY',762,176,24,'narrow',ink,227,'right',3)
    d.text(b.title,71,268,74,'serif',ink,684)
    d.photo(a,75,353,690,516)
    d.rect(70,348,700,526,undefined,0,ink,1.4)
    d.text(b.place||'旅途留念',74,938,27,'pen',ink,466,'left',2)
    stamp(d,663,856,1.15,8,true)
    ticketStub(d,1040,true)
  }else if(p.theme==='comic'){
    dots(d,24,26,790,1120,'#f7d163')
    d.rect(47,50,745,1090,'#fff7dd',0,ink,7)
    d.rect(48,51,743,119,ink)
    d.text('PHOTO  COMICS',76,110,61,'narrow',ivory,535,'left',3)
    d.text('VOL. 01',764,110,33,'narrow','#ffce3c',163,'right')
    d.text(b.title,79,257,74,'ink',ink,683)
    d.rect(71,342,702,667,ink)
    d.photo(a,78,349,688,653)
    burst(d,652,377,'GO!',1.11)
    d.text(dates,78,1066,26,'narrow',accent,405,'left',3)
    d.text(b.place||'拾页',758,1066,28,'pen',ink,275,'right')
  }else if(p.theme==='dream'){
    dreamPaper(d)
    d.text('Little things',63,138,113,'script',dreamInk.indigo,639)
    flower(d,710,143,1.57,dreamInk.coral,10)
    d.text(b.title,71,266,73,'ink',dreamInk.ink,690)
    d.turn(391,636,-4,()=>{
      d.shadow(()=>d.rect(82,368,620,613,ivory))
      d.photo(a,99,385,586,498,0,-4)
      d.text(b.place||'My little collection',119,931,32,'pen',dreamInk.ink,382)
      d.tape(249,373,206,57,-7,dreamInk.mint,'dot')
    })
    if(second)d.turn(619,849,8,()=>{
      d.shadow(()=>d.rect(475,708,288,304,'#f7d9b7'))
      d.photo(second,488,721,262,248,0,8);d.tape(633,718,154,44,5,dreamInk.lilac,'stripe')
    })
    d.text(dates,420,1099,25,'pen',ink,591,'center',2)
  }else{
    d.text('Day by Day',54,133,116,'roman',ink,689)
    d.text(dates,61,234,23,'mono',accent,553,'left',2)
    plane(d,702,219,1.1,4)
    week(d,337)
    d.photo(a,60,446,720,482)
    d.text(b.title,55,1007,62,'serif',ink,721)
    d.text(b.place||'日历手记',61,1095,26,'pen',accent,723,'left',3)
  }
}
