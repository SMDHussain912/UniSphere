import { useEffect, useRef, useState } from 'react'
import { ArrowUpRight, RotateCcw, Check } from 'lucide-react'
import { useAuth } from '../../auth/AuthContext'
import { labs } from './models.mjs'
import { city } from './city.mjs'
import { workshop } from './workshop.mjs'
import './campus.css'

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
  const [selected,choose]=useState(0)
  const [temporary,flag]=useState(false)
  const modal=useRef(null)
  const body=useRef(null)
  const [id,name,brief,color]=labs[selected]
  useEffect(()=>{
    const node=body.current
    return ()=>{node.oninput=null}
  },[])
  function open(){
    workshop(body.current,selected,i=>{
      const next=done.map((old,k)=>old||i===k)
      setDone(next)
      try{localStorage.setItem(store,JSON.stringify(next))}catch{flag(true)}
    })
    modal.current.showModal()
    modal.current.scrollTop=0
  }
  return <div className="u-campus" style={{'--neon':color}}>
    <section className="u-island">
      <div className="u-copy">
        <div className="u-caption"><i/> UNISPHERE / CAMPUS 01</div>
        <h1>Build your<br/><em>own world.</em></h1>
        <p>Rotate the city. Pick a building.<br/>Try a real engineering task.</p>
        <div className="u-focus" data-lab={id}>
          <small>LAB {String(selected+1).padStart(2,'0')} / 10</small>
          <h2>{name}</h2><p>{brief}</p>
          <button className="u-go" onClick={open}>Enter lab <ArrowUpRight size={19}/></button>
        </div>
      </div>
      <Scene selected={selected} choose={choose}/>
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
