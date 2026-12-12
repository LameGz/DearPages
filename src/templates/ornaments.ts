import {Pen} from './draw.ts'
const dark='#1f4a60',gold='#f6bf41',red='#da573d'

export function sun(d:Pen,x:number,y:number,s=1){
  d.at(x,y,-10,()=>{
    for(let i=0;i<10;i++)d.at(0,0,i*36,()=>d.path('M0-31 Q2-38 0-43',undefined,'#e79726',3.6))
    d.path('M-25 0 C-25-32 23-35 26-1 C27 32-26 34-25 0Z',gold)
    d.path('M-13-2Q-9-7-6-1 M5-2Q10-7 13-2 M-6 6 Q0 14 8 6',undefined,dark,2.6)
  },s)
}
export function shine(d:Pen,x:number,y:number,r:number,col=gold,a=0){
  d.at(x,y,a,()=>d.path('M0-19 Q2-1 14 0 Q2 2 0 18 Q-2 2-14 0Q-2-1 0-19Z',col),r/18)
}
export function gull(d:Pen,x:number,y:number,s:number,col:string,angle=0){
  d.at(x,y,angle,()=>d.path('M-29-6Q-10-8 0 8Q14-8 31-5',undefined,col,4),s)
}
export function waves(d:Pen,x:number,y:number,s=1,col=dark){
  d.at(x,y,-4,()=>{
    for(let i=0;i<3;i++)d.at((i%2)*7,i*10,0,()=>d.path('M0 0 Q9 9 18 0 Q27 9 36 0 Q45 9 54 0Q63 9 72 0',undefined,col,3))
  },s)
}
export function plane(d:Pen,x:number,y:number,scale=1,angle=0,color=dark){
  d.at(x,y,angle,()=>{
    d.path('M-49-14 L48-35L1 29L-11 8L-27 23L-24 1Z','#fffee9',color,3)
    d.path('M-24 1L44-33L-11 8L-27 23Z','#a6d4cf',color,2.6)
    d.path('M-10 8L46-33',undefined,color,2)
  },scale)
}
export function cancellation(d:Pen,x:number,y:number,size:number,date:string,color=red,angle=-14){
  d.at(x,y,angle,()=>{
    d.alpha(.9,()=>{
      d.dot(0,0,62,undefined,color,3.4);d.dot(0,0,55,undefined,color,1.2)
      d.line(-54,-13,54,-13,color,2);d.line(-53,14,53,14,color,2)
      d.text(date,0,1,16,'mono',color,99,'center',.4,true)
      d.text('TRAVEL',0,-30,16,'narrow',color,70,'center',2)
      d.text('POST',0,32,16,'narrow',color,65,'center',3)
      d.dot(-44,-27,2,color);d.dot(44,-27,2,color)
      for(let i=0;i<4;i++)d.at(63,-18+i*12,0,()=>d.path('M0 0 C23 -16 42 16 70 0',undefined,color,2.5))
    })
  },size)
}
// Perforated stamp with an original railway or mountain illustration.
export function stamp(d:Pen,x:number,y:number,scale=1,angle=8,train=false){
  d.avoid(x,y,158*scale,178*scale)
  const sea='#6babb0',blue='#226482',white='#fffcf1'
  d.at(x,y,angle,()=>{
    d.shadow(()=>{
      const c=d.c;c.beginPath();c.rect(-75,-87,150,174)
      for(let i=0;i<12;i++)for(const side of [-1,1]){const x=side*76,y=-79.75+14.5*i;c.moveTo(x+4.5,y);c.arc(x,y,4.5,0,Math.PI*2,true)}
      for(let i=0;i<10;i++)for(const side of [-1,1]){const x=-67.5+i*15,y=side*88;c.moveTo(x+4.5,y);c.arc(x,y,4.5,0,Math.PI*2,true)}
      c.fillStyle=white;c.fill()
    },6,3,.25)
    d.rect(-65,-77,130,154,'#f9edd8',0,blue,1.5)
    d.rect(-60,-72,120,120,'#acd9e2')
    d.scoped(()=>{
      d.rectPath(-60,-72,120,120);d.c.clip()
      d.dot(30,-41,18,'#e75d3e')
      d.path('M-74 0 L-21-51 L10-18L29-23L70 10Z',blue)
      d.path('M-41-32L-21-51L-3-32L-13-35L-13-28L-24-38L-35-32L-31-39Z',white)
      d.path('M-64-10Q-40-6-17-11Q24-19 65 0V36H-64Z','#437966')
      d.rect(-61,-2,122,51,sea)
      for(let i=0;i<11;i++)d.line(-57+(i*23)%88,3+i*4,-45+(i*23)%88+(i%3)*4,3+i*4,'#fffae3',1.4)
      gull(d,-42,-50,.27,dark,15)
      if(train){
        d.rect(-61,30,122,19,'#928465')
        d.line(-60,28,60,28,dark,3)
        d.rect(-68,-17,90,44,'#17615e',7,dark,2)
        d.rect(-69,-13,89,23,'#f9e7bf',2)
        for(let i=0;i<5;i++)d.rect(-64+i*17,-10,12,16,dark,1.5)
        d.rect(9,-16,37,45,'#226a5f',8,dark,2)
        d.rect(10,-12,35,23,'#fff1cf',3)
        d.rect(13,-9,13,16,dark,1.5);d.rect(29,-9,13,16,dark,1.5)
        d.dot(16,17,3.6,'#ffcf52');d.dot(39,17,3.6,'#ffcf52')
        d.rect(21,21,14,5,dark)
        d.path('M-4-18L-13-25L0-33L11-26L-4-18M-7-33H15',undefined,dark,1.8)
        d.line(-60,-33,60,-33,dark,1)
      }else{
        d.path('M20 30L18-19L-4 26Z',white);d.path('M24 4L24 26L41 23Z','#e65d3f')
        d.path('M-9 30L45 27L34 36L1 37Z',dark)
      }
    })
    d.text('VIA AIR',-56,62,16,'narrow',blue,75,'left',2)
    d.text('80',56,61,21,'roman',blue,40,'right')
    d.grain(-63,-76,126,152,.9)
  },scale)
}
export function flower(d:Pen,x:number,y:number,scale=1,col='#f48b74',angle=0){
  d.avoid(x,y,72*scale,72*scale)
  d.at(x,y,angle,()=>{
    for(let i=0;i<7;i++)d.at(0,0,i*360/7,()=>d.ellipse(0,-21,10.5,17,col,'#4e3d2c',2))
    d.dot(0,0,14,'#ffcc49','#4e3d2c',2)
    d.dot(-5,-2,1.6,'#4e3d2c');d.dot(5,-2,1.6,'#4e3d2c')
    d.path('M-4 4Q0 9 4 4',undefined,'#4e3d2c',1.6)
  },scale)
}
export function branch(d:Pen,x:number,y:number,k=1,a=0){
  d.at(x,y,a,()=>{
    d.path('M-2 94 Q4 10-7-88',undefined,'#475738',2.4)
    for(let i=0;i<7;i++){
      const s=i%2===0?1:-1
      d.at(-5+i*1.5,-68+i*22,s*(28+i*4),()=>{
        d.path('M1 0Q-28-36-3-76Q19-41 1 0Z',i%3===0?'#86925a':i%2===0?'#496444':'#667e49')
        d.path('M0 0Q-7-30-3-70M-3-17L-10-36M-4-27L5-46',undefined,'#efe5b790',1.2)
      },.65+.22*(i%3))
    }
    d.at(-5,-85,-9,()=>d.path('M0 0Q-20-24 0-61Q20-27 0 0','#5d7742'))
  },k)
}
