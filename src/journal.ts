import {useEffect,useState,useRef} from 'preact/hooks'
import {demoBook} from './demo.ts'
import {library,saveBook,deleteBook,clearCache,releaseDetached} from './storage.ts'
import type {Book} from './types.ts'

interface History{undo:Book[];redo:Book[];group:string;last:number}
const fresh=():History=>({undo:[],redo:[],group:'',last:0})
export function useJournal(){
  const [book,setBook]=useState(demoBook)
  const [books,setBooks]=useState<Book[]>([])
  const [ready,setReady]=useState(false)
  const [status,setStatus]=useState('正在读取')
  const [storageError,setStorageError]=useState('')
  const stack=useRef(fresh())
  const active=useRef(book)
  const version=useRef(0)
  const start=async()=>{
    try{
      const state=await library()
      active.current=state.current
      setBooks(state.books);setBook(state.current);setStatus('已存本机')
    }catch{
      setStorageError('当前窗口无法保存草稿，请开启浏览器本地存储或使用安卓包。')
      setBooks([book]);setStatus('无法保存')
    }
    setReady(true)
  }
  useEffect(()=>{start()},[])
  function persist(b:Book){
    const id=++version.current
    active.current=b;setBook(b)
    setBooks(prev=>[b,...prev.filter(o=>o.id!==b.id)])
    setStatus('正在保存')
    saveBook(b).then(()=>{
      if(version.current===id){setStatus('已存本机');setStorageError('')}
    }).catch(()=>{
      setStorageError('本机保存失败，请检查剩余存储空间，并导出备份。');setStatus('保存失败')
    })
  }
  function choose(b:Book){
    const previous=active.current.id
    stack.current=fresh();clearCache();persist(b)
    releaseDetached(previous).catch(()=>{/* Retry when the library opens. */})
  }
  function change(patch:Partial<Book>,group=''){
    if(!ready)return
    const h=stack.current,now=Date.now()
    if(!group||group!==h.group||now-h.last>1500){
      h.undo.push(active.current)
      if(h.undo.length>36)h.undo.shift()
    }
    h.redo=[];h.group=group;h.last=now
    persist({...active.current,...patch,updated:now})
  }
  function move(from:'undo'|'redo'){
    const h=stack.current
    const b=h[from].pop()
    if(!b)return
    h[from==='undo'?'redo':'undo'].push(active.current)
    h.group='';persist({...b,updated:Date.now()})
  }
  async function remove(b:Book){
    await deleteBook(b)
    const others=books.filter(item=>b.id!==item.id)
    if(b.demo)others.push(demoBook())
    setBooks(others)
    if(b.id===book.id)choose(b.demo?demoBook():others[0]||demoBook())
  }
  return {book,books,ready,choose,remove,change,move,status,storageError,canUndo:!!stack.current.undo.length,canRedo:!!stack.current.redo.length}
}
