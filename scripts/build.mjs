import {notices} from './notices.mjs'
import {build,context} from 'esbuild'
import fs from 'node:fs/promises'
import path from 'node:path'
import {fileURLToPath} from 'node:url'
const root=path.join(path.dirname(fileURLToPath(import.meta.url)),'..')
process.chdir(root)
await notices()
const proof=process.argv.includes('--proof'),watch=process.argv.includes('--watch')
const dir=proof?'tmp/proof':'dist'
await fs.mkdir(dir,{recursive:true})
await fs.cp('assets',dir+'/assets',{recursive:true})
const entry=proof?'tests/proof.ts':'src/app.tsx'
const options={entryPoints:[entry],bundle:true,loader:{'.txt':'text'},legalComments:'eof',minify:!watch,charset:'utf8',target:['chrome87','safari15'],outfile:dir+'/app.js',platform:'browser',format:'iife',define:{'process.env.NODE_ENV':'"production"'}}
const index=proof?'<meta charset="utf-8"><link rel="icon" href="data:,"><body style="margin:0"><script src="./app.js"></script></body>':await fs.readFile('src/index.html','utf-8')
await fs.writeFile(dir+'/index.html',index)
if(watch){
 const ctx=await context(options)
 await ctx.watch()
 const server=await ctx.serve({host:'127.0.0.1',port:5178,servedir:dir})
 console.log('http://127.0.0.1:'+server.port)
}else{
 await build(options)
 if(!proof){
  const data={}
  for (const sub of ['photos','fonts']) for (const name of await fs.readdir('assets/'+sub)){
    if (!name.endsWith('.woff2')&&!name.endsWith('.jpg')) continue
    const file=sub+'/'+name
    data[file]='data:'+(sub==='fonts'?'font/woff2':'image/jpeg')+';base64,'+(await fs.readFile('assets/'+file)).toString('base64')
  }
  const js=(await fs.readFile(dir+'/app.js','utf-8')).replaceAll(/<\/script/ig,'<\\/script')
  const css=await fs.readFile(dir+'/app.css','utf-8')
  const html=index.replace('<link rel="stylesheet" href="app.css">',()=>'<style>'+css+'</style>')
    .replace('<script src="app.js"></script>',()=>'<script>window.SHIYE_ASSETS='+JSON.stringify(data)+'</script><script>'+js+'</script>')
  await fs.mkdir('output',{recursive:true})
  await fs.writeFile('output/拾页-离线版.html',html)
 }
}
