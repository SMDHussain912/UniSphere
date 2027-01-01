import {useCallback,useEffect,useRef,useState} from 'react'
import {api} from '../../api'
import {empty,merge,readLegacy} from './progress.mjs'

const now=()=>Math.floor(Date.now()/86400000)
function read(key){
  try{return JSON.parse(localStorage.getItem(key))}catch{return null}
}
export default function useCampus(pilot,store){
  const key=store+'.timeline'
  const [days,setDays]=useState(()=>merge(read(key),readLegacy(read(store),read(store+'.visits'),now()),now()))
  const current=useRef(days)
  const [status,report]=useState(pilot?'Connecting':'Guest · this browser')
  const [memoryOnly,warn]=useState(false)
  const [revision,bump]=useState(0)
  const retry=useCallback(()=>bump(n=>n+1),[])
  const apply=useCallback(incoming=>{
    const next=merge(merge(current.current,read(key),now()),incoming,now())
    current.current=next
    setDays(next)
    try{
      localStorage.setItem(key,JSON.stringify(next))
      warn(false)
    }catch{warn(true)}
  },[key])
  useEffect(()=>{
    function changed(e){
      if(e.key===key)apply(read(key))
    }
    window.addEventListener('storage',changed)
    window.addEventListener('online',retry)
    window.addEventListener('focus',retry)
    return ()=>{
      window.removeEventListener('storage',changed)
      window.removeEventListener('online',retry)
      window.removeEventListener('focus',retry)
    }
  },[key,apply,retry])
  useEffect(()=>{
    if(!pilot)return
    let active=true
    const timeout=setTimeout(async()=>{
      report('Syncing')
      try{
        const result=await api.post('/orbit/campus',{pilot,days:current.current})
        if(!active)return
        if(result.pilot!==pilot||!Array.isArray(result.days))throw Error('Account changed')
        apply(result.days)
        report('Account synced')
      }catch{if(active)report('Sync pending')}
    },150)
    return ()=>{active=false;clearTimeout(timeout)}
  },[pilot,revision,apply])
  function finish(i,day){
    const next=empty()
    next[i]=day
    apply(next)
    if(pilot){report('Syncing');retry()}
  }
  return {done:days.map(d=>d>=0),log:days,finish,retry,status,memoryOnly}
}
