import test from 'node:test'
import assert from 'node:assert/strict'
import type {Photo,Book} from '../src/types.ts'
import {interpret,placeFromText,capture,addDays} from '../src/dates.ts'
import {curate,similar,hamming,metrics} from '../src/curate.ts'
import {paginate,lines,picked} from '../src/templates/paginate.ts'
const now=new Date(2026,11,12,17)
const range={from:'2026-12-02',to:'2026-12-05'}
function pic(id:string,date=range.from,patch:Partial<Photo>={}):Photo{
  return {id,date,clock:'08:30',source:'exif',name:id,width:1800,height:1200,hash:'f0'.repeat(8),quality:50,exposure:112,thumb:'',selected:true,pinned:false,caption:'',mood:'',x:.5,y:.5,zoom:1,fit:'cover',...patch}
}
const book:Book={id:'book',title:'旅途',place:'',...range,cover:true,coverId:'',theme:'scrap',photos:[],headings:{},pageThemes:{},updated:0,density:3}
test('Chinese trip description and common separators',()=>{
  for(const s of ['我12月2号到12月5号是出去旅游的。','12月2日到5日','十二月二号至十二月五号','2026.12.02 — 2026.12.05','12.2-5','１２月２日～５日','2026-12-02至12-05','12月2号出发玩了4天','今年12月2—12月5号去旅行'])assert.deepEqual(interpret(s,now),range,s)
  assert.equal(placeFromText('12月2号去了镰仓旅游'),'镰仓')
  assert.equal(placeFromText('我12月2号到12月5号是出去旅游的。'),'')
})
test('calendar validates month lengths, leap day and New Year',()=>{
  assert.deepEqual(interpret('2025年12月29日到1月3日',now),{from:'2025-12-29',to:'2026-01-03'})
  assert.deepEqual(interpret('去年12月1号',now),{from:'2025-12-01',to:'2025-12-01'})
  assert.equal(interpret('12月9日到4日',now),null)
  assert.equal(interpret('2025年2月29号',now),null)
  assert.equal(interpret('12月1号到13月5号',now),null)
  assert.equal(interpret('还没想好',now),null)
  assert.equal(addDays('2024-02-28',1),'2024-02-29')
})
test('relative dates and weeks',()=>{
  assert.deepEqual(interpret('上周末去看海',now),{from:'2026-12-05',to:'2026-12-06'})
  assert.deepEqual(interpret('昨天到今天',now),{from:'2026-12-11',to:'2026-12-12'})
  assert.deepEqual(interpret('上周二到周五',now),{from:'2026-12-01',to:'2026-12-04'})
  assert.deepEqual(interpret('最近三天',now),{from:'2026-12-10',to:'2026-12-12'})
})
test('capture date prioritizes original wall time, then gallery, file name and mtime',()=>{
  assert.deepEqual(capture('IMG_20241104_002001.jpg',0,'2026:12:02 00:04:55+09:00'),{date:range.from,clock:'00:04',source:'exif'})
  assert.deepEqual(capture('IMG_20241104_002001.jpg',0,undefined,now.valueOf()),{date:'2026-12-12',clock:'17:00',source:'media'})
  assert.deepEqual(capture('IMG_20241104_002001.jpg',0),{date:'2024-11-04',clock:'00:20',source:'name'})
  assert.equal(capture('x.jpg',now.valueOf()).source,'modified')
  assert.equal(capture('x.jpg',0).source,'unknown')
})
test('auto picks distinct moments, never deletes, pin beats quota',()=>{
  const pics=[pic('low'),pic('high',range.from,{quality:99}),pic('night',range.from,{clock:'17:30',hash:'ad'.repeat(8)}),pic('far',range.to),pic('outside','2026-12-06')]
  const result=curate(pics,range,3)
  assert.equal(result.photos.length,pics.length)
  assert.deepEqual([...result.selected],['high','night','far'])
  assert.equal(result.reasons['low'],'相似画面')
  assert.equal(pics[0].selected,true)
  assert.equal(similar(pics[0],pics[3]),false)
  assert.equal(hamming('0'.repeat(16),'f'.repeat(16)),64)
  assert.equal(curate(pics.map(p=>({...p,pinned:true})),range,1).selected.size,4)
})
test('image analysis rewards detail and reports deterministic hash',()=>{
  const flat=new Uint8ClampedArray(72*64*4).fill(128)
  const m=metrics(flat)
  for(let i=0;i<flat.length;i+=8)flat[i]=flat[i+1]=flat[i+2]=0
  const n=metrics(flat)
  assert.equal(m.hash,'0'.repeat(16))
  assert.ok(n.quality>m.quality)
  assert.deepEqual(n,metrics(flat))
})
test('pagination includes both endpoints, no orphan for four, unchanged sequence',()=>{
  const b={...book,photos:[pic('1'),pic('2'),pic('3'),pic('4'),pic('5',range.to),pic('6','2026-12-06')]}
  assert.equal(picked(b).length,5)
  const p=paginate(b)
  assert.deepEqual(p.map(x=>x.kind),['cover','day','day','day'])
  assert.deepEqual(p.slice(1).map(x=>x.photos.length),[2,2,1])
  assert.deepEqual(p.slice(1).flatMap(x=>x.photos.map(p=>p.id)),['1','2','3','4','5'])
  assert.equal(p[3].day,4)
})
test('long notes reflow intact and per-page choices persist',()=>{
  const caption='海'.repeat(389)
  const p=paginate({...book,cover:false,photos:[pic('abc',range.from,{caption})],pageThemes:{'2026-12-02-1':'film'}})
  assert.equal(p.length,3)
  assert.equal(p[0].theme,'film')
  assert.equal(p.slice(1).map(s=>s.noteText).join('').replaceAll('\n',''),caption)
  assert.equal(lines('🙂去海边',2).length,2)
})
test('recognize spoken departures, return dates and relative months',()=>{
  for(const s of ['12月2号出发，12月5号回家','我们12月2日去了厦门，5号才回来的','本月二号到五号去旅行','这个月2号去苏州，5号下午返程'])assert.deepEqual(interpret(s,now),range,s)
  assert.deepEqual(interpret('上个月25日到这个月3日',now),{from:'2026-11-25',to:'2026-12-03'})
  assert.deepEqual(interpret('上月2号到5号',new Date(2027,0,12)),range)
  assert.equal(placeFromText('去年去了苏州旅行'),'苏州')
  assert.equal(placeFromText('上周末去看海'),'')
})
test('caption wrapping avoids isolated punctuation and preserves graphemes',()=>{
  for(const text of ['台阶上只听见扫落叶的声音。','再走两步，我们就能看到海了。','今天在门口见到一只猫咪🐈，原来它也在等车。','🌦️'.repeat(18),'A little walk through a quiet city.']){
    const result=lines(text,12)
    assert.equal(result.join(''),text)
    assert.ok(result.every(s=>!/^[。，！？、]/.test(s)),JSON.stringify(result))
  }
  assert.equal(lines('🏞️'.repeat(12),12).length,1)
})
