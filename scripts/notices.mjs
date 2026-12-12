import {readFile,writeFile,readdir} from 'node:fs/promises'
import {join} from 'node:path'

export async function notices(){
  const root='node_modules'
  const packages=['preact','lucide-preact','exifr','idb','fflate','pdf-lib','@pdf-lib/standard-fonts','@pdf-lib/upng','tslib','pako']
  const out=['拾页 · DearPages\n第三方作品与开源许可  /  Third-party acknowledgements',
    '示例摄影  /  Sample photography\n\n来源 Unsplash   https://unsplash.com/license\n示例的旅行者、日期与文字均属创作，照片由下列摄影师分别拍摄。\n']
  const credits=JSON.parse(await readFile('assets/photos/credits.json','utf8'))
  out.push(credits.map(({author,url})=>author+'  /  Unsplash\n'+url).join('\n\n'))
  const section=(name,license)=>out.push('─'.repeat(46)+'\n'+name+'\n\n'+license.trim())
  for(const pkg of packages){
    const dir=join(root,pkg)
    const {name,version}=JSON.parse(await readFile(join(dir,'package.json'),'utf8'))
    const file=(await readdir(dir)).find(f=>/^licen[cs]e(?:\.md|\.txt)?$/i.test(f))
    if(!file)throw new Error('Missing license for '+pkg)
    section(name+'  '+version,await readFile(join(dir,file),'utf8'))
  }
  for (const file of (await readdir('assets/licenses')).sort()){
    if(file.endsWith('.txt'))section('Font  /  '+file.slice(0,-4),await readFile(join('assets/licenses',file),'utf8'))
  }
  for (const file of (await readdir('assets/attribution')).sort()){
    if(file.endsWith('.txt'))section('Sticker editor  /  '+file.slice(0,-4),await readFile(join('assets/attribution',file),'utf8'))
  }
  const result=out.join('\n\n').replaceAll('\r\n','\n')+'\n'
  await writeFile('THIRD_PARTY_NOTICES.txt',result,'utf8')
  return result
}
