import {pad} from './templates/paginate.ts'
import type {TimeSource} from './types.ts'

export interface Range{from:string;to:string}
export interface Capture{date:string;clock:string;source:TimeSource}
export const localDate=(d=new Date())=>[d.getFullYear(),pad(d.getMonth()+1),pad(d.getDate())].join('-')
export const localClock=(d:Date)=>pad(d.getHours())+':'+pad(d.getMinutes())
export function dateParts(y:number,m:number,d:number){
  const t=new Date(y,m-1,d,12)
  return y>=1900&&y<=2199&&t.getFullYear()===y&&t.getMonth()===m-1&&t.getDate()===d?localDate(t):''
}
export const validDate=(s:string)=>/^\d{4}-\d\d-\d\d$/.test(s)&&dateParts(+s.slice(0,4),+s.slice(5,7),+s.slice(8))===s
export const validClock=(s:string)=>/^([01]\d|2[0-3]):[0-5]\d$/.test(s)
export const validRange=(r:Range)=>validDate(r.from)&&validDate(r.to)&&r.from<=r.to
export function addDays(day:string,n:number){
  const t=new Date(day+'T12:00:00')
  t.setDate(t.getDate()+n)
  return localDate(t)
}
function numerals(s:string){
  const digits='零一二三四五六七八九'
  return s.normalize('NFKC').replace(/两/g,'二').replace(/〇/g,'零')
    .replace(/(?<!周|星期|礼拜)[零一二三四五六七八九十]+(?=\s*[年月号日天至到~—–\-])/g,seq=>{
      if(seq.includes('十')){
        const [a,b]=seq.split('十')
        return String((a?digits.indexOf(a):1)*10+(b?digits.indexOf(b):0))
      }
      return Array.from(seq).map(c=>digits.indexOf(c)).join('')
    }).replace(/\s/g,'')
}
export function interpret(text:string,now=new Date()):Range|null{
  const today=localDate(now),year=now.getFullYear()
  const s=numerals(text).replace(/(上上|上|这|本)个?月(?=\d{1,2}(?:号|日|至|到|~|-))/g,(_,offset)=>{
    const month=new Date(year,now.getMonth()-(offset==='上上'?2:offset==='上'?1:0),1,12)
    return month.getFullYear()+'年'+(month.getMonth()+1)+'月'
  })
  const relative=[...s.matchAll(/大前天|前天|昨天|昨日|今天|今日/g)].map(([v])=>addDays(today,v==='大前天'?-3:v==='前天'?-2:/^昨/.test(v)?-1:0))
  if(!/\d[月./-]\d/.test(s)){
    if(relative.length)return relative[0]<=relative[relative.length-1]?{from:relative[0],to:relative[relative.length-1]}:null
    const recent=s.match(/(?:最近|过去|近)(\d{1,3})天/)
    if(recent&&+recent[1]>0)return {from:addDays(today,1-Number(recent[1])),to:today}
    const monday=addDays(today,-((now.getDay()+6)%7))
    const week=s.match(/(上上|上|本|这)(?:周|星期|礼拜)(末|一|二|三|四|五|六|日|天)?(?:到|至|~|-)?(?:(?:周|星期|礼拜)(一|二|三|四|五|六|日|天))?/)
    if(week){
      const w=addDays(monday,week[1]==='上上'?-14:week[1]==='上'?-7:0)
      const index=(str:string)=>'一二三四五六日'.indexOf(str==='天'?'日':str)
      const a=week[2]==='末'?5:week[2]?index(week[2]):0
      const z=week[3]?index(week[3]):week[2]==='末'||!week[2]?6:a
      return z<a?null:{from:addDays(w,a),to:addDays(w,z)}
    }
    return null
  }
  const first=/(?:^|[^\d])(?:(\d{4})[年./-])?(\d{1,2})[月./-](\d{1,2})(?:号|日)?(?!\d)/.exec(s)
  if(!first)return null
  let y=first[1]?+first[1]:year-(s.includes('前年')?2:s.includes('去年')?1:0)
  const m=+first[2],day=+first[3]
  if(!first[1]&&!/今年|去年|前年/.test(s)&&m*100+day>(now.getMonth()+1)*100+now.getDate())y--
  const from=dateParts(y,m,day)
  if(!from)return null
  const tail=s.slice(first.index+first[0].length)
  const ending=tail.match(/^(?:起|开始)?(?:一直)?(?:到|至|~|—+|–+|-+|和|、)(?:(\d{4})[年./-])?(?:(\d{1,2})[月./-])?(\d{1,2})(?:日|号)?(?!\d)/)
    ||tail.match(/^[^\d]{0,24}?(?:(\d{4})[年./-])?(?:(\d{1,2})[月./-])?(\d{1,2})(?:日|号)(?:才|就|再|晚上|早上|下午|上午|中午|凌晨|那天){0,3}(?:回|返|离开|结束|到家)/)
  let to=from
  if(ending){
    const lastMonth=ending[2]?+ending[2]:m
    const lastYear=ending[1]?+ending[1]:y+(lastMonth<m&&m>=10&&lastMonth<=3?1:0)
    to=dateParts(lastYear,lastMonth,+ending[3])
  }else if(/^(?:到|至)(今天|今日|昨天|昨日)/.test(tail)&&relative.length)to=relative[relative.length-1]
  else if(/^(?:起|开始)?(?:一直)?(?:到|至|~|—|–|-)/.test(tail))return null
  else{
    const duration=tail.match(/^(?:起|开始)?[^\d]{0,8}?(\d{1,3})天/)
    if(duration&&+duration[1]>0)to=addDays(from,+duration[1]-1)
  }
  return to&&from<=to?{from,to}:null
}
export function placeFromText(s:string){
  const m=s.replace(/去年/g,'').match(/(?:去了|来到了|去|在|前往|到了)([\u3400-\u9fffA-Za-z·]{1,16}?)(?=旅游|旅行|玩|看海|度假|出差|游玩|散步|,|，|。|！|\s|$)/)
  if(!m||/^(?:了|出|出去|外面|一起|旅游|旅行|游玩|度假|玩|玩了|看海|旅游去|回家)(?:的|了)?$/.test(m[1])||/^(?:年|了|过|年去|日|月)/.test(m[1]))return ''
  return m[1]
}
export function fromStamp(stamp:unknown,source:TimeSource):Capture|null{
  if(typeof stamp!=='string')return null
  const m=stamp.match(/(?:^|\D)((?:19|20|21)\d{2})[:./-]?(\d{2})[:./-]?(\d{2})(?:[ T_-]?(\d{2}):?(\d{2})(?::?\d{2})?)?/)
  if(!m)return null
  const date=dateParts(+m[1],+m[2],+m[3]),time=m[4]+':'+m[5]
  return date?{date,clock:validClock(time)?time:'',source}:null
}
export function capture(name:string,modified:number,exif?:unknown,taken?:number):Capture{
  const embedded=fromStamp(exif,'exif')
  if(embedded)return embedded
  if(taken&&Number.isFinite(taken)&&taken>0){
    const t=new Date(taken)
    if(validDate(localDate(t)))return {date:localDate(t),clock:localClock(t),source:'media'}
  }
  const named=fromStamp(name,'name')
  if(named)return named
  const t=new Date(modified)
  return Number.isFinite(modified)&&modified>0&&validDate(localDate(t))?{date:localDate(t),clock:localClock(t),source:'modified'}:{date:'',clock:'',source:'unknown'}
}
export const sourceNames:Record<TimeSource,string>={exif:'拍摄时间',media:'相册时间',name:'文件名推测',modified:'修改时间 · 待确认',manual:'手动日期',demo:'示例时间',unknown:'日期未知'}
