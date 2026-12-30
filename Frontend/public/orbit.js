// Coordinates are column, row. North is zero. Every instruction produces one frame.
const moves = { F:'Forward', L:'Left', R:'Right', D:'Forward ×2', T:'Forward ×3' }
const vectors = [[0,-1],[1,0],[0,1],[-1,0]]
const missions = [
  ['First light', 'Collect both crystals and stop at the beacon. Each forward step crosses one tile.', [1,3,1], [5,3], [[2,3],[4,3]], [[3,2],[5,4]], 4, 'F'],
  ['Change of course', 'A turn rotates the ship in place. Left and right follow the nose of your ship.', [1,5,1], [4,2], [[3,5],[4,3]], [[3,4],[5,5],[2,2]], 7, 'FLR'],
  ['The switchback', 'Face north, then thread the gap between two asteroid belts.', [1,5,0], [5,1], [[1,3],[5,3]], [[1,2],[2,2],[3,2],[4,2],[2,4],[3,4],[4,4],[5,4]], 10, 'FLR'],
  ['Twin engines', 'Forward ×2 acts like a loop. It takes two steps but costs one program slot.', [0,4,1], [6,2], [[2,4],[4,4],[4,2]], [[3,3],[5,3],[5,4],[3,2]], 6, 'FLRD'],
  ['Return signal', 'Reach the far crystal, turn around and return to the beacon.', [1,3,1], [0,3], [[3,3],[5,3]], [[3,2],[3,4],[6,3]], 7, 'FLRD'],
  ['Slingshot', 'Use three-step loops for long stretches. A loop checks every tile along the way.', [0,6,0], [6,0], [[0,3],[3,3],[6,3]], [[0,2],[1,4],[3,2],[4,4],[5,2]], 6, 'FLRDT'],
  ['Spiral station', 'Collect crystals along the perimeter before docking in the center.', [0,0,1], [3,3], [[6,0],[6,6],[0,6],[0,3]], [[1,1],[3,1],[5,1],[5,4],[2,5],[1,4],[2,2]], 12, 'FLRDT'],
  ['Last transmission', 'Combine turns and loops to weave through the last field. Finish on the gold beacon.', [0,6,0], [6,0], [[0,4],[3,4],[3,2],[6,2]], [[0,3],[1,5],[2,3],[4,4],[3,1],[5,3],[5,1],[6,4]], 9, 'FLRDT']
].map(([name,brief,start,goal,stars,rocks,par,keys])=>({name,brief,start,goal,stars,rocks,par,keys}))
const same = (a,b) => a[0] === b[0] && a[1] === b[1]
function trace(level, code) {
  let [x,y,d] = level.start, remaining = level.stars
  const frames = [{x,y,d,remaining,pc:-1}]
  for (let pc=0; pc<code.length; pc++) {
    const op = code[pc]
    if (!level.keys.includes(op)) throw Error('Unknown instruction')
    const count = op==='D' ? 2 : op==='T' ? 3 : 1
    for (let step=0; step<count; step++) {
      if (op==='R' || op==='L') d += op==='R' ? 1 : -1
      else {
        const [dx,dy] = vectors[(d%4+4)%4]
        const next = [x+dx,y+dy]
        const failure = next.some(n=>n<0||n>6) ? 'Left the grid' :
          level.rocks.some(p=>same(p,next)) ? 'Asteroid in the way' : ''
        if (failure) return {frames,pc,reason:failure+' at instruction '+(pc+1)+'. Try a turn before this step.'}
        ;[x,y] = next
      }
      const before = remaining.length
      remaining = remaining.filter(p=>!same(p,[x,y]))
      frames.push({x,y,d,remaining,pc,pickup:remaining.length<before})
    }
  }
  const reason = remaining.length ? 'Collect every crystal before docking.' :
    !same(level.goal,[x,y]) ? 'Crystals collected! Finish on the gold beacon.' : ''
  return {frames,reason,won:!reason}
}
function starsFor(level,size) {
  return size<=level.par ? 3 : size<=level.par+3 ? 2 : 1
}
function readProgress(raw) {
  let list
  try { list=JSON.parse(raw) } catch { list=[] }
  return missions.map((_,i)=>[1,2,3].includes(list?.[i])?list[i]:0)
}


