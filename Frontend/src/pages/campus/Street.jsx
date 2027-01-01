import {useEffect,useRef,useState} from 'react'
import {sites,skins,unlock} from './journey.mjs'
import {start} from './street.mjs'

const arrows={ArrowUp:'up',ArrowDown:'down',ArrowLeft:'left',ArrowRight:'right',w:'up',s:'down',a:'left',d:'right'}
export default function Street({selected,choose,enter,count,store,leave}){
  const ref=useRef(null)
  const [near,setNear]=useState(-1)
  const [day,setDay]=useState(()=>new Date().getHours()>=7&&new Date().getHours()<18)
  const [rain,setRain]=useState(false)
  const [failed,fail]=useState(false)
  const [suit,wear]=useState(()=>{
    try{const n=Number(localStorage.getItem(store+'.skin'));return unlock[n]<=count?n:0}catch{return 0}
  })
  const controls=useRef({keys:new Set()})
  useEffect(()=>{
    controls.current.skin=skins[suit]
    controls.current.day=day
  },[suit,day])
  useEffect(()=>{
    const {x,z}=sites[selected]
    controls.current.warp={x:Math.sign(x)*2.2,z}
  },[selected])
  useEffect(()=>{
    const cfg=controls.current
    const clear=()=>cfg.keys.clear()
    const lost=()=>fail(true)
    let dispose
    try{dispose=start(ref.current,controls,setNear,lost)}catch{lost()}
    window.addEventListener('blur',clear)
    return ()=>{clear();dispose?.();window.removeEventListener('blur',clear)}
  },[])
  function visit(){
    if(near===-1)return
    controls.current.keys.clear()
    choose(near)
    enter(near)
  }
  if(failed)return <section className="g-error"><p>WebGL is unavailable. All ten workshops work in map view.</p><button onClick={leave}>Open map</button></section>
  return <div className="g-street">
    <div className="g-view">
      <canvas ref={ref} tabIndex={0} aria-label="Move using arrow keys or WASD. Press Enter near a lab."
        onKeyDown={e=>{
          if(e.key==='Enter'&&!e.repeat){visit();return}
          const direction=arrows[e.key]
          if(direction){e.preventDefault();controls.current.keys.add(direction)}
        }}
        onKeyUp={e=>controls.current.keys.delete(arrows[e.key])}
        onBlur={()=>controls.current.keys.clear()}/>
      {rain&&<div className="g-rain"/>}
      <div className="g-hud"><span aria-live="polite">{near<0?'Approach a glowing door':sites[near].name}</span>
        {near>=0&&<button onClick={visit}>Visit →</button>}</div>
      <div className="g-pad">{Object.entries({up:'↑',left:'←',down:'↓',right:'→'}).map(([key,icon])=>
        <button key={key} aria-label={'Walk '+key}
          onPointerDown={e=>{e.currentTarget.setPointerCapture(e.pointerId);controls.current.keys.add(key)}}
          onLostPointerCapture={()=>controls.current.keys.delete(key)}
          onPointerCancel={()=>controls.current.keys.delete(key)}
          onKeyDown={e=>{if(['Enter',' '].includes(e.key))controls.current.keys.add(key)}}
          onKeyUp={()=>controls.current.keys.delete(key)}
          onBlur={()=>controls.current.keys.delete(key)}>{icon}</button>)}</div>
    </div>
    <div className="g-custom">
      <button onClick={()=>setDay(!day)}>{day?'Night view':'Day view'}</button>
      <button aria-pressed={rain} onClick={()=>setRain(!rain)}>Rain</button>
      {skins.map((color,i)=><button key={color} className="g-paint" style={{'--paint':color}}
        disabled={count<unlock[i]} aria-pressed={suit===i}
        aria-label={['Cyan','Tangerine','Iris','Gold'][i]+' suit · '+unlock[i]+' labs'}
        title={'Unlock after '+unlock[i]+' labs'}
        onClick={()=>{wear(i);try{localStorage.setItem(store+'.skin',String(i))}catch{/* optional */}}}>
        {count<unlock[i]?unlock[i]:suit===i?'✓':''}</button>)}
    </div>
  </div>
}
