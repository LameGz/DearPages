async()=>{
  const {get,book,paginate,templates}=window.proof
  const wall=document.createElement('div')
  wall.id='wall'
  wall.style='background:#ccc7bc;display:grid;grid-template-columns:repeat(12,168px);gap:6px;width:max-content;padding:8px'
  document.body.prepend(wall)
  let count=0
  const photos=book.photos.filter(p=>p.selected)
  const variants=[[1],[0,1],[1,7],[1,2,0],[0,1,2],[3,4,5],[6,7,8],[9,10,11],[2],[1,0],[0,2]]
  for(const [k,indices] of variants.entries())for(const {id} of templates){
    const day=k===5?3:k===6?4:k===7?5:2
    const b={...book,theme:id,cover:true,title:'十二月，带着相机去看海',place:'镰仓 · 江之岛',
      photos:indices.map((idx,i)=>({...photos[idx],date:'2026-12-0'+day,caption:k===8?'再写一小段手记，记下这趟旅行里没舍得拍下来的事。'.repeat(21):i===1?'有点冷，买了刚出炉的红豆小面包。':photos[idx].caption}))}
    const stack=paginate(b)
    if(!stack[1]||stack[1].photos.length!==indices.length)throw new Error('missing frames')
    if(k===8&&stack.filter(p=>p.kind==='notes').map(p=>p.noteText).join('').replaceAll('\n','')!==b.photos[0].caption)throw new Error('lost text')
    for(const s of stack){
      const canvas=await get(b,s,420)
      if((k!==8&&s.number===2)||(k===8&&s.number===3)){
        canvas.style.width='168px'
        wall.append(canvas)
      }else canvas.width=canvas.height=1
      count++
    }
  }
  return count
}
