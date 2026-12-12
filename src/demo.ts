import type {Book,Photo,Mood} from './types.ts'
import {demoURL} from './assets.ts'
import {templates} from './templates/catalog.ts'
import credits from '../assets/photos/credits.json'

// This is a fictional trip for exploring the templates. Dates and memories are examples.
const rows:[number,string,number,number,Mood,string,number?,number?][]=[
  [2,'09:16',1800,1202,'sun','一下车，海就在那里。',.51,.5],
  [2,'10:42',1800,2700,'wow','等一班绿色的电车。',.7,.51],
  [2,'14:28',1800,1193,'calm','鞋里进了半个海滩的沙。'],
  [3,'10:05',1600,1067,'calm','走错的小巷，倒是很喜欢。'],
  [3,'14:16',1440,961,'love','团子一人一串，刚刚好。'],
  [3,'17:12',1800,1343,'sun','回去的时候，车窗都亮了。'],
  [4,'08:50',1440,960,'calm','台阶上只听见扫落叶的声音。'],
  [4,'10:27',1440,2160,'wow','抬头，正好一小片蓝。',.48,.23],
  [4,'15:21',1800,1200,'tired','走了两万步，还不想坐车。'],
  [5,'09:28',1440,960,'sun','风大得快把帽子吹走了。'],
  [5,'16:04',1600,2400,'wow','冬天也有人等着下一道浪。',.5,.67],
  [5,'16:40',1800,1200,'love','最后这段路，走得格外慢。'],
  [3,'11:10',1600,1067,'sun','拐过街口又闻见烤饼香。'],
  [5,'10:10',1600,2400,'calm','脚印很快就被海水抹平。',.5,.72],
  [5,'16:45',1800,1192,'love','日落的最后一分钟。']
]
export function demoBook():Book{
  const photos:Photo[]=rows.map<Photo>(([day,clock,width,height,mood,caption,x=.5,y=.5],i)=>{
    const demo=credits[i].file
    return {id:'demo-'+demo,name:credits[i].author+'.jpg',date:'2026-12-0'+day,clock,width,height,mood,caption,x,y,
      source:'demo',hash:'',quality:70+i%3*5,exposure:130,fit:'cover',zoom:1,selected:i<12,pinned:false,demo,thumb:demoURL(demo)}
  }).sort((a,b)=>(a.date+a.clock).localeCompare(b.date+b.clock))
  return {id:'sample',title:'镰仓，去看海',place:'镰仓 · 江之岛',from:'2026-12-02',to:'2026-12-05',theme:templates[0].id,
    photos,cover:false,coverId:'demo-cdVJkgjkHvA',demo:true,density:3,headings:{'2026-12-03':'沿着小巷找甜食','2026-12-04':'山门里的早晨','2026-12-05':'在海边多待一会儿'},pageThemes:{},updated:0}
}
