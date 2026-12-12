import {render} from 'preact'
import {useEffect,useRef,useState,useMemo} from 'preact/hooks'
import {CheckCheck,ChevronDown,ChevronLeft,CircleHelp,Download,ImagePlus,Info,LibraryBig,LoaderCircle,Maximize2,Minimize2,PenLine,Plus,Redo2,Undo2,X} from 'lucide-preact'
import './style.css'
import './mobile.css'
import './stickers/studio.css'
import {useStickers,type StickerDialog} from './stickers/tools.ts'
import {Stickers,TextDialog,LayersDialog} from './stickers/panel.tsx'
import {StickerSurface} from './stickers/surface.tsx'
import {Maker} from './stickers/maker.tsx'
import type {Book,Photo,Sheet,Theme,PrintOptions} from './types.ts'
import {useJournal} from './journal.ts'
import {pageImages,discardImages} from './storage.ts'
import {prepare,jpeg,sampleMetrics,importIdentity} from './photos.ts'
import {sortTime,curate} from './curate.ts'
import {createPDF,defaultPrint} from './print.ts'
import {backup,restoreArchive} from './archive.ts'
import {saveFile,safeName,native,incomingFile,pickNative,type NativeItem} from './native.ts'
import {paint} from './templates/render.ts'
import {inRange,paginate,yearSpan,dayLabel} from './templates/paginate.ts'
import {Logo,Art,Modal,PageList,SheetNav,swipe} from './ui.tsx'
import {TripForm,Library,About,PhotoEditor} from './dialogs.tsx'
import {Templates,Photos,Notes,tabs,type Tab} from './panels.tsx'
import {PrintPanel} from './printPanel.tsx'
type Dialog=StickerDialog|'library'|'new'|'details'|'reader'|'photo'|'pages'|'about'|'help'|null
type Work={done:number;total:number;label:string}
type Task=()=>Promise<unknown>
function App(){
  const journal=useJournal()
  const {book,books,change,ready,move}=journal
  const [tab,setTab]=useState<Tab>('templates')
  const [dialog,setDialog]=useState<Dialog>(null)
  const photoBack=useRef<null|(()=>boolean)>(null)
  const [selectedId,setId]=useState('')
  const [scope,setScope]=useState(false)
  const [position,setPosition]=useState(0)
  const [work,setWork]=useState<Work|null>(null)
  const [canStop,setCanStop]=useState(false)
  const [notice,setNotice]=useState('')
  const [limit,setLimit]=useState(3)
  const [reasons,setReasons]=useState<Record<string,string>>({})
  const [opt,setOpt]=useState<PrintOptions>(defaultPrint)
  const [zoom,setZoom]=useState(false)
  const [drag,setDrag]=useState(false)
  const [report,setReport]=useState('')
  const picker=useRef<HTMLInputElement>(null)
  const restorePicker=useRef<HTMLInputElement>(null)
  const stopped=useRef(false)
  const busy=useRef(false)
  const timer=useRef<number>(0)
  const scrollRef=useRef<HTMLDivElement>(null)
  const pages=useMemo(()=>paginate(book),[book])
  const index=Math.min(position,Math.max(0,pages.length-1))
  const page:Sheet|undefined=pages[index]
  const stickerTools=useStickers(book,page,change,message,setDialog)
  const stick=tab==='stickers'
  const selected=book.photos.find(p=>p.id===selectedId)
  function message(text:string){
    window.clearTimeout(timer.current)
    setNotice(text);timer.current=window.setTimeout(()=>setNotice(''),3700)
  }
  function progress(done:number,total:number,label:string){
    if(stopped.current)throw new Error('已停止')
    setWork({done,total,label})
  }
  async function run(task:Task){
    if(busy.current)return
    busy.current=true;stopped.current=false
    try{await task()}catch(e){message((e as Error)?.message||'处理失败，请重试')}
    finally{setWork(null);setCanStop(false);busy.current=false}
  }
  function go(n:number){stickerTools.select('');setPosition(Math.max(0,Math.min(n,pages.length-1)));setZoom(false)}
  function jump(next:Tab){
    if(next!=='stickers')stickerTools.select('')
    setDialog(null);setTab(next)
    if(scrollRef.current)scrollRef.current.scrollTop=0
  }
  function close(){
    if(work)return
    if(dialog==='photo'&&photoBack.current?.())return
    if(dialog==='about'){setDialog('library');return}
    setDialog(null);setZoom(false)
  }
  function openPhoto(p:Photo){setId(p.id);setDialog('photo')}
  function choose(b:Book){
    journal.choose(b);setPosition(0);setScope(false);setReasons({});setReport('')
    jump(b.photos.length?'templates':'photos')
  }
  function addBook(){
    setDialog('new')
  }
  function setTheme(theme:Theme){
    if(scope&&page)change({pageThemes:{...book.pageThemes,[page.key]:theme}})
    else change({theme,pageThemes:{}})
  }
  function toggleCover(){
    change({cover:!book.cover})
    setPosition(0)
  }
  function savePhoto(p:Photo,next?:string){
    const photos=book.photos.map(q=>q.id===p.id?p:q)
    if(p.date!==selected?.date||p.clock!==selected?.clock)photos.sort(sortTime)
    const list=paginate({...book,photos})
    const n=list.findIndex(s=>s.kind==='day'&&s.photos.some(q=>q.id===(next||p.id)))
    if(n>=0)setPosition(n)
    change({photos})
    if(next)setId(next)
    else setDialog(null)
  }
  async function addFiles(items:(File|NativeItem)[],limited=false){
    if(!items.length){
      setReport(limited?'获准访问的照片中没有匹配项。可从相册手选，或调整行程时间。':'没有找到符合这段时间的照片。请确认年份或从相册手选。')
      return
    }
    setCanStop(true);setReport('');setReasons({})
    const incoming:Photo[]=[],failed:string[]=[],skip:string[]=[]
    let noSpace=false
    const same=new Set(book.photos.map(importIdentity))
    for(const item of items){
      if(stopped.current)break
      progress(incoming.length+failed.length+skip.length,items.length,'整理照片 · '+(incoming.length+failed.length+skip.length+1)+' / '+items.length)
      try{
        const ref=item instanceof File?undefined:item
        const file=item instanceof File?item:await incomingFile(item)
        const p=await prepare(file,ref)
        const identity=importIdentity(p)
        if(same.has(identity)){await discardImages([p.id]);skip.push(p.name);continue}
        same.add(identity);incoming.push(p)
      }catch(e){
        failed.push(item.name)
        if((e as Error).name==='QuotaExceededError'){noSpace=true;break}
      }
    }
    const total=incoming.filter(p=>inRange(p,book)).length
    const outside=incoming.length-total
    if(incoming.length){
      const photos=[...book.photos,...incoming].sort(sortTime)
      change({photos});setPosition(0)
    }
    const details=[noSpace?'存储空间不足，已停止导入':'',stopped.current?'已停止导入':'',limited?'仅检查了已授权的照片':'','新加入 '+incoming.length+' 张',outside?outside+' 张在行程外':'',skip.length?'跳过 '+skip.length+' 张重复照片':'',failed.length?failed.length+' 张读取失败（'+failed.slice(0,2).join('、')+'），请检查格式或存储空间。':''].filter(Boolean)
    setReport(details.join(' · '));jump('photos')
  }
  async function nativePick(action:'choose'|'scan'|'backup'){
    await run(async()=>{
      progress(0,0,action==='scan'?'正在按日期查找照片':'等待选择文件')
      try{
        const result=await pickNative(action,book)
        if(result.canceled)return
        if(result.message){setReport(result.message);message(result.message);return}
        const list=result.items||[]
        if(action==='backup'){
          if(list[0])await restore(await incomingFile(list[0],true))
        }else await addFiles(list,result.limited)
      }finally{native?.release()}
    })
  }
  function add(){
    if(book.demo){addBook();return}
    if(native)nativePick('choose')
    else picker.current?.click()
  }
  async function auto(){
    await run(async()=>{
      let original=book.photos
      if(original.some(p=>p.demo&&!p.hash)){
        progress(0,original.length,'分析示例照片')
        original=[]
        for(const p of book.photos){original.push(await sampleMetrics(p));progress(original.length,book.photos.length,'分析示例照片')}
      }
      const result=curate(original,book,limit)
      change({photos:result.photos});setReasons(result.reasons);setPosition(0)
      const similar=Object.values(result.reasons).filter(s=>s==='相似画面').length
      setReport('选入 '+result.selected.size+' 张'+(similar?'，跳过 '+similar+' 张相似画面':'')+'。可继续手选，也可撤销。')
    })
  }
  async function restore(file:File){
    progress(0,0,'正在打开备份')
    const restored=await restoreArchive(file,progress)
    choose(restored);message('已恢复为一册新手帐')
  }
  function output(kind:'pdf'|'image'|'backup',target=book){
    run(async()=>{
      const name=safeName(target.title)
      let blob:Blob,filename:string
      progress(0,0,'准备导出')
      if(kind==='backup'){
        blob=await backup(target,progress);filename=name+'-手帐备份.zip'
      }else if(kind==='image'){
        if(!page)return
        const canvas=document.createElement('canvas')
        paint(canvas,book,page,await pageImages(page.photos,'full',book.stickers?.[page.key]),1748)
        blob=await jpeg(canvas,.955);canvas.width=1
        filename=name+'-第'+page.number+'页.jpg'
      }else{
        if(!page)return
        const frames=(opt.range==='one'?[page]:pages).map(sheet=>({book,sheet}))
        blob=await createPDF(frames,opt,progress)
        filename=name+'-'+(opt.size==='two'?'A4双拼':opt.size.toUpperCase())+(opt.range==='one'?'-第'+page.number+'页':'')+'.pdf'
      }
      progress(1,1,native?'请选择保存位置':'正在保存')
      if(await saveFile(blob,filename))message(native?'已保存 '+filename:'已生成 '+filename)
    })
  }
  useEffect(()=>{
    if(position!==index)setPosition(index)
    if(!page&&scope)setScope(false)
  },[pages.length])
  useEffect(()=>{
    if(ready&&!book.photos.length)setTab('photos')
  },[ready])
  useEffect(()=>{
    window.shiyeBack=()=>{
      if(work)return true
      if(dialog){close();return true}
      if(stick&&stickerTools.active){stickerTools.select('');return true}
      if(tab!=='templates'){jump('templates');return true}
      return false
    }
    const key=(e:KeyboardEvent)=>{
      if(e.key==='Escape'&&dialog&&!work){close();return}
      if((e.target as HTMLElement)?.matches('input,textarea,select,[contenteditable=true]')||work||dialog&&dialog!=='reader')return
      if(stick&&stickerTools.active&&e.key==='Escape'){stickerTools.select('');return}
      if(e.key==='ArrowLeft')go(index-1)
      if(e.key==='ArrowRight')go(index+1)
      if(!dialog&&(e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='z'){e.preventDefault();move(e.shiftKey?'redo':'undo')}
    }
    window.addEventListener('keydown',key)
    return ()=>{window.removeEventListener('keydown',key);delete window.shiyeBack}
  })
  const listProps={book,pages,index,go,toggleCover}
  return <main class={'studio tab-'+tab+(drag?' dragging':'')} onDragOver={e=>{e.preventDefault();if(!native&&!dialog)setDrag(true)}} onDragLeave={e=>{if(!e.currentTarget.contains(e.relatedTarget as Node))setDrag(false)}} onDrop={e=>{
    e.preventDefault();setDrag(false)
    if(dialog||book.demo){message('请先新建自己的手帐，再拖入照片。');return}
    const files=Array.from(e.dataTransfer?.files||[])
    if(files.length)run(()=>addFiles(files))
  }}>
    <header class="topbar" inert={!!dialog||!!work}>
      <button class="logo-button" onClick={()=>setDialog('library')} aria-label="我的手帐"><Logo/><ChevronDown class="books-chevron" size={13}/></button>
      <span class="vline"/>
      <button class="book-name" onClick={()=>setDialog('details')} aria-label="修改手帐信息" title="修改行程、地点和标题">
        <span>{book.title||'未命名手帐'}</span>{book.demo&&<em>示例</em>}<PenLine size={15}/>
      </button>
      <span class="save-state">{journal.storageError?<Info size={14}/>:<CheckCheck size={15}/>} {journal.status}</span>
      <div class="spacer"/>
      <div class="history">
        <button class="icon" title="撤销" aria-label="撤销" onClick={()=>move('undo')} disabled={!journal.canUndo}><Undo2 size={18}/></button>
        <button class="icon" title="重做" aria-label="重做" onClick={()=>move('redo')} disabled={!journal.canRedo}><Redo2 size={18}/></button>
      </div>
      <button class="library-button" onClick={()=>setDialog('library')}><LibraryBig size={18}/><span>我的手帐</span></button>
      <button class="soft new-button" onClick={addBook} title="新建手帐" aria-label="新建手帐"><Plus size={17}/><span>新建</span></button>
      <button class="solid export-button" onClick={()=>{if(tab==='print')scrollRef.current?.scrollTo({top:scrollRef.current.scrollHeight,behavior:'smooth'});else jump('print')}} aria-label="导出与打印"><Download size={17}/><span>导出</span></button>
    </header>
    <div class="workspace" inert={!!dialog||!!work}>
      <aside class="page-rail"><PageList {...listProps}/></aside>
      <section class="stage" aria-label="手帐预览">
        <div class="stage-bar">
          {stick&&stickerTools.active?<span class="stage-date stick-help">拖动贴纸 · 拉右下角旋转和缩放</span>:<span class="stage-date">{page?.kind==='cover'?'封面':page?.kind==='notes'?'手记':page?dayLabel(page):'等待选片'}{page&&<i/>}{page?.kind==='cover'?yearSpan(book):page?.date?.replaceAll('-','.')}</span>}
          <div class="stage-actions">
            <button class="icon" title="撤销" aria-label="撤销" onClick={()=>move('undo')} disabled={!journal.canUndo}><Undo2 size={17}/></button>
            <button class="icon" title="重做" aria-label="重做" onClick={()=>move('redo')} disabled={!journal.canRedo}><Redo2 size={17}/></button>
          </div>
          <button class="usage" onClick={()=>setDialog('help')}><CircleHelp size={15}/>使用提示</button>
        </div>
        <div class="paper-space" {...(stick?{}:swipe(index,go))}>
        {page?<div key={page.key} class="paper-stack">
          <Art book={book} sheet={page} width={1240} onPhoto={stick?undefined:openPhoto} baseOnly={stick} onBoxes={(boxes,avoid)=>{stickerTools.boxes.current=boxes;stickerTools.avoid.current=avoid}}/>
          {stick&&<StickerSurface tools={stickerTools}/>}
        </div>:<div class="blank-page">
          <div><ImagePlus size={42} strokeWidth={1.35}/><h2>{book.title}</h2><p>{yearSpan(book)}</p></div>
          <button class="solid" onClick={book.photos.length?()=>jump('photos'):add}><Plus size={17}/>{book.photos.length?'选择要入册的照片':'添加旅行照片'}</button>
        </div>}
        </div>
        {page?<div class="stage-bottom">
          <span class="stage-tip"><PenLine size={14}/>{stick?'拖动贴纸，拉角调整':'点照片，写下这一刻'}</span>
          <SheetNav {...listProps} contents={()=>setDialog('pages')} expand={()=>setDialog('reader')}/>
        </div>:<div class="stage-bottom"/>}
      </section>
      <aside class="tools">
        <nav aria-label="编辑工具">{tabs.map(({id,label,icon:Icon})=>
          <button key={id} type="button" class={tab===id?'active':''} aria-pressed={tab===id} onClick={()=>jump(id)}><Icon size={20} strokeWidth={tab===id?2.1:1.7}/><span>{label}</span></button>
        )}</nav>
        <div class="panel" ref={scrollRef} key={tab}>
          {tab!=='templates'&&!stick&&<div class="mobile-return"><button onClick={()=>jump('templates')}><ChevronLeft size={17}/>返回预览</button><span>{book.title}</span>
            <button class="icon" aria-label="撤销" onClick={()=>move('undo')} disabled={!journal.canUndo}><Undo2 size={18}/></button>
            <button class="icon" aria-label="重做" onClick={()=>move('redo')} disabled={!journal.canRedo}><Redo2 size={18}/></button>
          </div>}
          {journal.storageError&&<p class="callout alert">{journal.storageError}</p>}
          {tab==='templates'&&<Templates book={book} page={page} choose={setTheme} scope={scope} setScope={setScope} decorate={()=>{stickerTools.arrange();jump('stickers')}}/>}
          {stick&&<Stickers tools={stickerTools} pickPhotos={()=>jump('photos')}/>}
          {tab==='photos'&&<>
            {report&&<div class="callout"><span>{report}</span><button aria-label="收起选片结果" onClick={()=>setReport('')}><X size={14}/></button></div>}
            <Photos book={book} change={change} edit={openPhoto} details={()=>setDialog('details')} add={add} scan={()=>nativePick('scan')} auto={auto} limit={limit} setLimit={setLimit} reasons={reasons} write={()=>{if(page?.kind==='cover')go(1);jump('notes')}}/>
          </>}
          {tab==='notes'&&<Notes key={page?.key} book={book} page={page} change={change} edit={openPhoto} photos={()=>jump('photos')} advance={()=>{if(index+1<pages.length){go(index+1);scrollRef.current?.scrollTo(0,0)}else jump('print')}} hasNext={index+1<pages.length}/>}
          {tab==='print'&&<PrintPanel {...listProps} change={change} opt={opt} setOpt={setOpt} run={output}/>}
        </div>
      </aside>
    </div>
    <input type="file" hidden ref={picker} accept="image/*" multiple aria-label="导入照片" onChange={e=>{const files=Array.from(e.currentTarget.files||[]);e.currentTarget.value='';if(files.length)run(()=>addFiles(files))}}/>
    <input type="file" hidden ref={restorePicker} accept=".zip,application/zip" aria-label="导入手帐备份" onChange={e=>{const file=e.currentTarget.files?.[0];e.currentTarget.value='';if(file)run(()=>restore(file))}}/>
    {dialog==='cut'&&<Maker tools={stickerTools} close={close}/>}
    {dialog==='layers'&&<LayersDialog tools={stickerTools} pages={pages} close={close}/>}
    {dialog==='stickerText'&&<TextDialog tools={stickerTools} close={close}/>}
    {dialog==='library'&&<Library books={books} book={book} close={close} choose={choose} create={addBook} backup={b=>output('backup',b)}
      remove={b=>run(async()=>{await journal.remove(b);setPosition(0);setReport('');setReasons({});message(b.demo?'已还原示例':'已移除手帐')})}
      restore={()=>native?nativePick('backup'):restorePicker.current?.click()} about={()=>setDialog('about')}/>}
    {dialog==='about'&&<About close={close}/>}
    {(dialog==='new'||dialog==='details')&&<TripForm theme={page?.theme||book.theme} current={dialog==='details'?book:undefined} close={close} done={next=>{
      if(dialog==='details'){change(next);setReport('');setReasons({});setPosition(0);close()}
      else choose(next)
    }}/>}
    {dialog==='photo'&&selected&&<PhotoEditor key={selected.id} book={book} photo={selected} close={close} back={photoBack} discard={()=>setDialog(null)} done={savePhoto} remove={()=>{
      change({photos:book.photos.filter(p=>p!==selected),coverId:book.coverId===selected.id?'':book.coverId})
      setDialog(null);message('已移出手帐，可以撤销')
    }}/>}
    {dialog==='pages'&&<Modal title="全部页面" close={close} kind="contents-modal"><PageList {...listProps} go={i=>{go(i);close()}}/></Modal>}
    {dialog==='help'&&<Modal title="用拾页做一本手帐" close={close}><div class="modal-body help-body">
      <h3>01　告诉拾页旅行日期</h3><p>点「新建」，写一句“12 月 2 日到 5 日去了镰仓”。核对起止日期，再从相册添加照片。</p>
      <h3>02　把喜欢的照片留下</h3><p>可以自己点选，或设定每天最多几张后自动选片。星标照片会保留。日期不对，点照片下方的铅笔就能修改。</p>
      <h3>03　为每张图写点什么</h3><p>点纸上的照片写手记或调整取景。切到「配文」还可以给当天起标题、调整照片顺序。</p>
      <h3>04　给纸面加贴纸</h3><p>点「贴纸」挑选图案或「帮我搭配」。拖动位置，拉右下角旋转缩放。便签、气泡和字条能改文字。「自制」可以剪照片或导入透明图。重新分页后消失的贴纸可以从「本页」找回。</p>
      <h3>05　换模板，印成册</h3><p>「整本」统一换样式，「本页」只替换这一页。「打印」可加封面、调照片密度、导出 PDF 和可编辑备份。</p>
      <button class="solid block" onClick={addBook}>新建手帐</button>
    </div></Modal>}
    {dialog==='reader'&&page&&<div class={'reader'+(zoom?' enlarged':'')} role="dialog" aria-modal="true" aria-label="全屏阅读">
      <div class="reader-top"><span>{book.title}</span><div class="spacer"/>
      <button class="icon" onClick={()=>setZoom(!zoom)} aria-label={zoom?'缩小':'放大'}>{zoom?<Minimize2/>:<Maximize2/>}</button><button class="icon" onClick={close} aria-label="关闭阅读"><X/></button></div>
      <div class="reading-space" {...(!zoom?swipe(index,go):{})}><div class="reader-page" key={page.key} onDblClick={()=>setZoom(!zoom)}><Art book={book} sheet={page} width={zoom?1930:1330}/></div></div>
      <SheetNav {...listProps} reader/>
    </div>}
    {!ready&&<div class="loading"><Logo/></div>}
    {work&&<div class="busy" aria-live="polite"><div class="busy-content"><LoaderCircle size={27} class="loader"/><strong>{work.label}</strong>{work.total>0&&<progress value={work.done} max={work.total}/>}{canStop&&<button class="link" onClick={()=>stopped.current=true}>停止导入</button>}</div></div>}
    {notice&&<div class="toast" role="status">{notice}</div>}
    {drag&&<div class="drop-zone"><ImagePlus/>松开即可添加照片</div>}
  </main>
}
render(<App/>,document.getElementById('app')!)
