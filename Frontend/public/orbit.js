if(typeof document !== 'undefined') {
const el=id=>document.getElementById(id)
const today=()=>Math.floor(Date.now()/86400000)
let pilot=null
const sessionKey=()=>(pilot||'')+(level.day===undefined?'orbit.mission.'+index:'orbit.daily.'+level.day)
let daily=null
try {
  const saved=JSON.parse(localStorage.getItem('uni.orbit.daily'))
  if(Number.isInteger(saved?.day)&&Number.isInteger(saved.streak)&&[1,2,3].includes(saved.stars))daily=saved
} catch { /* Browser storage is optional */ }
let best=readProgress('[]'), sound=false, audio, index=0, code='', generation=0, running=false, won=false, level, run, cursor=0
try {
  best=readProgress(localStorage.getItem('uni.orbit.v1'))
  sound=localStorage.getItem('uni.orbit.sound')==='on'
} catch { el('save').textContent='Session only' }
function save(){
  try {
    if(!pilot)localStorage.setItem('uni.orbit.v1',JSON.stringify(best))
    localStorage.setItem('uni.orbit.sound',sound?'on':'off')
  } catch { el('save').textContent='Session only' }
}
// Short filtered noise bursts for thrust, impact and crystal pickups.
function fx(kind){
  if(!sound)return
  try{
    audio ||= new AudioContext()
    if(audio.state==='suspended')audio.resume().catch(()=>{})
    if(kind==='gem'||kind==='win'){
      const tone=audio.createOscillator(), gain=audio.createGain(), t=audio.currentTime
      tone.type='sine'
      tone.frequency.value=kind==='gem'?860:440
      tone.frequency.exponentialRampToValueAtTime(kind==='gem'?1320:1760,t+.14)
      gain.gain.setValueAtTime(.055,t)
      gain.gain.exponentialRampToValueAtTime(.0001,t+.4)
      tone.connect(gain).connect(audio.destination)
      tone.start(t)
      tone.stop(t+.41)
    }
    const length=kind==='win' ? .55 : kind==='crash' ? .28 : .09
    const b=audio.createBuffer(1,Math.ceil(audio.sampleRate*length),audio.sampleRate)
    const data=b.getChannelData(0)
    for(let i=0;i<data.length;i++)data[i]=(Math.random()*2-1)*.13*(1-i/data.length)**2
    const source=audio.createBufferSource(), filter=audio.createBiquadFilter()
    source.buffer=b
    filter.type='bandpass'
    filter.frequency.value=kind==='crash'?220:kind==='step'?700:2200
    filter.frequency.exponentialRampToValueAtTime(kind==='win'?8500:kind==='gem'?4800:160,audio.currentTime+length)
    source.connect(filter).connect(audio.destination)
    source.start()
  }catch{sound=false;audioLabel()}
}
function audioLabel(){
  el('sound').textContent=sound?'Sound on':'Sound off'
  el('sound').setAttribute('aria-pressed',String(sound))
}
const pos=([x,y])=>'left:'+((x+.5)*100/7)+'%;top:'+((y+.5)*100/7)+'%'
function paint(f){
  el('pieces').innerHTML=level.rocks.map(p=>'<i class="rock" style="'+pos(p)+'"></i>').join('')+
    f.remaining.map(p=>'<i class="gem" style="'+pos(p)+'"></i>').join('')+
    '<i class="goal" style="'+pos(level.goal)+'"></i>'
  el('ship').style.cssText=pos([f.x,f.y])+';--angle:'+f.d*90+'deg'
  el('meter').textContent='◆ '+(level.stars.length-f.remaining.length)+' / '+level.stars.length
  el('location').textContent='Column '+(f.x+1)+', row '+(f.y+1)+', facing '+['north','east','south','west'][(f.d%4+4)%4]
  const points=run.frames.slice(0,cursor+1).map(a=>(a.x+.5)+','+(a.y+.5)).join(' ')
  el('path').setAttribute('points',points)
  scene?.paint(level,run.frames,cursor,Number(el('speed').value))
}
function controls(){
  el('program').innerHTML=Array.from(code,(op,i)=>'<button data-cut="'+i+'" title="Remove instruction '+(i+1)+'" aria-label="Remove '+(i+1)+' '+moves[op]+'">'+(i+1)+' '+symbols[op]+'</button>').join('')||'<span>Add an instruction below</span>'
  el('size').textContent=code.length+'/32'
  document.querySelectorAll('[data-op],[data-cut]').forEach(b=>b.disabled=running||(b.dataset.op&&code.length>=32))
  el('back').disabled=running||cursor===0
  el('hint').disabled=running||won
  el('undo').disabled=el('clear').disabled=running||!code
  el('step').disabled=running||!code||won
  el('play').disabled=!code
  el('play').textContent=running?'Ⅱ Pause':won?index===-1?'Missions':(index===missions.length-1?'View results':'Next mission →'):cursor&&cursor<run.frames.length-1?'▶ Resume':'▶ Run'
  el('replay').hidden=!won&&cursor===0
  if(!won)el('bossInvite').hidden=true
  el('board').classList.toggle('success',won)
  el('board').classList.toggle('flying',running)
}
function nav(){
  campaign()
  const completed=daily?.day===today()
  el('daily').setAttribute('aria-pressed',String(index===-1))
  el('daily').textContent=completed?'Daily · '+'★'.repeat(daily.stars):'Daily flight'
  el('streak').textContent=(daily&&daily.day>=today()-1?daily.streak:0)+' day streak · UTC'
  el('score').textContent='★ '+best.reduce((a,b)=>a+b,0)+' / '+missions.length*3
  el('levels').innerHTML=missions.map((m,i)=>'<button data-level="'+i+'" aria-label="'+m.name+', '+best[i]+' stars" aria-pressed="'+(i===index)+'" '+(i&&!best[i-1]?'disabled':'')+'>'+(i+1)+'<small>'+('★'.repeat(best[i])||'·')+'</small></button>').join('')
}
function reset(message=''){
  generation++
  running=won=false
  cursor=0
  run=trace(level,code)
  el('status').textContent=message||'Reach the beacon in '+level.par+' instructions for ★★★.'
  el('status').className=''
  paint(run.frames[0])
  controls()
}
const symbols={F:'↑',R:'↷',L:'↶',D:'↑×2',T:'↑×3'}
function loadLevel(i){
  index=i
  level=i===-1?dailyMission(today()):missions[i]
  code=''
  try{
    const draft=sessionStorage.getItem(sessionKey())
    if(draft&&draft.length<=32&&Array.from(draft).every(k=>level.keys.includes(k)))code=draft
  }catch{ /* Play without persistence */ }
  el('num').textContent=i===-1?'Daily · '+new Date(level.day*86400000).toISOString().slice(5,10):'Mission 0'+(i+1)+' / 08'
  el('name').textContent=level.name
  el('brief').textContent=level.brief
  el('keys').innerHTML=Array.from(level.keys,k=>'<button data-op="'+k+'"><b>'+symbols[k]+'</b>'+moves[k]+'</button>').join('')
  el('description').textContent=['Beacon',...level.goal.map(x=>x+1),'Crystals',...level.stars.map(p=>p.map(x=>x+1).join(', ')),'Asteroids',...level.rocks.map(p=>p.map(x=>x+1).join(', '))].join(' · ')
  nav()
  reset()
  if(i!==0)el('board').scrollIntoView({block:'nearest'})
}
function edit(next){
  if(running||next.length>32)return
  code=next
  try{sessionStorage.setItem(sessionKey(),code)}catch{ /* Optional */ }
  reset()
  fx('step')
}
function light(pc){
  document.querySelectorAll('[data-cut]').forEach(b=>b.classList.toggle('lit',Number(b.dataset.cut)===pc))
}
function advance(){
  if(cursor<run.frames.length-1){
    const f=run.frames[++cursor]
    paint(f)
    light(f.pc)
    el('replay').hidden=false
    el('back').disabled=running
    el('status').className=''
    el('status').textContent='Line '+(f.pc+1)+' · '+moves[code[f.pc]]+' · '+el('location').textContent
    fx(f.pickup?'gem':'step')
    if(cursor<run.frames.length-1||run.pc!==undefined)return true
  }
  running=false
  won=!!run.won

  if(won){
    const stars=starsFor(level,code.length)
    if(index===-1){
      daily=updateDaily(daily,level.day,stars)
      try{localStorage.setItem('uni.orbit.daily',JSON.stringify(daily))}catch{el('save').textContent='Session only'}
    }else best[index]=Math.max(stars,best[index])
    if(index>=0)submit({mission:index,code})
    save()
    nav()
    el('status').textContent='★'.repeat(stars)+' Docked in '+code.length+' instructions. '+(stars===3?'Perfect flight!':'Try '+level.par+' for three stars.')
  }else el('status').textContent=run.reason
  el('status').className=won?'win':'miss'
  fx(won?'win':'crash')
  controls()
  if(run.pc!==undefined)light(run.pc)
  return false
}
function play(){
  if(running){
    running=false
    generation++
    controls()
    light(run.frames[cursor].pc)
    el('status').textContent='Paused · '+el('location').textContent
    return
  }
  if(won){
    if(index===-1)loadLevel(Math.max(0,best.findIndex(n=>!n)))
    else if(index<missions.length-1)loadLevel(index+1)
    else{
      el('total').textContent=el('score').textContent
      el('results').showModal()
    }
    return
  }
  if(cursor===run.frames.length-1&&run.pc===undefined)reset()
  el('board').style.setProperty('--flight',Number(el('speed').value)*.7+'ms')
  running=true
  controls()
  const id=++generation
  function tick(){
    if(id===generation&&advance())setTimeout(tick,Number(el('speed').value))
  }
  tick()
}
function rewind(){
  if(running||!cursor)return
  cursor--
  won=false
  const f=run.frames[cursor]
  paint(f)
  controls()
  light(f.pc)
  el('status').className=''
  el('status').textContent='Rewound · '+el('location').textContent
}
function hint(){
  const path=route(level,run.frames[cursor])
  const spot=cursor?'here':'the start'
  el('status').className=''
  el('status').textContent=path===null?'No route from this tile. Try rewinding.':
    !path?'Already docked. Remove any remaining commands.':
    'From '+spot+', try '+moves[path[0]]+'. A solution takes '+path.length+' more instructions.'
}
el('hint').onclick=hint
el('back').onclick=rewind
el('daily').onclick=()=>loadLevel(-1)
el('play').onclick=play
el('step').onclick=()=>advance()
el('replay').onclick=()=>reset()
el('undo').onclick=()=>edit(code.slice(0,-1))
el('clear').onclick=()=>edit('')
el('sound').onclick=()=>{sound=!sound;fx('gem');audioLabel();save()}
el('keys').onclick=e=>{const b=e.target.closest('[data-op]');if(b)edit(code+b.dataset.op)}
el('program').onclick=e=>{
  const b=e.target.closest('[data-cut]')
  if(b){const i=Number(b.dataset.cut);edit(code.slice(0,i)+code.slice(i+1))}
}
el('levels').onclick=e=>{const b=e.target.closest('[data-level]');if(b&&!b.disabled)loadLevel(Number(b.dataset.level))}
el('again').onclick=()=>{el('results').close();loadLevel(0)}
// Guest campaign and daily progress stay on this device.
let victories=sectors.map(()=>false)
try{
  const list=JSON.parse(localStorage.getItem('uni.orbit.bosses'))
  victories=sectors.map((_,i)=>list?.[i]===true)
}catch{ /* Play without saved badges. */ }
const repairs=sectors.map(()=>[0,0,0])
let arena=0
const unlocked=i=>!!best[2*i]&&!!best[2*i+1]
function campaign(){
  const rank=pilotRank(best,victories)
  el('rank').textContent='Lv '+rank.rank+' · '+rank.title
  el('xp').textContent=rank.xp+' XP'
  el('progress').value=rank.progress
  el('badges').textContent=victories.filter(Boolean).length+' / 4 badges'
  el('worlds').innerHTML=sectors.map((s,i)=>{
    const flights=[i*2,i*2+1].map(n=>
      '<button data-flight="'+n+'" '+(n&&!best[n-1]?'disabled':'')+'>'+
      (n+1)+' · '+missions[n].name+' <span>'+('★'.repeat(best[n]))+'</span></button>'
    ).join('')
    return '<article class="world"><img src="/'+s.planet+'.webp" alt=""><h3>'+s.name+'</h3>'+
      flights+'<button class="boss" data-boss="'+i+'" '+(unlocked(i)?'':'disabled')+'>'+
      (victories[i]?'Replay boss':unlocked(i)?'Battle boss →':'Complete both flights')+'</button>'+
      '<div class="medal '+(victories[i]?'earned':'')+'">'+(victories[i]?'✦ ':'◇ ')+s.badge+'</div></article>'
  }).join('')
  el('battle').hidden=index<0||!unlocked(Math.floor(index/2))
  el('bossInvite').hidden=!won||index<0||index%2===0||victories[Math.floor(index/2)]
  if(index>=0)el('battle').textContent=victories[Math.floor(index/2)]?'Replay boss':'Battle boss +40 XP'
}
function mapScreen(){
  if(running)play()
  campaign()
  if(!el('atlas').open)el('atlas').showModal()
  el('mapview').hidden=false
  el('bossview').hidden=true
  el('atlas').scrollTop=0
  el('closemap').focus()
}
function battle(i){
  if(!unlocked(i))return
  arena=i
  mapScreen()
  el('mapview').hidden=true
  el('bossview').hidden=false
  const s=sectors[i]
  el('target').textContent=s.name
  el('task').textContent=s.brief
  el('planet').src='/'+s.planet+'.webp'
  el('related').href='/#/'+s.link
  el('tip').textContent=s.tip
  el('help').open=false
  const patch=el('patch')
  patch.textContent=s.signature+' {\n'
  s.slots.forEach((options,n)=>{
    patch.append(s.lines[n])
    const select=document.createElement('select')
    select.setAttribute('aria-label','Expression '+(n+1))
    options.forEach((label,k)=>select.add(new Option(label,String(k))))
    select.value=String(repairs[i][n])
    select.onchange=()=>{
      repairs[i][n]=Number(select.value)
      clearChecks()
    }
    patch.append(select)
  })
  patch.append(s.lines[3]+'\n}')
  clearChecks()
  el('target').focus()
}
function clearChecks(){
  el('shield').value=0
  el('checks').textContent=''
  el('bossResult').textContent='Change the three highlighted expressions, then test the repair.'
  el('bossview').classList.remove('defeated')
}
function testPatch(){
  const s=sectors[arena]
  const rows=checkRepair(s,repairs[arena])
  const count=rows.filter(r=>r.pass).length
  const success=count===rows.length
  el('shield').value=count/rows.length
  el('checks').innerHTML=rows.map(r=>'<li class="'+(r.pass?'ok':'miss')+'">'+
    (r.pass?'✓ ':'× ')+s.signature.split('(')[0].slice(9)+'('+r.args.map(a=>JSON.stringify(a)).join(', ')+') → '+r.actual+
    (r.pass?'':' · expected '+r.expected)+'</li>').join('')
  el('bossview').classList.toggle('defeated',success)
  let message=count+' of '+rows.length+' signals restored. Trace the first failing input.'
  if(success){
    message=s.badge+' · '+(victories[arena]?'Repair complete.':'Badge earned! +40 XP')
    submit({boss:arena,choices:[...repairs[arena]]})
    victories[arena]=true
    try{ if(!pilot)localStorage.setItem('uni.orbit.bosses',JSON.stringify(victories)) }
    catch{ el('save').textContent='Session only'; message+=' · Session only' }
    campaign()
  }
  el('bossResult').textContent=message
  fx(success?'win':'crash')
}
el('launchmap').onclick=mapScreen
el('returnmap').onclick=mapScreen
el('closemap').onclick=()=>el('atlas').close()
el('battle').onclick=()=>battle(Math.floor(index/2))
el('bossInvite').onclick=el('battle').onclick
el('testpatch').onclick=testPatch
el('worlds').onclick=e=>{
  const button=e.target.closest('button')
  if(!button||button.disabled)return
  if(button.dataset.boss!==undefined)battle(Number(button.dataset.boss))
  else{
    el('atlas').close()
    loadLevel(Number(button.dataset.flight))
  }
}

const scene=typeof flightScene==='function'?flightScene():null
const pending=[]
let syncing=false
function submit(attempt){
  if(!pilot)return
  pending.push(attempt)
  sync()
}
async function sync(){
  if(syncing)return
  syncing=true
  el('retry').hidden=true
  el('save').textContent='Saving campaign…'
  try{
    while(pending.length){
      const response=await fetch('/api/v1/orbit',{
        method:'POST',headers:{'Content-Type':'application/json'},
        body:JSON.stringify({pilot,...pending[0]}),keepalive:true,signal:AbortSignal.timeout(10000)
      })
      if(!response.ok)throw Error()
      const result=await response.json()
      if(result.pilot!==pilot)throw Error()
      best=best.map((n,i)=>Math.max(n,result.best[i]))
      victories=victories.map((v,i)=>v||result.victories[i])
      pending.shift()
      nav()
    }
    el('save').textContent='Campaign synced'
  }catch{
    el('save').textContent='Unsaved campaign · Retry before leaving'
    el('retry').hidden=false
  }finally{syncing=false}
}
el('retry').onclick=sync
async function start(){
  if(typeof fetch==='function'){
    try{
      const response=await fetch('/api/v1/orbit',{signal:AbortSignal.timeout(4000)})
      if(!response.ok)throw Error()
      const data=await response.json()
      if(data.pilot){
        pilot=data.pilot
        best=data.best
        victories=data.victories
        el('save').textContent='Campaign synced'
      }
    }catch{el('save').textContent='Account unavailable · Playing as guest'}
  }
  audioLabel()
  loadLevel(Math.max(0,best.findIndex(n=>!n)))
  el('console').inert=false
  document.addEventListener?.('keydown',event=>{
    if(event.ctrlKey||event.altKey||event.metaKey||event.repeat||el('atlas').open||
      el('results').open||event.target.matches('select,input,textarea'))return
    const key=event.key.toUpperCase()
    const op=({ARROWUP:'F',ARROWLEFT:'L',ARROWRIGHT:'R','2':'D','3':'T'})[key]||key
    if(op.length===1&&level.keys.includes(op))edit(code+op)
    else if(key==='BACKSPACE')edit(code.slice(0,-1))
    else if(key===' '&&!el('play').disabled&&!event.target.matches('button,a,summary'))play()
    else return
    event.preventDefault()
  })
}
if(typeof window!=='undefined')window.addEventListener('pageshow',event=>{
  if(event.persisted)window.location.reload()
})
start()
}
