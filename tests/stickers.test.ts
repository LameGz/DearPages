import test from 'node:test'
import assert from 'node:assert/strict'
import {constrain,transform,bounds,overlaps,restoreStickers,designs,plan,dress,MAX_PER_PAGE} from '../src/stickers/model.ts'
import {templates} from '../src/templates/catalog.ts'
import {W,H} from '../src/templates/draw.ts'
import type {Sticker,Sheet} from '../src/types.ts'
const base:Sticker={kind:'rail',id:'mine',x:430,y:620,rotate:0,scale:1}
const sheet:Sheet={kind:'day',key:'2026-12-02-1',date:'2026-12-02',day:1,photos:[],heading:'江之岛',theme:'dream',number:1,total:4,part:1}
const frames=[{x:64,y:257,w:700,h:325,id:'abc'},{x:72,y:678,w:316,h:295,id:'def'},{x:426,y:678,w:326,h:295,id:'gh'}]
const words=[{x:55,y:595,w:651,h:57},{x:80,y:966,w:608,h:64},{x:550,y:231,w:177,h:104}]
test('all 40 stickers and a photo cutout stay printable across scales, angles and drags',()=>{
  assert.equal(designs.length,41)
  assert.equal(templates.length,12)
  for(const item of designs)for(const rotate of [-800,-75,0,43,89,90,207,900])for(const scale of [0,.55,1,1.65,10]){
    const s=constrain({...base,kind:item.kind,x:-999,y:5000,rotate,scale})
    const b=bounds(s)
    assert.ok(b.x>=4.999&&b.y>=4.999&&b.x+b.w<=W-4.999&&b.y+b.h<=H-4.999)
    assert.ok(s.scale>=.44&&s.scale<=2.5&&s.rotate>=-180&&s.rotate<180)
  }
})
test('handle math keeps the same rotation and scale across devices',()=>{
  const h=transform(base,{x:500,y:620},{x:430,y:760},true)
  assert.equal(h.rotate,90);assert.equal(h.scale,2);assert.equal(h.x,base.x)
  assert.deepEqual(transform(base,base,{x:10,y:20},true),base)
  const moved=transform(h,{x:501,y:641},{x:571,y:591},false)
  assert.deepEqual([moved.x,moved.y,moved.rotate,moved.scale],[500,570,90,2])
})
test('arrangement avoids words and layers, cycles suggestions, and leaves manual stickers untouched',()=>{
  let n=0
  for(const template of templates){
    const p={...sheet,theme:template.id}
    const first=dress(p,[base],frames,()=>String(++n),words)
    assert.equal(first.length,3)
    assert.equal(first[0],base)
    const second=dress(p,first,frames,()=>String(++n),words)
    assert.notEqual(first[1].kind,second[1].kind)
    assert.equal(second[0],base)
    for(const result of [first,second])for(const [i,s] of result.entries()){
      if(i===0)continue
      assert.ok([...words,...result.slice(0,i).map(bounds)].every(z=>!overlaps(z,bounds(s))))
    }
  }
  assert.equal(plan('memo','w',sheet,[base],frames,words).area,0)
  const blocked=dress(sheet,[base],frames,()=>String(++n),[{x:0,y:0,w:W,h:H}])
  assert.deepEqual(blocked,[base])
})
test('archive restore remaps continuation and cutout IDs, limits sizes and accepts old books',()=>{
  const restored=(value:unknown)=>restoreStickers(value,new Map([['photo','new']]),new Map([['src','png']]),()=>'fresh')
  assert.deepEqual(restored(undefined),{})
  const art=restored({'note-photo-15':[{...base,kind:'cut',imageId:'src',x:-491,rotate:720,scale:99}]})
  const cut=art['note-new-15'][0]
  assert.equal(cut.id,'fresh');assert.equal(cut.imageId,'png');assert.equal(cut.scale,2.5)
  assert.equal(cut.rotate,0);assert.ok(cut.x>200)
  for(const bad of [{cover:[{kind:'cut'}]},{cover:[{kind:'missing'}]},{cover:new Array(MAX_PER_PAGE+1).fill(base)},{wrong:[base]},{cover:[null]}])assert.throws(()=>restored(bad))
})
