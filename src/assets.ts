declare global {interface Window {SHIYE_ASSETS?:Record<string,string>}}
export const asset=(file:string)=>window.SHIYE_ASSETS?.[file]||'assets/'+file
let fonts:Promise<void>|undefined
export function fontsReady(){
  if(!fonts)fonts=Promise.all(['Wen','Brush','Book','Script','Roman','Italic','Narrow'].map(async name=>{
    const family=new FontFace(name,'url("'+asset('fonts/'+name+'.woff2')+'") format("woff2")')
    document.fonts.add(await family.load())
  })).then(()=>{})
  return fonts
}
export async function loadImage(url:string){
  const img=new Image()
  await new Promise<void>((ok,fail)=>{
    img.onload=()=>ok()
    img.onerror=()=>fail(new Error('图片格式不支持或文件已损坏'))
    img.src=url
  })
  return img
}
export const demoURL=(key:string)=>asset('photos/'+key+'.jpg')
