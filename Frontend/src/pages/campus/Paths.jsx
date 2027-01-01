import {useState} from 'react'
import {labs} from './models.mjs'
import {paths,routeProgress} from './progress.mjs'
import './paths.css'

export default function Paths({done,open,store}){
  const [selected,select]=useState(()=>{
    try{
      const id=Number(localStorage.getItem(store+'.path'))
      return paths[id]?id:0
    }catch{return 0}
  })
  const path=paths[selected]
  const {remaining,next,earned}=routeProgress(path,done)
  return <section className="path-panel" aria-label="Skill tree">
    <div className="path-head">
      <div><small>SKILL TREE · {paths.filter(p=>routeProgress(p,done).earned).length} / {paths.length} PATHS</small>
      <h2>{path[0]}</h2></div>
      <label>Choose a path
        <select value={selected} onChange={e=>{
          const i=Number(e.target.value)
          select(i)
          try{localStorage.setItem(store+'.path',String(i))}catch{/* optional */}
        }}>
          {paths.map(([label],i)=><option key={label} value={i}>{label}{routeProgress(paths[i],done).earned?' ✓':''}</option>)}
        </select>
      </label>
    </div>
    <div className="path-rail">
      {path[1].map((i,n)=>{
        const shared=paths.filter(p=>p[1].includes(i)).length
        return <button key={i} className={done[i]?'cleared':next===i?'recommended':''} onClick={()=>open(i)}>
          <b>{done[i]?'✓':n+1}</b>
          <strong>{labs[i][1]}</strong>
          <span>{next===i?'Next lab':done[i]?'Revisit':shared>1?'Shared by '+shared+' paths':'Practice'}</span>
        </button>
      })}
    </div>
    <div className="path-head">
      <span role="status">{earned?'✦ Path complete. Test your skills in Developer Lab.':remaining+' labs left · Shared labs count toward every matching path.'}</span>
      {earned?<a href={'/developer.html#'+path[2]+'/1'}>Open simulation ↗</a>:
      <button className="u-go" onClick={()=>open(next)}>Continue →</button>}
    </div>
  </section>
}
