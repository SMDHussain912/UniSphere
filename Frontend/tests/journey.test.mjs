import test from 'node:test'
import assert from 'node:assert/strict'
import {sites,move,nearby,calendar,rewards,record} from '../src/pages/campus/journey.mjs'
import {mesh,boulevard} from '../src/pages/campus/street.mjs'

test('both rows of entrances can be reached from the middle lane',()=>{
  const reached=new Set()
  for(const direction of [-1,1]){
    let p={x:0,z:2}
    for(let k=0;k<10;k++)p=move(p,direction,0,.06)
    for(let k=0;k<120;k++){
      if(nearby(p)>=0)reached.add(nearby(p))
      p=move(p,0,-1,.06)
      assert.ok(Math.abs(p.x)<=2.9&&p.z>=-31)
    }
  }
  assert.equal(reached.size,sites.length)
  assert.equal(nearby({x:0,z:0}),-1)
  assert.ok(Math.hypot(...Object.values(move({x:0,z:0},1,1,1)))<=.301)
})
test('street geometry has finite positions, colors and face shading',()=>{
  const blocks=boulevard()
  const values=mesh(blocks)
  assert.equal(values.length,blocks.length*36*7)
  assert.ok(values.every(Number.isFinite))
  assert.ok(blocks.every(b=>b.slice(3,6).every(n=>n>0)))
})
test('visits reset at midnight UTC and weekly quests start on Monday',()=>{
  const mon=Date.parse('2026-01-05T00:00:00Z')/86400000
  const done=sites.map(()=>false)
  const {daily,weekly,monday}=calendar(mon)
  assert.equal(mon,monday)
  assert.equal(calendar(mon+6).monday,mon)
  let log=record({},daily,mon)
  assert.ok(rewards(done,log,mon).dailyDone)
  assert.equal(rewards(done,log,mon+1).dailyDone,false)
  for(const i of weekly)log=record(record(log,i,mon),i,mon)
  assert.equal(rewards(done,log,mon+6).progress,3)
  assert.equal(rewards(done,log,mon+7).progress,0)
  assert.equal(rewards(done,log,mon).rank,'Visitor')
  assert.equal(rewards(done.map(()=>true),log,mon).rank,'Pioneer')
})
