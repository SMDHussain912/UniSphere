// Run with node --test Frontend/tests/orbit.test.mjs
import {test} from 'node:test'
import {readFileSync} from 'node:fs'
import {runInNewContext} from 'node:vm'

test('Orbit Run missions, scoring and movement',()=>{
  const source=readFileSync(new URL('../public/orbit.js',import.meta.url),'utf8')
  const answers=["FFFF","FFFLFFF","FFRFFFFLFF","DDLDRD","DDLLDDF","TRTTLT","TTRTTRTTRTRT","DRTLDRTLD"]
  const {missions,trace,readProgress,starsFor}=runInNewContext(
    source+'\n;({missions,trace,readProgress,starsFor})'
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
})
