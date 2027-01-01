import test from 'node:test'
import assert from 'node:assert/strict'
import {labs,steps,schema,network,flight,fit,history,question} from '../src/pages/campus/models.mjs'
import {city} from '../src/pages/campus/city.mjs'

test('city projections stay finite through a full rotation',()=>{
  for(let angle=0;angle<360;angle+=5){
    const svg=city(angle*Math.PI/180,angle%10)
    if(/NaN|Infinity|undefined/.test(svg))throw Error('Invalid projection')
    for(let i=0;i<labs.length;i++)assert.ok(svg.includes('data-lot="'+i+'"'))
  }
})
test('sorting and schema constraints',()=>{
  assert.equal(steps([7,1,2,1]).at(-1).values.join(','),'1,1,2,7')
  assert.ok(schema('authors','books','name').includes('LEFT JOIN'))
  assert.throws(()=>schema('users','Users','name'))
  assert.throws(()=>schema('users','books','id'))
})
test('capacity, projectile and regression targets are reachable',()=>{
  assert.ok(network(600,5,70,true).ok)
  assert.equal(network(600,4,70,true).ok,false)
  assert.equal(network(600,5,60,true).ok,false)
  assert.ok(Math.abs(flight(22,45,10).at(-1)[0]-48.4)<.001)
  let f=fit(0,0,.03)
  for(let i=0;i<30;i++)f=fit(f.m,f.b,.03)
  assert.ok(f.loss<.3)
})
test('merge keeps both parents and rejects duplicate merge',()=>{
  const repo=history()
  repo.add('feature')
  assert.ok(repo.add('main',true))
  assert.equal(repo.nodes[2].parents.join(','),'0,1')
  assert.equal(repo.add('main',true),false)
})
test('ten duel turns have numeric answers',()=>{
  for(let j=0;j<7;j++)for(let i=0;i<10;i++)assert.ok(Number.isFinite(question(i,j)[1]))
})
