import type {Book,Sheet,Images,Photo,Box,Rect,Template,Mood} from '../types.ts'
import {templateById,moods} from './catalog.ts'
import {calendar,pad,lines,shortCaption,splitChars} from './paginate.ts'

export const W=840, H=W*210/148
export const FONT={
  ink:'Brush, Wen, serif', pen:'Wen, serif',serif:'Book, Wen, serif',
  sans:'"PingFang SC","Microsoft YaHei",sans-serif',narrow:'Narrow, sans-serif',
  roman:'Roman, Book, serif', italic:'Italic, Book, serif',script:'Script, Wen, cursive',
  mono:'"Courier New",monospace'
}
export type Face=keyof typeof FONT
type Align=CanvasTextAlign
type Colour=string|CanvasGradient|CanvasPattern
const tau=Math.PI*2
let tile:HTMLCanvasElement|undefined
function texture(){
  if(tile)return tile
  tile=document.createElement('canvas')
  tile.width=tile.height=240
  const c=tile.getContext('2d')!
  const pixels=c.createImageData(240,240)
  let seed=98159
  function rnd(){seed=Math.imul(seed,1664525)+1013904223|0;return (seed>>>0)/4294967296}
  for(let i=0;i<pixels.data.length;i+=4){
    const lum=rnd()>.48?50:247
    pixels.data[i]=lum+7;pixels.data[i+1]=lum;pixels.data[i+2]=lum-10
    pixels.data[i+3]=Math.floor(rnd()*14)
  }
  c.putImageData(pixels,0,0)
  c.lineWidth=.55
  for(let i=0;i<460;i++){
    const x=rnd()*240,y=rnd()*240
    c.strokeStyle=rnd()>.5?'#af916332':'#fffdf96b'
    c.beginPath();c.moveTo(x,y);c.lineTo(x+2+rnd()*7,y+(rnd()-.5)*9);c.stroke()
  }
  return tile
}
export class Pen {
  c:CanvasRenderingContext2D
  book:Book
  page:Sheet
  t:Template
  images:Images
  boxes:Box[]=[]
  protectedAreas?:Rect[]
  constructor(c:CanvasRenderingContext2D,book:Book,page:Sheet,images:Images){
    this.c=c;this.book=book;this.page=page;this.t=templateById[page.theme];this.images=images
    c.lineJoin='round';c.lineCap='round';c.imageSmoothingEnabled=true;c.imageSmoothingQuality='high'
  }
  avoid(x:number,y:number,w:number,h:number){
    if(!this.protectedAreas)return
    const m=this.c.getTransform()
    const sx=W/this.c.canvas.width,sy=H/this.c.canvas.height
    const cx=(m.a*x+m.c*y+m.e)*sx,cy=(m.b*x+m.d*y+m.f)*sy
    const rw=(Math.abs(m.a*w)+Math.abs(m.c*h))*sx,rh=(Math.abs(m.b*w)+Math.abs(m.d*h))*sy
    this.protectedAreas.push({x:cx-rw/2,y:cy-rh/2,w:rw,h:rh})
  }
  scoped(draw:()=>void){this.c.save();try{draw()}finally{this.c.restore()}}
  at(x:number,y:number,angle:number,draw:()=>void,scale=1){
    this.scoped(()=>{const c=this.c;c.translate(x,y);c.rotate(angle*Math.PI/180);c.scale(scale,scale);draw()})
  }
  turn(x:number,y:number,angle:number,draw:()=>void){
    this.at(x,y,angle,()=>{this.c.translate(-x,-y);draw()})
  }
  alpha(value:number,draw:()=>void){this.scoped(()=>{this.c.globalAlpha*=value;draw()})}
  shadow(draw:()=>void,blur=12,dy=6,opacity=.23){
    const c=this.c
    this.scoped(()=>{const k=Math.max(.1,Math.abs(c.getTransform().a));c.shadowColor='rgba(56,40,22,'+opacity+')';c.shadowOffsetY=dy*k;c.shadowOffsetX=1*k;c.shadowBlur=blur*k;draw()})
  }
  path(d:string,fill?:Colour,stroke?:string,width=2){
    const p=new Path2D(d),c=this.c
    if(fill){c.fillStyle=fill;c.fill(p)}
    if(stroke){c.lineWidth=width;c.strokeStyle=stroke;c.stroke(p)}
  }
  line(x:number,y:number,u:number,v:number,color:string,width=1,dash?:number[]){
    const c=this.c
    c.beginPath();c.moveTo(x,y);c.lineTo(u,v);c.strokeStyle=color;c.lineWidth=width;if(dash)c.setLineDash(dash);c.stroke();if(dash)c.setLineDash([])
  }
  rectPath(x:number,y:number,w:number,h:number,r=0){
    const c=this.c;c.beginPath();r=Math.min(w/2,h/2,r)
    if(!r){c.rect(x,y,w,h);return}
    c.moveTo(x+r,y);c.arcTo(x+w,y,x+w,y+h,r);c.arcTo(x+w,y+h,x,y+h,r);c.arcTo(x,y+h,x,y,r);c.arcTo(x,y,x+w,y,r);c.closePath()
  }
  rect(x:number,y:number,w:number,h:number,fill?:Colour,r=0,stroke?:string,width=1){
    const c=this.c;this.rectPath(x,y,w,h,r)
    if(fill){c.fillStyle=fill;c.fill()}if(stroke){c.strokeStyle=stroke;c.lineWidth=width;c.stroke()}
  }
  ellipse(x:number,y:number,rx:number,ry:number,fill?:Colour,stroke?:string,width=2,rotation=0){
    const c=this.c;c.beginPath();c.ellipse(x,y,rx,ry,rotation,0,tau)
    if(fill){c.fillStyle=fill;c.fill()}if(stroke){c.strokeStyle=stroke;c.lineWidth=width;c.stroke()}
  }
  dot(x:number,y:number,r:number,fill?:Colour,stroke?:string,width=2){this.ellipse(x,y,r,r,fill,stroke,width)}
  font(face:Face,size:number,bold=false){
    this.c.font=(bold?'bold ':'')+size+'px '+FONT[face]
  }
  text(value:string,x:number,y:number,size:number,face:Face='pen',color=this.t.ink,max=900,align:Align='left',tracking=0,bold=false){
    if(!value)return 0
    const c=this.c
    this.font(face,size,bold);c.textAlign=align;c.textBaseline='middle';c.fillStyle=color
    const glyphs=splitChars(value)
    const width=c.measureText(value).width+tracking*Math.max(0,glyphs.length-1)
    if(width>max){size*=max/width;this.font(face,size,bold);tracking*=max/width}
    const visible=Math.min(width,max)
    this.avoid(x+(align==='center'?0:align==='right'?-1:1)*visible/2,y,visible+8,size*1.23)
    if(!tracking){c.fillText(value,x,y,max);return Math.min(max,width)}
    const widths=glyphs.map(s=>c.measureText(s).width)
    const real=widths.reduce((a,b)=>a+b,0)+tracking*(glyphs.length-1)
    let cursor=x-(align==='center'?real/2:align==='right'?real:0)
    c.textAlign='left'
    glyphs.forEach((g,i)=>{c.fillText(g,cursor,y);cursor+=widths[i]+tracking})
    return real
  }
  vertical(value:string,x:number,y:number,size:number,height:number,face:Face='serif',color=this.t.ink){
    const chars=splitChars(value);const step=Math.min(size*1.24,height/chars.length)
    chars.forEach((ch,i)=>this.text(ch,x,y+step*(i+.5),Math.min(size,step*.87),face,color,step,'center'))
  }
  grain(x=0,y=0,w=W,h=H,amount=.75){
    if(this.c.getTransform().a<.24)return
    this.alpha(amount,()=>this.rect(x,y,w,h,this.c.createPattern(texture(),'repeat')!))
  }
  paper(grid=0,color=this.t.paper,rule='#a99a7450'){
    this.rect(0,0,W,H,color)
    if(grid){
      for(let x=0;x<=W;x+=grid)this.line(x,0,x,H,rule,.8)
      for(let y=0;y<=H;y+=grid)this.line(0,y,W,y,rule,.8)
    }
    this.grain()
  }
  photo(p:Photo,x:number,y:number,w:number,h:number,r=0,angle=0,record=true){
    const im=this.images.get(p.id)
    if(record)this.boxes.push({id:p.id,x,y,w,h,angle})
    if(!im?.naturalWidth)throw new Error('无法读取照片「'+p.name+'」，请重新导入')
    const iw=im.naturalWidth,ih=im.naturalHeight
    const contain=p.fit==='contain'
    const scale=contain?Math.min(w/iw,h/ih):Math.max(w/iw,h/ih)*p.zoom
    const dw=iw*scale,dh=ih*scale
    this.scoped(()=>{
      this.rectPath(x,y,w,h,r);this.c.clip()
      if(contain)this.rect(x,y,w,h,this.t.id==='film'?'#171819':'#ebe8df')
      this.c.drawImage(im,x+(w-dw)*(contain?.5:p.x),y+(h-dh)*(contain?.5:p.y),dw,dh)
    })
  }
  caption(p:Photo,x:number,y:number,max:number,opt:{size?:number;face?:Face;color?:string;align?:Align;limit?:number;line?:number;placeholder?:boolean}={}){
    const {size=25,face='pen',color=this.t.ink,align='left',limit=12,line=32,placeholder=true}=opt
    const s=shortCaption(p)
    if(!s){
      if(placeholder&&p.clock)this.text(p.clock,x,y,size-2,'mono',color,max,align,1)
      return
    }
    let parts=lines(s,limit)
    if(parts.length>2)parts=lines(s,12)
    parts.slice(0,2).forEach((str,i)=>this.text(str,x,y+i*line,size,face,color,max,align))
  }
  face(id:Mood|'',x:number,y:number,r:number,angle=0){
    this.avoid(x,y,2*r,2*r)
    const mood=moods.find(m=>m.id===id)
    const pen='#393329'
    this.at(x,y,angle,()=>{
      this.path('M-48 0C-50-25-32-48-3-49C27-52 50-29 49 2C50 29 28 50 1 49C-31 52-47 30-48 0Z',mood?.color||'#f9c941',pen,2.7)
      this.ellipse(-31,9,7,4,'#ee746968');this.ellipse(31,9,7,4,'#ee746968')
      for(const i of [-1,1]){
        this.at(i*17,-5,0,()=>{
          if(id==='love')this.path('M0-4C-10-17-16-2 0 9C16-2 10-17 0-4','#ae392f')
          else if(id==='calm'||id==='tired')this.path('M-7-1Q0 6 7-1',undefined,pen,3.5)
          else if(id==='sun'||!id)this.path('M-6 1Q-2-10 6 0',undefined,pen,3.8)
          else this.ellipse(0,0,3,5,pen)
        })
      }
      if(id==='wow')this.ellipse(0,14,6,8,pen)
      else if(id==='tired'||id==='rain')this.path('M-8 18Q0 10 8 18',undefined,pen,3)
      else this.path('M-11 11 Q-1 27 11 11',undefined,pen,3.5)
      if(id==='rain')this.path('M21 3Q12 19 21 19Q29 20 21 3','#e4f0fa')
    },r/50)
  }
  foot(color=this.t.ink,rule=true){
    if(rule)this.line(55,H-83,W-55,H-83,color,1)
    this.text(this.book.place||this.book.title,56,H-54,19,'pen',color,380,'left',2)
    this.text(pad(this.page.number)+'   /   '+pad(this.page.total),W-57,H-54,17,'mono',color,200,'right',1)
  }
  date(){return calendar(this.page.date)}
  tape(x:number,y:number,w:number,h:number,angle:number,color:string,pattern:'plain'|'stripe'|'dot'='plain'){
    this.at(x,y,angle,()=>{
      this.scoped(()=>{
        this.avoid(0,0,w,h)
        const c=this.c;c.beginPath()
        for(let j=0;j<=10;j++)c.lineTo(-w/2+(j%2)*4,-h/2+h*j/10)
        for(let j=10;j>=0;j--)c.lineTo(w/2-(j%2)*4,-h/2+h*j/10)
        c.closePath();c.clip()
        this.alpha(.84,()=>this.rect(-w/2,-h/2,w,h,color))
        if(pattern==='stripe')for(let i=-w/2-h;i<w/2+h;i+=16)this.line(i,-h/2,i+h,h/2,'#fffdf07a',6)
        if(pattern==='dot')for(let i=-w/2+6;i<w/2;i+=17)for(let j=0;j<2;j++)this.dot(i+j*8,j*15-7,3,'#fffce6b9')
        this.grain(-w/2,-h/2,w,h,1)
      })
    })
  }
}
