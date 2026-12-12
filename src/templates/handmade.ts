import type {Photo} from '../types.ts'
import {Pen,W,H} from './draw.ts'
import {calendar,brief,dayLabel,pad,weekday} from './paginate.ts'
import {stamp,cancellation,shine,plane,sun,waves,flower,branch,gull} from './ornaments.ts'

function instant(d:Pen,p:Photo,x:number,y:number,w:number,h:number,a:number,large=false){
  const gap=large?15:12,note=large?82:79,frame=h+note+gap
  d.turn(x+w/2,y+frame/2,a,()=>{
    d.shadow(()=>d.rect(x,y,w,frame,'#fffefa',1),13,5,.24)
    d.grain(x,y,w,frame,.25)
    d.photo(p,x+gap,y+gap,w-gap*2,h,0,a)
    if(large){
      const off=p.mood?56:0
      if(p.mood)d.face(p.mood,x+40,y+h+gap+42,21,-4)
      d.caption(p,x+21+off,y+gap+h+27,w-132-off,{size:27,line:31,limit:19,placeholder:false})
      d.text(p.clock,x+w-22,y+gap+h+44,25,'script','#8f7254',88,'right',.5)
    }else{
      d.caption(p,x+20,y+h+gap+26,w-40,{size:24,line:30})
    }
  })
}
// Ticket text comes from the trip. No timetable, route or location is invented.
function dayTicket(d:Pen){
  const color='#9d3c25'
  d.at(672,117,8,()=>{
    d.shadow(()=>d.rect(-120,-55,240,110,'#f6d28e',4),8,4,.18)
    d.grain(-119,-55,239,109,.32)
    d.rect(-111,-46,222,92,undefined,2,color,1.5)
    d.line(53,-48,53,49,color,1.3,[4,6])
    for(const j of [-1,1])d.dot(53,j*55,8,d.t.paper)
    d.text('旅 行 纪 念 票',-30,-26,18,'serif',color,132,'center',1)
    d.line(-98,-10,39,-10,color,1)
    d.text(brief(d.page.date),-30,15,31,'narrow',color,139,'center',2)
    d.at(81,0,-90,()=>d.text('DAY '+pad(d.page.day),0,1,18,'narrow',color,79,'center',1))
  })
}
export function scrap(d:Pen){
  const {page:p,book:b}=d,ink=d.t.ink,red=d.t.accent
  const [a,c,e]=p.photos
  const rhythm=(p.day+p.part-2)%4
  const layout=e&&a.height>a.width*1.17?4:rhythm
  d.paper(32,d.t.paper,'#75929435')
  d.at(60,45,-2,()=>{
    d.rect(0,0,120,37,ink,3)
    d.text(dayLabel(p),60,18,21,'narrow','#fff9e4',111,'center',2)
    d.text(d.date()+'   周'+weekday(p.date),139,20,22,'pen',ink,280,'left',1)
    d.path('M2 109 Q198 94 400 113 L388 123 Q162 113 5 130Z','#f9d479b8')
    d.text(p.heading,-3,94,75,'ink',ink,layout===1?458:494,'left',3)
  })
  if(layout===1)dayTicket(d)
  else if(layout===2){
    branch(d,669,151,.88,43)
    d.tape(647,173,125,32,13,'#d8ac68','stripe')
    shine(d,580,115,25,'#e1b151',-12)
  }else{
    if(layout===3){gull(d,571,83,.94,ink,-9);gull(d,612,117,.61,ink,4)}
    else sun(d,591,97,1.08)
    stamp(d,707,122,.93,10,!!(b.demo&&b.place.includes('镰仓')&&layout!==3))
    cancellation(d,645,176,.65,d.date(),red,-11)
  }
  if(e&&layout===1){
    instant(d,a,60,226,339,268,-3)
    instant(d,c,420,245,358,285,2.8)
    d.tape(203,226,140,37,-7,'#86a993','dot')
    d.tape(628,249,155,40,6,'#e6ad49','stripe')
    if(c.mood)d.face(c.mood,765,501,27,8)
    instant(d,e,96,655,660,326,-1.65,true)
    d.tape(227,662,180,40,-11,'#db795e','stripe')
    flower(d,732,658,1.02,'#f4b643',13)
    shine(d,61,858,28);shine(d,81,819,11)
  }else if(e&&layout===2){
    instant(d,a,57,231,390,282,1.9)
    instant(d,c,465,213,307,366,-3.3)
    d.tape(174,226,141,36,-8,'#cf9a58','stripe')
    d.tape(646,220,142,37,9,'#91ad88','dot')
    if(c.mood)d.face(c.mood,769,562,26,8)
    d.at(307,646,-7,()=>{
      d.path('M-132 10 Q-10 30 93 4 L76 -5 M93 4 L82 20',undefined,ink,2.4)
      d.text('little moments',-38,-8,34,'script','#627448',159,'center')
    })
    instant(d,e,93,703,646,276,1.7,true)
    d.tape(172,704,159,40,-12,'#82a08a','dot')
    branch(d,730,900,.91,14)
    d.tape(709,943,110,34,-6,'#e6b871')
  }else if(e&&layout===3){
    instant(d,a,65,222,705,285,-1,true)
    d.tape(245,220,163,42,-10,'#79aaac','stripe')
    instant(d,c,68,635,292,365,2.7)
    instant(d,e,380,689,400,286,-3)
    d.tape(152,634,139,36,-6,'#eac067','dot')
    d.tape(628,688,146,38,13,'#df7a62','stripe')
    if(c.mood)d.face(c.mood,75,957,24,-9)
    plane(d,476,630,.82,-6)
    waves(d,650,1080,1.11,'#287187')
  }else if(e&&layout===4){
    instant(d,a,54,247,346,592,-2.3)
    instant(d,c,416,234,361,285,2.6)
    instant(d,e,416,660,357,298,-2.3)
    d.tape(190,245,158,36,-6,'#e7b04e','stripe')
    d.tape(634,238,140,40,7,'#9bb49a','dot')
    d.tape(646,655,125,37,-7,'#df7a62','stripe')
    if(a.mood)d.face(a.mood,74,821,25,-4)
    plane(d,207,1012,1.12,-9)
    waves(d,280,1039,.85,'#287187')
  }else if(e){
    instant(d,a,69,222,702,363,-1.55,true)
    d.tape(201,220,168,41,-9,'#ecb644','stripe')
    d.tape(751,553,129,35,-65,'#98b6a2','dot')
    const tall=c.height>c.width
    instant(d,c,60,tall?710:739,336,tall?278:249,tall?-3.8:2.5)
    instant(d,e,415,tall?741:714,360,tall?247:274,tall?3.75:-2)
    d.tape(504,tall?735:710,120,37,-9,'#dc745a','dot')
    shine(d,409,710,24,'#e99f28',10);shine(d,391,685,11,'#ea8e29')
    if(c.mood)d.face(c.mood,72,967,28,-15)
    waves(d,665,1090,1.18,'#287187')
  }else if(c){
    const tallA=a.height>a.width,tallB=c.height>c.width
    if(tallA!==tallB){
      if(tallA){
        instant(d,a,88,217,335,365,-3.3)
        instant(d,c,159,697,605,287,2.3,true)
        d.tape(222,212,157,42,-8,'#e9b444','stripe')
        d.tape(572,696,175,39,8,'#88ae9e','dot')
        d.at(581,433,-8,()=>{
          d.text(a.clock||brief(p.date),0,0,54,'script',ink,207,'center',1)
          d.path('M-80 40 Q-39 134 42 86 C93 36 -4 12 14 95 Q26 143 89 150',undefined,'#779b95',2.5)
          plane(d,104,151,.9,14)
        })
        if(a.mood)d.face(a.mood,96,549,27,-3)
        waves(d,66,938,1.12)
      }else{
        instant(d,a,76,224,644,279,-2.1,true)
        instant(d,c,367,625,348,371,3.1)
        d.tape(229,218,147,40,-9,'#efb949','stripe')
        d.tape(579,626,163,42,7,'#90ad9c','dot')
        d.at(211,810,-9,()=>{
          plane(d,-14,-56,1.27,-11)
          d.path('M-36 -39 Q-126 -2 -89 37 C-40 86 -13 -17 -66 3 Q-107 20 -51 76',undefined,'#739f96',2.6)
          d.text(c.clock||brief(p.date),0,112,48,'script',ink,195,'center',1)
          waves(d,-37,152,1.1,'#297679')
        })
        if(c.mood)d.face(c.mood,706,949,25,7)
        shine(d,744,390,32);shine(d,773,349,14)
      }
    }else if(tallA){
      instant(d,a,53,259,354,551,-3.8);instant(d,c,425,310,351,551,3)
      d.tape(242,265,173,47,-12,'#ecb644','stripe')
      d.tape(587,307,170,45,8,'#94b8a6','dot')
      plane(d,395,975,1.35,-12)
      waves(d,622,1041,1.2)
    }else{
      instant(d,a,57,221,651,317,-2.7,true)
      instant(d,c,135,674,643,308,2.4,true)
      d.tape(217,221,166,39,-7,'#ecb644','stripe')
      d.tape(634,670,160,38,7,'#97b3a2','dot')
      shine(d,740,488,30);shine(d,766,451,13)
      plane(d,96,859,.89,-17)
      waves(d,42,925,.82)
    }
  }else{
    const portrait=a.height>a.width
    instant(d,a,portrait?125:74,241,portrait?592:691,portrait?706:633,-2.2,true)
    d.tape(267,233,189,43,-8,'#ecb644','stripe')
    d.tape(portrait?701:746,portrait?903:810,144,40,-63,'#97b3a2','dot')
    waves(d,575,1072,1.5);shine(d,80,374,28)
    plane(d,portrait?75:137,portrait?1004:1024,portrait?.83:1.1,-16)
  }
  d.text(b.place||b.title,60,1122,23,'pen',ink,400,'left',1)
  d.text('Travel Diary',420,1125,32,'script','#bb6545',194,'center')
  d.text(pad(p.number)+'  /  '+pad(p.total),779,1127,18,'mono',ink,130,'right',.5)
}
function edge(d:Pen){
  const c=d.c
  d.scoped(()=>{
    c.beginPath();c.rect(23,23,W-46,H-46);c.rect(37,37,W-74,H-74);c.clip('evenodd')
    for(let x=-H;x<W;x+=38)d.line(x,H,x+H,0,x%76<-38?'#ba4b3b':'#2f6580',17)
  })
}
export function post(d:Pen){
  const p=d.page,[a,b,c]=p.photos,ink=d.t.ink,red=d.t.accent
  d.paper();edge(d)
  d.text('POST CARD',63,90,43,'roman',ink,267,'left',4)
  d.text('旅  行  明  信  片',65,138,20,'serif',red,295,'left',2)
  d.text(dayLabel(p)+'   ·   '+d.date(),467,99,18,'mono',ink,224,'center',.5)
  d.line(353,126,584,126,ink,1.1)
  stamp(d,719,127,.78,5);cancellation(d,634,141,.73,brief(p.date),red,-13)
  if(a.height>a.width||(!c&&b&&b.height>b.width)){
    // Portrait front, with a separate correspondence area below it.
    const frame=(q:Photo,x:number,y:number,w:number,h:number)=>{
      d.rect(x-6,y-6,w+12,h+12,undefined,1,ink,1.4);d.photo(q,x,y,w,h)
    }
    if(c){
      frame(a,70,211,338,510)
      frame(b,437,211,331,187);d.caption(b,437,425,331,{size:21,line:24})
      frame(c,437,481,331,186);d.caption(c,437,693,331,{size:21,line:24})
    }else if(b){
      frame(a,70,211,337,511);frame(b,431,211,337,511)
    }else{
      frame(a,70,211,393,563)
      d.text('TO',506,306,27,'roman',ink,164,'left',5)
      for(let i=0;i<5;i++)d.line(505,394+i*70,762,394+i*70,'#8e8e7b',1.3)
      d.text(d.book.title,507,364,28,'pen',ink,243)
      plane(d,650,731,1,5)
    }
    d.line(418,803,418,1053,ink,1.4)
    d.text(p.heading,70,825,40,'ink',ink,320)
    d.text('Dear future me,',70,890,34,'script',red,310)
    for(let i=0;i<3;i++){
      d.line(70,924+i*49,387,924+i*49,'#879283',1.2)
      d.line(446,924+i*49,769,924+i*49,'#879283',1.2)
    }
    d.caption(a,70,951,314,{size:24,line:49})
    if(b&&!c)d.caption(b,447,951,318,{size:24,line:49})
    else d.text(d.book.place||d.date(),448,954,26,'pen',ink,313)
    if(a.mood)d.face(a.mood,733,849,31,9)
  }else{
  d.rect(63,208,714,419,undefined,1,ink,1.6)
  d.photo(a,71,216,698,403)
  d.line(416,662,416,1081,ink,1.4)
  d.text(p.heading,67,695,42,'ink',ink,324)
  d.text('Dear future me,',66,769,35,'script',red,310)
  for(let i=0;i<6;i++)d.line(68,810+i*46,383,810+i*46,'#879283',1)
  d.caption(a,70,839,312,{size:25,line:46})
  if(a.mood)d.face(a.mood,105,987,28,7)
  d.text(d.book.place||d.date(),380,1010,22,'pen',ink,229,'right')
  if(c){
    d.photo(b,449,665,320,134)
    d.caption(b,449,823,320,{size:22,line:26})
    d.photo(c,449,881,320,134)
    d.caption(c,449,1038,320,{size:22,line:26})
  }else if(b){
    d.photo(b,449,666,320,315)
    d.caption(b,449,1016,320,{size:24,line:34})
  }else{
    d.text('TO',451,683,24,'roman',ink,70,'left',3)
    for(let i=0;i<4;i++)d.line(449,764+i*65,770,764+i*65,'#8e8e7b',1.2)
    d.text(d.book.title,455,736,28,'serif',ink,295)
    plane(d,678,1009,.8,7)
  }
  }
  d.rect(66,1083,141,40,undefined,0,red,2)
  d.text('PAR AVION',136,1103,18,'narrow',red,135,'center',2)
  d.text(calendar(p.date),357,1105,21,'mono',ink,260,'center',1)
  d.text(pad(p.number)+' / '+pad(p.total),769,1105,19,'mono',ink,160,'right',1)
}
export function mood(d:Pen){
  const {page:p,t:{ink}}=d,[a,b,c]=p.photos
  d.paper()
  d.rect(37,42,W-74,H-84,'#fffef9',35,ink,2.5)
  for(let x=86;x<W-64;x+=56){
    d.dot(x,70,8.5,'#f4eacd',ink,1.6)
    d.line(x,31,x,70,ink,10);d.line(x-1,31,x-1,69,'#f6af63',6)
  }
  const start=new Date(p.date+'T00:00:00Z').getUTCDay()
  d.text(brief(p.date).replace('.',' / '),77,147,47,'narrow',ink,177)
  d.text('星期'+weekday(p.date),83,201,24,'pen',ink,147,'left',3)
  for(let i=0;i<7;i++){
    const x=302+i*48
    if(i===start)d.dot(x,160,21,'#ffcf55')
    d.text('日一二三四五六'[i],x,161,23,'pen',ink,32,'center')
  }
  if(a.mood)d.face(a.mood,702,172,60,9);else sun(d,702,172,1.15)
  shine(d,632,118,15,'#ea7e53');shine(d,759,232,14)
  d.text(p.heading,79,268,57,'ink',ink,609,'left',2)
  d.path('M74 305Q222 298 401 305',undefined,'#ef9e81',6)
  const item=(pic:Photo,x:number,y:number,w:number,h:number,index:number)=>{
    d.rect(x+5,y+6,w,h,'#e8d8af',22)
    d.photo(pic,x,y,w,h,22)
    d.rect(x,y,w,h,undefined,22,ink,2.8)
    if(index>0&&pic.mood)d.face(pic.mood,x+w-18,y+h-10,28,12)
    const tag=pic.clock||pad(index+1)
    d.rect(x+15,y+17,89,37,'#fff9e4',18,ink,1.9)
    d.text(tag,x+59,y+36,21,'pen',ink,75,'center')
    d.caption(pic,x+5,y+h+38,w-10,{size:26,line:33,limit:w>500?19:12,placeholder:false})
  }
  if(c&&a.height>a.width){
    item(a,79,340,316,630,0);item(b,426,340,335,254,1);item(c,426,710,335,260,2)
  }else if(c){item(a,79,340,682,280,0);item(b,79,728,324,242,1);item(c,437,728,324,242,2)}
  else if(b&&(a.height>a.width||b.height>b.width)){
    item(a,79,352,324,a.height>a.width?550:334,0);item(b,437,b.height>b.width?402:558,324,b.height>b.width?550:368,1)
  }
  else if(b){item(a,79,337,682,260,0);item(b,79,708,682,264,1)}
  else item(a,79,333,682,624,0)
  flower(d,741,346,1.06,'#ff9877',-9)
  d.line(74,1079,765,1079,'#b5a48b',1.5,[5,7])
  d.text(dayLabel(p)+'   /   '+(d.book.place||d.date()),78,1111,21,'pen',ink,462)
  d.text('p. '+pad(p.number),756,1110,25,'script',ink,123,'right')
}
export function field(d:Pen){
  const {page:p,book,t:{ink,accent}}=d,[a,b,c]=p.photos
  d.paper()
  d.rect(40,40,W-80,H-80,undefined,0,ink,1.4)
  d.rect(48,48,W-96,H-96,undefined,0,ink,.8)
  d.text('FIELD NOTES',78,102,47,'roman',ink,454,'left',4)
  d.line(78,140,594,140,ink,1)
  d.text(p.heading,76,193,48,'serif',ink,486,'left',2)
  d.text(dayLabel(p)+'      '+d.date(),80,253,20,'mono',accent,455,'left',1)
  branch(d,673,177,.95,32);d.tape(650,243,107,31,-12,'#d6b479')
  const fig=(pic:Photo,x:number,y:number,w:number,h:number,i:number)=>{
    d.rect(x-5,y-5,w+10,h+10,undefined,0,ink,.9)
    d.photo(pic,x,y,w,h)
    d.text('Fig. '+pad(i),x,y+h+34,22,'italic',accent,70)
    d.line(x+80,y+h+35,x+w,y+h+35,'#8f9977',1,[2,5])
    d.caption(pic,x,y+h+70,w,{line:30,size:24,limit:w>480?19:12})
  }
  if(c){
    fig(a,84,306,397,596,1)
    fig(b,521,306,234,219,2);fig(c,521,687,234,215,3)
  }else if(b&&(a.height>a.width||b.height>b.width)){
    fig(a,84,306,319,a.height>a.width?570:308,1);fig(b,436,b.height>b.width?351:542,319,b.height>b.width?570:358,2)
  }else if(b){
    fig(a,84,305,671,237,1);fig(b,84,690,671,235,2)
  }else fig(a,84,306,671,613,1)
  d.line(76,1066,764,1066,ink,1)
  d.text(book.place||book.title,80,1104,22,'pen',ink,450)
  d.text('Nº '+pad(p.number)+'   /   '+pad(p.total),759,1106,19,'mono',ink,213,'right')
}