// Search the flight graph by instruction count. Repeated moves cost one slot,
// but must collect crystals and avoid obstacles on every intermediate tile.
function route(level, frame) {
  const {x,y,d,remaining} = frame
  const tile = ([a,b]) => a+7*b
  const goal = tile(level.goal)
  const blocked = new Set(level.rocks.map(tile))
  const bits = new Map(remaining.map((p,i)=>[tile(p),1<<i]))
  const queue = [[x,y,(d%4+4)%4,(1<<remaining.length)-1,'']]
  const visited = new Set()
  for(let i=0;i<queue.length;i++){
    const [a,b,f,mask,path]=queue[i]
    const here=a+b*7
    if(!mask && here===goal)return path
    const key=(mask*49+here)*4+f
    if(visited.has(key))continue
    visited.add(key)
    const [dx,dy]=vectors[f]
    let left=mask
    for(let n=1;n<=3;n++){
      const op='FDT'[n-1]
      if(!level.keys.includes(op))break
      const col=a+n*dx, row=b+n*dy, next=col+row*7
      if(col<0||col>6||row<0||row>6||blocked.has(next))break
      left &= ~(bits.get(next)||0)
      queue.push([col,row,f,left,path+op])
    }
    if(level.keys.includes('L'))queue.push([a,b,(f+3)%4,mask,path+'L'])
    if(level.keys.includes('R'))queue.push([a,b,(f+1)%4,mask,path+'R'])
  }
  return null
}

// Use a UTC day number so the puzzle is identical across devices.
function dailyMission(day) {
  let seed=day
  function random(n){
    seed=(Math.imul(seed,1664525)+1013904223)>>>0
    return Math.floor(seed/4294967296*n)
  }
  const cells=Array.from({length:49},(_,i)=>[i%7,Math.floor(i/7)])
  const take=()=>cells.splice(random(cells.length),1)[0]
  const level={
    name:'Daily orbit',brief:'Collect three crystals and dock in as few instructions as possible.',
    keys:'FLRDT',start:[...take(),random(4)],goal:take(),stars:[take(),take(),take()],
    rocks:Array.from({length:9},take),day
  }
  // Remove obstacles until a solution fits the program limit.
  while(true){
    const path=route(level,trace(level,'').frames[0])
    if(path && path.length<=32){level.par=path.length;return level}
    if(!level.rocks.length)throw Error('Invalid daily mission')
    level.rocks.pop()
  }
}

function updateDaily(previous,day,stars) {
  if(previous?.day===day)return {...previous,stars:Math.max(stars,previous.stars)}
  if(previous?.day>day)return previous
  return {day,stars,streak:previous?.day===day-1?previous.streak+1:1}
}


