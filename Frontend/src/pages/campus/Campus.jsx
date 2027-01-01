import { useEffect, useRef, useState } from 'react'
import { ArrowUpRight, RotateCcw, Check } from 'lucide-react'
import { useAuth } from '../../auth/AuthContext'
import { labs } from './models.mjs'
import { city } from './city.mjs'
import { workshop } from './workshop.mjs'
import Street from './Street'
import {record,rewards} from './journey.mjs'
import './campus.css'

const utcDay=()=>Math.floor(Date.now()/86400000)

function Scene({ selected, choose }) {
  const [angle, rotate] = useState(34)
  const drag = useRef(null)
  const moved = useRef(false)
  return <div className="u-scene">
    <svg viewBox="0 -70 800 670" role="img" aria-label="Rotatable city. Choose a numbered building using the directory below."
      onPointerDown={e => {
        moved.current = false
        drag.current = {x:e.clientX,angle}
      }}
      onPointerMove={e => {
        if (!drag.current || !e.buttons) return
        const delta = e.clientX - drag.current.x
        if(Math.abs(delta)>5)moved.current=true
        if(moved.current)rotate((drag.current.angle + Math.round(delta*.5)%360 + 360)%360)
      }}
      onPointerUp={()=>{drag.current=null}}
      onPointerCancel={()=>{drag.current=null}}
      onPointerLeave={()=>{drag.current=null}}
      onClick={e=>{
        const lot=e.target.closest('[data-lot]')
        if(lot&&!moved.current)choose(Number(lot.dataset.lot))
      }}
      dangerouslySetInnerHTML={{__html:city(angle*Math.PI/180,selected)}}/>
    <div className="u-rotate"><button aria-label="Reset city view" onClick={()=>rotate(34)}><RotateCcw size={16}/></button>
    <input aria-label="Rotate city" type="range" min="0" max="359" value={angle} onChange={e=>rotate(Number(e.target.value))}/>
    <span>{angle}°</span></div>
  </div>
}
export default function Campus(){
  const {user}=useAuth()
  const store='uni.campus.v1.'+(user?._id||user?.id||'guest')
  const [done,setDone]=useState(()=>{
    try{
      const saved=JSON.parse(localStorage.getItem(store))
      return labs.map((_,i)=>saved?.[i]===true)
    }catch{return labs.map(()=>false)}
  })
  const [sound,setSound]=useState(false)
  const audio=useRef(null)
  useEffect(()=>()=>{audio.current?.close().catch(()=>{})},[])
  function cue(reward=false){
    try{
      const ctx=audio.current || new AudioContext()
      audio.current=ctx
      if(ctx.state==='suspended')ctx.resume().catch(()=>setSound(false))
      const duration=reward ? .32 : .09
      const buffer=ctx.createBuffer(1,Math.ceil(ctx.sampleRate*duration),ctx.sampleRate)
      const samples=buffer.getChannelData(0)
      for(let k=0;k<samples.length;k++)samples[k]=(Math.random()*2-1)*.12*(1-k/samples.length)**2
      const source=ctx.createBufferSource(),filter=ctx.createBiquadFilter()
      source.buffer=buffer
      filter.type='bandpass'
      filter.frequency.value=reward?700:1850
      filter.frequency.exponentialRampToValueAtTime(reward?6500:350,ctx.currentTime+duration)
      source.connect(filter).connect(ctx.destination)
      source.start()
    }catch{setSound(false)}
  }
  const [street,toggle]=useState(false)
  const [day,setDay]=useState(utcDay)
  const [log,updateLog]=useState(()=>{
    try{return JSON.parse(localStorage.getItem(store+'.visits'))||{}}catch{return {}}
  })
  useEffect(()=>{
    const timer=setInterval(()=>setDay(utcDay()),60000)
    return ()=>clearInterval(timer)
  },[])
  const progress=rewards(done,log,day)
  const [selected,choose]=useState(0)
  const [temporary,flag]=useState(false)
  const modal=useRef(null)
  const body=useRef(null)
  const [id,name,brief,color]=labs[selected]
  useEffect(()=>{
    const node=body.current
    return ()=>{node.oninput=null}
  },[])
  function open(lab=selected){
    if(sound)cue()
    workshop(body.current,lab,i=>{
      if(sound)cue(true)
      const stamp=utcDay()
      const visits=record(log,i,stamp)
      updateLog(visits)
      setDay(stamp)
      try{localStorage.setItem(store+'.visits',JSON.stringify(visits))}catch{flag(true)}
      const next=done.map((old,k)=>old||i===k)
      setDone(next)
      try{localStorage.setItem(store,JSON.stringify(next))}catch{flag(true)}
    })
    modal.current.showModal()
    modal.current.scrollTop=0
  }
  return <div className="u-campus" style={{'--neon':color}}>
    <div className="g-bar">
      <div><small>CAMPUS RANK</small><strong>{progress.rank} · {progress.count}/10</strong></div>
      <div className="g-switch"><button aria-pressed={sound} onClick={()=>{setSound(!sound);if(!sound)cue()}}>{sound?'Sound on':'Sound off'}</button><button aria-pressed={!street} onClick={()=>toggle(false)}>City map</button>
      <button aria-pressed={street} onClick={()=>toggle(true)}>Walk in 3D</button></div>
    </div>
    <section className="u-island">
      <div className="u-copy">
        <div className="u-caption"><i/> UNISPHERE / CAMPUS 01</div>
        <h1>{street?'Explore the':'Build your'}<br/><em>{street?'boulevard.':'own world.'}</em></h1>
        <p>{street?'Focus the scene and walk with WASD or the arrows. Step near a door to visit.':'Rotate the city, choose a building or try the 3D street view.'}</p>
        <div className="u-focus" data-lab={id}>
          <small>LAB {String(selected+1).padStart(2,'0')} / 10</small>
          <h2>{name}</h2><p>{brief}</p>
          <button className="u-go" onClick={()=>open()}>Enter lab <ArrowUpRight size={19}/></button>
        </div>
      </div>
      {street?<Street selected={selected} choose={choose} enter={open} count={progress.count} store={store} leave={()=>toggle(false)}/>:<Scene selected={selected} choose={choose}/>}
    </section>
    <section className="g-quests" aria-label="Campus quests">
      <button onClick={()=>{choose(progress.daily);open(progress.daily)}}>
        <small>DAILY · UTC {progress.dailyDone?'✓':'→'}</small>
        <strong>{labs[progress.daily][1]}</strong>
        <span>{progress.dailyDone?'Completed today':'Finish this workshop today'}</span>
      </button>
      <div><small>WEEKLY CIRCUIT · {progress.progress}/3</small>
        <div>{progress.weekly.map(i=><button key={i} onClick={()=>{choose(i);open(i)}}>
          {log[i]>=day-((day+3)%7)&&log[i]<=day?'✓ ':''}{labs[i][1]}</button>)}</div>
      </div>
    </section>
    <div className="u-title"><h2>Campus directory</h2><span>{done.filter(Boolean).length} / 10 explored · {temporary?'Session only':'This browser'}</span></div>
    <div className="u-directory">{labs.map(([key,label,,tint],i)=>
      <button key={key} style={{'--neon':tint}} aria-pressed={selected===i} onClick={e=>{
        choose(i)
        e.currentTarget.closest('.u-campus').querySelector('.u-focus')?.scrollIntoView({block:'nearest'})
      }}><b>{String(i+1).padStart(2,'0')}</b>{label}{done[i]&&<Check size={16}/>}</button>)}</div>
    <div className="u-links">
      {[['/orbit.html','Play Orbit Run'],['/cargo.html','Cargo Lab · Python'],['/developer.html','Developer Lab'],['#/map','Planet map'],['#/courses','All courses']].map(([href,label])=>
        <a key={href} href={href}>{label}<ArrowUpRight size={16}/></a>)}
    </div>
    <dialog className="u-dialog" ref={modal} aria-label={name}>
      <div className="u-top"><small>UNISPHERE / LAB {selected+1}</small><button onClick={()=>modal.current.close()}>Close ×</button></div>
      <div ref={body}/>
    </dialog>
  </div>
}
