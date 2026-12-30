// Run with node --test Frontend/tests/orbit.test.mjs
import {test} from 'node:test'
import {readFileSync} from 'node:fs'
import {runInNewContext} from 'node:vm'

test('Orbit Run missions, scoring and movement',()=>{
  const source=readFileSync(new URL('../public/orbit.js',import.meta.url),'utf8')
  const answers=["FFFF","FFFLFFF","FFRFFFFLFF","DDLDRD","DDLLDDF","TRTTLT","TTRTTRTTRTRT","DRTLDRTLD"]
  const {missions,trace,readProgress,starsFor,route,dailyMission,updateDaily}=runInNewContext(
    source+'\n;({missions,trace,readProgress,starsFor,route,dailyMission,updateDaily})'
  )
  const assert=(ok,msg)=>{if(!ok)throw Error(msg)}
  for(const [i,m] of missions.entries()){
   const a=answers[i], r=trace(m,a)
   assert(r.won && a.length===m.par,'mission '+i)
   assert(!trace(m,'').won,'blank')
   assert(!trace(m,a.slice(1)).won,'incomplete')
   assert(r.frames.every(f=>f.x>=0&&f.x<7&&f.y>=0&&f.y<7),'boundary')
   assert(starsFor(m,m.par+3)===2&&starsFor(m,m.par+4)===1,'score')
  }
  assert(trace(missions[0],'FFFFFFF').pc===5,'bounds')
  assert(trace(missions[1],'FFLF').pc===3,'collision')
  assert(trace(missions[5],'TT').pc===1,'collision inside repeat')
  assert(readProgress('bad').every(x=>!x),'bad save')
  assert(readProgress('[9,3]')[1]===3,'score recovery')
  for(const m of missions){
    assert(route(m,trace(m,'').frames[0]).length===m.par,'optimal '+m.name)
  }
  for(let day=20000;day<20366;day++){
    const m=dailyMission(day)
    const a=route(m,trace(m,'').frames[0])
    assert(a.length<=32&&a.length===m.par&&trace(m,a).won,'daily '+day)
    assert(JSON.stringify(dailyMission(day))===JSON.stringify(m),'stable '+day)
  }
  const first=updateDaily(null,100,2)
  const again=updateDaily(first,100,1)
  assert(again.streak===1&&again.stars===2,'same day')
  assert(updateDaily(again,101,3).streak===2,'next day')
  assert(updateDaily(again,102,3).streak===1,'gap')
})

test('Pause, rewind, switch missions and restore a daily program',()=>{
  const source=readFileSync(new URL('../public/orbit.js',import.meta.url),'utf8')
  const html=readFileSync(new URL('../public/orbit.html',import.meta.url),'utf8')
  const ids=Object.fromEntries([...html.matchAll(/ id="(\w+)"/g)].map(m=>[m[1],{
    style:{setProperty(){}},classList:{toggle(){}},setAttribute(){},scrollIntoView(){},
    showModal(){this.open=true},close(){this.open=false}
  }]))
  const storage=()=>{const data=new Map();return {getItem:k=>data.get(k),setItem:(k,v)=>data.set(k,v)}}
  const queue=[]
  const context={
    document:{getElementById:id=>ids[id],querySelectorAll:()=>[]},
    localStorage:storage(),sessionStorage:storage(),setTimeout:fn=>queue.push(fn)
  }
  runInNewContext(source,context)
  const click=id=>ids[id].onclick()
  const enter=code=>{
    click('clear')
    for(const op of code)ids.keys.onclick({target:{closest:()=>({dataset:{op}})}})
  }
  const flush=()=>{while(queue.length)queue.shift()()}
  const check=(ok,msg)=>{if(!ok)throw Error(msg)}
  enter('FFFF')
  click('play')
  click('play')
  flush()
  check(ids.location.textContent.startsWith('Column 3,'),'paused after first movement')
  click('back')
  check(ids.location.textContent.startsWith('Column 2,'),'rewound')
  click('play')
  click('daily')
  flush()
  check(ids.name.textContent==='Daily orbit'&&ids.back.disabled,'cancel previous flight')
  click('hint')
  check(ids.status.textContent.includes('try'),'guidance')
  enter('RT')
  click('daily')
  check(ids.size.textContent==='2/32','daily draft restored')
})