// Each repair has three possible expressions. Only these functions run.
// Player selections never enter a JS evaluator.
const sectors = [
  {
    name:'Solar Relay', planet:'javascript', badge:'Signal keeper',
    brief:'Restore the relay. Return the number of days that reached the target, including exact matches.',
    signature:'function countDays(days, target)',
    lines:['  let count = ', '  for (const day of days) {\n    if (', ') count += ', '\n  }\n  return count'],
    slots:[['1','0','days.length'],['day > target','day < target','day >= target'],['1','day','target']],
    checks:[[[[],10],0],[[[10,9,11],10],2],[[[3,3,3],3],3],[[[0,2,0],1],1]],
    simulate([a,b,c],days,target){
      let count=[1,0,days.length][a]
      for(const day of days)if([day>target,day<target,day>=target][b])count+=[1,day,target][c]
      return count
    },
    tip:'Trace the counter before the first iteration. How much should a qualifying day add?',
    link:'challenges/study-days'
  },
  {
    name:'Cargo Sentinel', planet:'nodejs', badge:'Cargo master',
    brief:'Repair the manifest. Each pair contains a unit price and quantity. Return the total cost of all items.',
    signature:'function cargo(items)',
    lines:['  let cost = ', '  for (const [price, qty] of items) {\n    cost ', ' price ', ' qty\n  }\n  return cost'],
    slots:[['items.length','10','0'],['+=','=', '-='],['+','*','-']],
    checks:[[[[]],0],[[[[3,2]]],6],[[[[4,2],[5,3]]],23],[[[[12,0],[1,1]]],1]],
    simulate([a,b,c],items){
      let cost=[items.length,10,0][a]
      for(const [price,qty] of items){
        const n=[price+qty,price*qty,price-qty][c]
        cost=[cost+n,n,cost-n][b]
      }
      return cost
    },
    tip:'Calculate one line at a time. Does the second line preserve the value of the first?',
    link:'challenges/cart-total'
  },
  {
    name:'Frost Array', planet:'react', badge:'Polar scout',
    brief:'Recover the strongest signal from a nonempty list. Some readings are negative.',
    signature:'function peak(values)',
    lines:['  let best = ', '  for (const value of values) {\n    if (value ', ' best) best = ', '\n  }\n  return best'],
    slots:[['values[0]','0','values.length'],['<','>','==='],['-value','best','value']],
    checks:[[[[-8,-2,-5]],-2],[[[9,3,2]],9],[[[2,8,6]],8],[[[-4]],-4]],
    simulate([a,b,c],values){
      let best=[values[0],0,values.length][a]
      for(const value of values)if([value<best,value>best,value===best][b])best=[-value,best,value][c]
      return best
    },
    tip:'The maximum must be an actual reading. Try a list containing just one negative value.',
    link:'challenges/best-score'
  },
  {
    name:'Eclipse Core', planet:'sql', badge:'Eclipse pilot',
    brief:'Restart the core. Return the longest uninterrupted run of positive readings. A zero or negative reading breaks the run.',
    signature:'function streak(readings)',
    lines:['  let run = 0, longest = 0\n  for (const n of readings) {\n    run = n ', ' 0 ? run + 1 : ', '\n    longest = Math.', '(longest, run)\n  }\n  return longest'],
    slots:[['>=','>','<'],['run','1','0'],['max','min','round']],
    checks:[[[[1,2,0,1]],2],[[[0,-1,0]],0],[[[1,0,1,1,1]],3],[[[]],0],[[[2,2,-1,2,2]],2]],
    simulate([a,b,c],readings){
      let run=0,longest=0
      for(const n of readings){
        run=[n>=0,n>0,n<0][a]?run+1:[run,1,0][b]
        longest=[Math.max,Math.min,Math.round][c](longest,run)
      }
      return longest
    },
    tip:'Keep the length of the current run separate from the longest run seen so far.',
    link:'learn/javascript-fundamentals/m1-l0'
  }
]
function checkRepair(sector,choices){
  return sector.checks.map(([args,expected])=>{
    const actual=sector.simulate(choices,...args)
    return {args,expected,actual,pass:actual===expected}
  })
}
function pilotRank(scores,cleared){
  const stars=scores.reduce((sum,n)=>sum+n,0)
  const xp=stars*10+cleared.filter(Boolean).length*40
  const rank=Math.min(5,Math.floor(xp/100)+1)
  return {xp,rank,progress:rank===5?100:xp%100,title:['Cadet','Scout','Navigator','Captain','Commander'][rank-1]}
}

if(typeof document !== 'undefined') {
const el=id=>document.getElementById(id)
const today=()=>Math.floor(Date.now()/86400000)
const sessionKey=()=>level.day===undefined?'orbit.mission.'+index:'orbit.daily.'+level.day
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
    localStorage.setItem('uni.orbit.v1',JSON.stringify(best))
    localStorage.setItem('uni.orbit.sound',sound?'on':'off')
  } catch { el('save').textContent='Session only' }
}
// Short filtered noise bursts for thrust, impact and crystal pickups.
function fx(kind){
  if(!sound)return
  try{
    audio ||= new AudioContext()
    if(audio.state==='suspended')audio.resume().catch(()=>{})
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
// Campaign progress is device-local and separate from assessed course work.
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
    victories[arena]=true
    try{ localStorage.setItem('uni.orbit.bosses',JSON.stringify(victories)) }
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

audioLabel()
loadLevel(Math.max(0,best.findIndex(n=>!n)))
}
