/* global createDock, cargoLevels, runCargo, pilotRank, readProgress, sectors, guestCargo, campaignQueue */
'use strict'
const el=id=>document.getElementById(id)
const code=el('code')
const dock=createDock(el('dock'),el('turn'),el('center'),pick)
let pilot=null, best=[], victories=[], cargo=[], submit=()=>{}
let index=0, result, cursor=0, timer, running=false, completed=false
let sound=false, audio, selected=-1
function selectBay(i){
  selected=i
  el('prompt').textContent=i<0?'Tap two bays to write a transfer':'From '+'abc'[i]+' · Choose destination'
  Array.from(el('bays').children).forEach((button,n)=>{
    button.setAttribute('aria-pressed',String(i===n))
  })
}
function pick(i){
  if(running)return
  if(selected<0||i===selected){
    selectBay(i===selected?-1:i)
    dock(result.frames[cursor],null,selected)
    return
  }
  const transfer='abc'[i]+'.append('+'abc'[selected]+'.pop())'
  if(code.value===level().starter && index===0)code.setSelectionRange(0,code.value.length)
  insert(transfer)
}
Array.from(el('bays').children).forEach((button,i)=>{
  button.setAttribute('aria-label','Select bay '+'abc'[i])
  button.onclick=()=>pick(i)
})
const level=()=>cargoLevels[index]
const draftKey=()=>'uni.cargo.'+(pilot||'guest')+'.'+index
function tone(won=false){
  if(!sound)return
  try{
    audio ||= new AudioContext()
    if(audio.state==='suspended')audio.resume().catch(()=>{})
    const oscillator=audio.createOscillator(), gain=audio.createGain(), now=audio.currentTime
    oscillator.frequency.value=won?380:220
    oscillator.frequency.exponentialRampToValueAtTime(won?1260:90,now+.13)
    gain.gain.value=.07
    gain.gain.exponentialRampToValueAtTime(.0001,now+(won?.48:.18))
    oscillator.connect(gain).connect(audio.destination)
    oscillator.start()
    oscillator.stop(now+.5)
  }catch{sound=false;audioLabel()}
}
function audioLabel(){
  el('sound').textContent=sound?'Sound on':'Sound off'
  el('sound').setAttribute('aria-pressed',String(sound))
}
el('sound').onclick=()=>{
  sound=!sound
  tone()
  audioLabel()
  try{localStorage.setItem('uni.orbit.sound',sound?'on':'off')}catch{ /* Optional */ }
}
function progress(){
  const rank=pilotRank(best,victories,cargo)
  el('rank').textContent='Lv '+rank.rank+' · '+rank.title
  el('xp').textContent=rank.xp+' XP'
  el('count').textContent=cargo.filter(Boolean).length+' / '+cargoLevels.length+' cleared'
  el('reward').textContent=cargo[index]?'✓ Cleared':'+25 XP'
  el('levels').replaceChildren(...cargoLevels.map((l,i)=>{
    const b=document.createElement('button')
    b.textContent=cargo[i]?'✓':i+1
    b.className=cargo[i]?'done':''
    b.disabled=i>0&&!cargo[i-1]
    b.title=l.name
    b.setAttribute('aria-label','Dispatch '+(i+1)+' · '+l.name+(cargo[i]?', cleared':''))
    if(i===index)b.setAttribute('aria-current','step')
    b.onclick=()=>load(i)
    return b
  }))
}
function manifest(id,label,stacks){
  const row=el(id)
  row.replaceChildren()
  const title=document.createElement('span')
  title.textContent=label
  row.append(title)
  stacks.forEach((stack,i)=>{
    const cell=document.createElement('div')
    cell.textContent=stack||'—'
    cell.setAttribute('aria-label','Bay '+'abc'[i]+' '+([...stack].join(' ')||'empty'))
    row.append(cell)
  })
}
function message(text,style=''){
  el('status').textContent=text
  el('status').className=style
}
function controls(){
  el('run').textContent=running?'Ⅱ Pause':completed?'▶ Replay':cursor?'▶ Resume':'▶ Run'
  el('back').disabled=running||!cursor
  el('step').disabled=running||completed
  for(const b of el('bays').children)b.disabled=running
  el('next').hidden=!completed||!result.won
  el('next').textContent=index===cargoLevels.length-1?'All clear · Play Orbit Run ↗':'Next dispatch →'
}
function markLine(line,error=false){
  const height=parseFloat(getComputedStyle(code).lineHeight)
  const top=12+(line-1)*height
  code.style.backgroundImage=line?'linear-gradient('+(error?'#f9748d35, #f9748d35':'#79eedb24, #79eedb24')+')':'none'
  code.style.backgroundSize='100% '+height+'px'
  code.style.backgroundPosition='0 '+top+'px'
  if(line&&(top<code.scrollTop||top+height>code.scrollTop+code.clientHeight)){
    code.scrollTop=Math.max(0,top-height)
  }
}
function paint(animate=false){
  const frame=result.frames[cursor]
  selectBay(-1)
  markLine(frame.line)
  dock(frame,animate?result.frames[cursor-1]:null)
  manifest('current','Now',frame.bays)
  controls()
}
function pauseDispatch(){
  clearTimeout(timer)
  running=false
}
function reset(){
  pauseDispatch()
  cursor=0
  completed=false
  result=runCargo(level(),code.value)
  const lines=code.value.split('\n')
  el('numbers').textContent=lines.map((_,i)=>i+1).join('\n')
  el('limit').textContent=lines.filter(s=>s.split('#')[0].trim()).length+' / '+level().limit+' lines'
  message('Match all three bays to the target.')
  paint()
}
function edit(){
  try{sessionStorage.setItem(draftKey(),code.value)}catch{ /* Optional */ }
  reset()
}
function load(i){
  index=i
  const l=level()
  code.value=l.starter
  try{code.value=sessionStorage.getItem(draftKey())??l.starter}catch{ /* Optional */ }
  for(const field of ['name','brief','sample','hint'])el(field).textContent=l[field]
  el('number').textContent='Dispatch 0'+(i+1)
  document.querySelectorAll('details').forEach(d=>d.open=false)
  manifest('target','Target',l.target)
  progress()
  reset()
}
function finish(){
  completed=true
  pauseDispatch()
  if(result.won){
    const first=!cargo[index]
    cargo[index]=true
    if(first){
      if(pilot)submit({dispatch:index,code:code.value})
      else try{localStorage.setItem('uni.orbit.cargo',JSON.stringify(cargo))}
      catch{el('save').textContent='Session only'}
    }
    progress()
    message(first?'Dispatch complete! +25 XP':'Perfect match · Already cleared','win')
    tone(true)
  }else{
    if(result.line)markLine(result.line,true)
    message((result.line?'Line '+result.line+' · ':'')+result.error,'error')
  }
  controls()
}
function advance(){
  if(cursor>=result.frames.length-1){finish();return}
  const frame=result.frames[++cursor]
  paint(true)
  tone()
  const action=frame.crate?frame.crate+' moved from '+'abc'[frame.from]+' to '+'abc'[frame.to]:'Reversed bay '+'abc'[frame.flip]
  message('Line '+frame.line+(frame.iteration?' · Pass '+frame.iteration:'')+' · '+action)
  if(cursor===result.frames.length-1)finish()
  else if(running)timer=setTimeout(advance,820)
}
el('run').onclick=()=>{
  if(running){
    pauseDispatch()
    message('Paused after operation '+cursor+'.')
    controls()
    return
  }
  if(completed)reset()
  running=true
  advance()
}
el('step').onclick=advance
el('back').onclick=()=>{
  cursor--
  completed=false
  paint()
  message('Rewound to operation '+cursor+'.')
}
el('reset').onclick=()=>{code.value=level().starter;edit()}
el('next').onclick=()=>{
  if(index===cargoLevels.length-1){location.assign('/orbit.html');return}
  load(index+1)
  el('lab').scrollIntoView({block:'start'})
}
code.oninput=edit
code.onscroll=()=>{el('numbers').scrollTop=code.scrollTop}
function insert(text){
  const before=code.value.slice(0,code.selectionStart)
  const prefix=before.split('\n').pop().trim()?'\n':''
  const suffix=text.endsWith(':')?'\n    ':''
  code.setRangeText(prefix+text+suffix,code.selectionStart,code.selectionEnd,'end')
  code.focus()
  edit()
}
el('insert').onclick=()=>{
  if(code.value===level().starter)code.setSelectionRange(0,code.value.length)
  insert(level().sample)
}
el('snippets').onclick=e=>{
  if(e.target.dataset.text)insert(e.target.dataset.text)
}
el('indent').onclick=()=>{
  const pos=code.value.lastIndexOf('\n',code.selectionStart-1)+1
  code.setRangeText('    ',pos,pos,'preserve')
  code.focus()
  edit()
}
code.onkeydown=e=>{
  if((e.metaKey||e.ctrlKey)&&e.key==='Enter'){
    e.preventDefault()
    el('run').click()
  }else if(e.key==='Enter'&&code.value.slice(0,code.selectionStart).endsWith(':')){
    e.preventDefault()
    code.setRangeText('\n    ',code.selectionStart,code.selectionEnd,'end')
    edit()
  }
}
async function start(){
  try{
    sound=localStorage.getItem('uni.orbit.sound')==='on'
    best=readProgress(localStorage.getItem('uni.orbit.v1'))
    const list=JSON.parse(localStorage.getItem('uni.orbit.bosses'))
    victories=sectors.map((_,i)=>list?.[i]===true)
  }catch{el('save').textContent='Session only'}
  cargo=guestCargo()
  try{
    const res=await fetch('/api/v1/orbit',{signal:AbortSignal.timeout(4000)})
    if(!res.ok)throw Error()
    const data=await res.json()
    if(data.pilot){
      pilot=data.pilot
      best=data.best
      victories=data.victories
      cargo=data.cargo
      el('save').textContent='Campaign synced'
      submit=campaignQueue(pilot,saved=>{
        best=saved.best
        victories=saved.victories
        cargo=saved.cargo.map((done,i)=>done||cargo[i])
        progress()
      })
    }
  }catch{el('save').textContent='Account unavailable · Playing as guest'}
  audioLabel()
  load(Math.max(0,cargoLevels.findIndex((_,i)=>!cargo[i])))
  el('lab').inert=false
}
window.addEventListener('pageshow',e=>{if(e.persisted)location.reload()})
start()
