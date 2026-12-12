import type {Book,Sheet,Photo,Theme} from '../types.ts'
import {templateById} from './catalog.ts'

export const pad=(v:number)=>String(v).padStart(2,'0')
export function dayDistance(from:string,to:string){
  return Math.round((Date.parse(to+'T00:00:00Z')-Date.parse(from+'T00:00:00Z'))/86400000)
}
export const inRange=(p:Photo,b:Pick<Book,'from'|'to'>)=>!!p.date&&p.date>=b.from&&p.date<=b.to
export const picked=(b:Book)=>b.photos.filter(p=>p.selected&&inRange(p,b))
export const calendar=(date:string)=>date.replaceAll('-','.')
export const brief=(date:string)=>calendar(date.slice(5))
export const weekday=(date:string)=>'日一二三四五六'[new Date(date+'T00:00:00Z').getUTCDay()]
export const yearSpan=(b:Book)=>calendar(b.from)+(b.to===b.from?'':'  —  '+(b.to.slice(0,4)===b.from.slice(0,4)?brief(b.to):calendar(b.to)))
export const dayLabel=(p:Sheet)=>'DAY '+pad(p.day)+(p.part>1?' / '+pad(p.part):'')
const segmenter=typeof Intl.Segmenter==='function'?new Intl.Segmenter('zh',{granularity:'grapheme'}):null
export const splitChars=(s:string)=>segmenter?Array.from(segmenter.segment(s),v=>v.segment):Array.from(s)
const noStart=/^[，。、·；：！？）》】〕〉」』”’…,.!?)]$/
const noEnd=/^[（《【〔〈「『“‘(]$/
const units=(c:string)=>/^[\x20-\x7E]$/.test(c)?.64:1
export function lines(text:string,limit:number):string[]{
  const out:string[]=[]
  for(const paragraph of text.replace(/\r/g,'').split('\n')){
    const chars=splitChars(paragraph)
    if(!chars.length){out.push('');continue}
    for(let start=0;start<chars.length;){
      let end=start,width=0
      while(end<chars.length&&width+units(chars[end])<=limit+.00001)width+=units(chars[end++])
      end=Math.max(end,start+1)
      if(end<chars.length&&limit>=6){
        // Keep Chinese closing punctuation with its phrase and avoid a one-character last line.
        const rest=chars.length-end
        if(rest<=2)end=Math.max(start+1,end-(4-rest))
        while(end>start+1&&(noStart.test(chars[end])||noEnd.test(chars[end-1])))end--
        if(/[a-z]/i.test(chars[end])&&/[a-z]/i.test(chars[end-1])){
          const space=chars.lastIndexOf(' ',end-1)
          if(space>start+(end-start)*.55)end=space+1
        }
      }
      out.push(chars.slice(start,end).join(''))
      start=end
    }
  }
  return out
}
// Keep long notes in full on dedicated pages. Short captions always travel with their image.
export const extra=(p:Photo)=>lines(p.caption.trim(),12).length>2
export function shortCaption(p:Photo){
  const caption=p.caption.trim()
  return extra(p)?lines(caption,9)[0]+'… 续':caption
}
export function paginate(book:Book, override?:Theme):Sheet[]{
  const selected=picked(book)
  const pages:Sheet[]=[]
  if(!selected.length)return pages
  const base=override||book.theme
  function push(kind:Sheet['kind'],key:string,date:string,photos:Photo[],part=1,noteText?:string){
    const day=dayDistance(book.from,date)+1
    const theme=override||(templateById[book.pageThemes[key]]?book.pageThemes[key]:base)
    const heading=kind==='cover'?book.title:book.headings[date]?.trim()||(day===1?book.title:book.place.trim()||book.title)
    pages.push({kind,key,theme,photos,date,day,part,heading,noteText,number:pages.length+1,total:0})
  }
  if(book.cover){
    const hero=selected.find(p=>p.id===book.coverId)||selected[0]
    push('cover','cover',book.from,[hero,...selected.filter(p=>p!==hero).slice(0,2)])
  }
  const grouped=new Map<string,Photo[]>()
  for(const p of selected){
    if(!grouped.has(p.date))grouped.set(p.date,[])
    grouped.get(p.date)!.push(p)
  }
  for(const date of [...grouped.keys()].sort()){
    const group=grouped.get(date)!
    let part=0
    for(let i=0;i<group.length;){
      // Avoid an orphan image when four photos can be laid out as two pairs.
      const count=book.density===3&&group.length-i===4?2:book.density
      const photos=group.slice(i,i+count)
      push('day',date+'-'+(++part),date,photos,part)
      i+=photos.length
      for(const p of photos.filter(extra)){
        const all=lines(p.caption.trim(),22)
        for(let line=0;line<all.length;line+=15){
          push('notes','note-'+p.id+'-'+line,date,[p],1+Math.floor(line/15),all.slice(line,line+15).join('\n'))
        }
      }
    }
  }
  pages.forEach(p=>p.total=pages.length)
  return pages
}
