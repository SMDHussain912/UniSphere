import {useState} from 'react'
import {ArrowRight,ArrowUpRight,Orbit,Boxes,SlidersHorizontal,Terminal,BookOpen,Gamepad2,Layers} from 'lucide-react'

const modes=[
  ['Learn','Start with','one line.','Explore guided courses, run the examples and save your progress.','Browse courses','#/courses',BookOpen],
  ['Play','Code your','next move.','Program a ship, solve a puzzle or challenge another player on the same device.','Visit the campus','#/campus',Gamepad2],
  ['Build','Ship your','first project.','Pick a brief, write a solution and invite a peer to review your work.','Find a project','#/projects',Layers],
]
export function Arcade(){
  return <section className="wb-arcade"><div className="wb-section"><h2>Quick launch</h2><a href="#/campus">3D campus <ArrowUpRight size={16}/></a></div>
    <div className="wb-games">{[
      ['Play Orbit Run','Logic puzzles','/orbit.html',Orbit],
      ['Cargo Lab · Python','Lists and loops','/cargo.html',Boxes],
      ['Developer Lab','Systems simulators','/developer.html',SlidersHorizontal],
      ['Code Lab','Live editor','#/code',Terminal]
    ].map(([name,desc,href,Icon],i)=><a key={href} href={href} aria-label={name}>
      <div><Icon size={31}/><small>0{i+1}</small></div><strong>{name}</strong><span>{desc} ↗</span>
    </a>)}</div>
  </section>
}
export default function Workbench(){
  const [mode,select]=useState(1)
  const [,line,accent,desc,action,href]=modes[mode]
  return <div className="wb-home">
    <div className="wb-switch" aria-label="Choose a learning mode" role="group">
      {modes.map(([label,,,,,,Icon],i)=><button key={label} aria-pressed={mode===i} onClick={()=>select(i)}><Icon size={18}/>{label}</button>)}
    </div>
    <section className="wb-hero" data-mode={mode}>
      <div className="wb-intro" aria-live="polite" key={mode}>
        <small><i/> INTERACTIVE WORKSPACE</small>
        <h1>{line}<br/><em>{accent}</em></h1>
        <p>{desc}</p>
        <a className="wb-cta" href={href}>{action}<ArrowRight size={20}/></a>
      </div>
      <div className="wb-machine"><img src="/desk.svg" alt="Illustrated desktop computer with a smiling screen and mechanical keyboard"/>
      <small>US–01 &nbsp; / &nbsp; {modes[mode][0].toUpperCase()} MODE</small></div>
    </section>
    <Arcade/>
  </div>
}
